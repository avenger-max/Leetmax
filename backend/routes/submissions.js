const express = require('express');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');
const { submitCode, getLanguageId, mapStatus } = require('../services/judge0');
const { getXPForDifficulty, calculateLevel, getStreakBonus, getTimeAttackBonus } = require('../services/xp');
const { analyzeCodeQuality } = require('../services/codeAnalysis');

const router = express.Router();

// Run code (no scoring, just execute)
router.post('/run', authMiddleware, async (req, res) => {
  try {
    const { code, language, stdin } = req.body;
    if (!code || !language) {
      return res.status(400).json({ error: 'Code and language are required' });
    }

    const languageId = getLanguageId(language);
    const result = await submitCode(code, languageId, stdin || '');

    res.json({
      stdout: result.stdout || '',
      stderr: result.stderr || '',
      compile_output: result.compile_output || '',
      status: result.status ? result.status.description : 'Unknown',
      time: result.time || '0',
      memory: result.memory || 0
    });
  } catch (error) {
    console.error('Run code error:', error);
    res.status(500).json({ error: error.message || 'Code execution failed' });
  }
});

// Submit code (evaluate against test cases)
router.post('/submit', authMiddleware, async (req, res) => {
  try {
    const { code, language, problem_id, is_time_attack, time_taken_seconds } = req.body;
    if (!code || !language || !problem_id) {
      return res.status(400).json({ error: 'Code, language, and problem_id are required' });
    }

    // Get problem and test cases
    const [problems] = await pool.query('SELECT * FROM problems WHERE id = ?', [problem_id]);
    if (problems.length === 0) return res.status(404).json({ error: 'Problem not found' });
    const problem = problems[0];

    const [testCases] = await pool.query(
      'SELECT * FROM test_cases WHERE problem_id = ? ORDER BY order_num', [problem_id]
    );
    if (testCases.length === 0) return res.status(400).json({ error: 'No test cases found' });

    const languageId = getLanguageId(language);
    let passed = 0;
    let totalRuntime = 0;
    let totalMemory = 0;
    let lastStatus = 'accepted';
    const results = [];

    // Execute against each test case
    for (const tc of testCases) {
      const result = await submitCode(code, languageId, tc.input);
      const stdout = (result.stdout || '').trim();
      const expected = tc.expected_output.trim();
      const isCorrect = stdout === expected;

      if (isCorrect) passed++;
      else if (lastStatus === 'accepted') {
        lastStatus = result.status ? mapStatus(result.status.id) : 'wrong_answer';
      }

      totalRuntime += parseFloat(result.time || 0) * 1000;
      totalMemory += result.memory || 0;

      results.push({
        test_case_id: tc.id,
        input: tc.is_hidden ? '(hidden)' : tc.input,
        expected: tc.is_hidden ? '(hidden)' : expected,
        actual: tc.is_hidden ? (isCorrect ? '✓' : '✗') : stdout,
        passed: isCorrect,
        is_hidden: tc.is_hidden,
        runtime: result.time,
        memory: result.memory,
        error: result.stderr || result.compile_output || null
      });
    }

    const avgRuntime = Math.round(totalRuntime / testCases.length);
    const avgMemory = Math.round(totalMemory / testCases.length);
    const finalStatus = passed === testCases.length ? 'accepted' : lastStatus;

    // Code quality analysis
    const analysis = analyzeCodeQuality(code, language, avgRuntime, avgMemory);
    const correctnessScore = Math.round((passed / testCases.length) * 100);
    const finalScore = Math.round((correctnessScore * 0.5) + (analysis.efficiency * 0.25) + (analysis.readability * 0.25));

    // Save submission
    const [submission] = await pool.query(
      `INSERT INTO submissions (user_id, problem_id, code, language, status, runtime_ms, memory_kb,
       test_cases_passed, total_test_cases, score, correctness_score, efficiency_score, readability_score,
       time_complexity, is_time_attack, time_taken_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, problem_id, code, language, finalStatus, avgRuntime, avgMemory,
       passed, testCases.length, finalScore, correctnessScore, analysis.efficiency, analysis.readability,
       analysis.timeComplexity, is_time_attack || false, time_taken_seconds || 0]
    );

    // Award XP if accepted and not already solved
    let xpAwarded = 0;
    let leveledUp = false;
    let newAchievements = [];

    if (finalStatus === 'accepted') {
      const [existing] = await pool.query(
        'SELECT id, status FROM user_problems WHERE user_id = ? AND problem_id = ?', [req.userId, problem_id]
      );

      if (existing.length === 0 || existing[0].status !== 'solved') {
        xpAwarded = getXPForDifficulty(problem.difficulty);
        
        // Apply streak bonus
        const [user] = await pool.query('SELECT current_streak, xp, level, problems_solved FROM users WHERE id = ?', [req.userId]);
        const streakBonus = getStreakBonus(user[0].current_streak);
        xpAwarded = Math.round(xpAwarded * streakBonus);

        // Apply time attack bonus
        if (is_time_attack && time_taken_seconds) {
          const taBonus = getTimeAttackBonus(time_taken_seconds, problem.time_limit_seconds);
          xpAwarded = Math.round(xpAwarded * taBonus);
        }

        const newXP = user[0].xp + xpAwarded;
        const newLevel = calculateLevel(newXP);
        const newSolved = user[0].problems_solved + 1;
        leveledUp = newLevel > user[0].level;

        await pool.query('UPDATE users SET xp = ?, level = ?, problems_solved = ? WHERE id = ?',
          [newXP, newLevel, newSolved, req.userId]);

        // Update user_problems
        if (existing.length > 0) {
          await pool.query('UPDATE user_problems SET status = ?, solved_at = NOW(), best_runtime_ms = LEAST(COALESCE(best_runtime_ms, 999999), ?), best_memory_kb = LEAST(COALESCE(best_memory_kb, 999999), ?), attempts = attempts + 1 WHERE user_id = ? AND problem_id = ?',
            [  'solved', avgRuntime, avgMemory, req.userId, problem_id]);
        } else {
          await pool.query('INSERT INTO user_problems (user_id, problem_id, status, best_runtime_ms, best_memory_kb, solved_at) VALUES (?, ?, ?, ?, ?, NOW())',
            [req.userId, problem_id, 'solved', avgRuntime, avgMemory]);
        }

        // Check achievements
        newAchievements = await checkAchievements(req.userId, newSolved, user[0].current_streak, time_taken_seconds);
      } else {
        // Already solved, update attempts
        await pool.query('UPDATE user_problems SET attempts = attempts + 1, best_runtime_ms = LEAST(best_runtime_ms, ?), best_memory_kb = LEAST(best_memory_kb, ?) WHERE user_id = ? AND problem_id = ?',
          [avgRuntime, avgMemory, req.userId, problem_id]);
      }
    } else {
      // Track attempted
      const [existing] = await pool.query('SELECT id FROM user_problems WHERE user_id = ? AND problem_id = ?', [req.userId, problem_id]);
      if (existing.length === 0) {
        await pool.query('INSERT INTO user_problems (user_id, problem_id, status) VALUES (?, ?, ?)', [req.userId, problem_id, 'attempted']);
      } else {
        await pool.query('UPDATE user_problems SET attempts = attempts + 1 WHERE user_id = ? AND problem_id = ?', [req.userId, problem_id]);
      }
    }

    res.json({
      submission_id: submission.insertId,
      status: finalStatus,
      test_cases_passed: passed,
      total_test_cases: testCases.length,
      results,
      score: finalScore,
      correctness: correctnessScore,
      efficiency: analysis.efficiency,
      readability: analysis.readability,
      time_complexity: analysis.timeComplexity,
      runtime_ms: avgRuntime,
      memory_kb: avgMemory,
      xp_awarded: xpAwarded,
      leveled_up: leveledUp,
      new_achievements: newAchievements
    });
  } catch (error) {
    console.error('Submit error:', error);
    res.status(500).json({ error: error.message || 'Submission failed' });
  }
});

// Get submission history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const [submissions] = await pool.query(
      `SELECT s.*, p.title, p.difficulty FROM submissions s 
       JOIN problems p ON s.problem_id = p.id 
       WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 50`, [req.userId]
    );
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

async function checkAchievements(userId, problemsSolved, streak, timeTaken) {
  const newAchievements = [];
  const [achievements] = await pool.query('SELECT * FROM achievements');
  const [userAchievements] = await pool.query('SELECT achievement_id FROM user_achievements WHERE user_id = ?', [userId]);
  const unlockedIds = new Set(userAchievements.map(ua => ua.achievement_id));

  for (const achievement of achievements) {
    if (unlockedIds.has(achievement.id)) continue;

    let unlocked = false;
    switch (achievement.condition_type) {
      case 'problems_solved':
        unlocked = problemsSolved >= achievement.condition_value;
        break;
      case 'streak':
        unlocked = streak >= achievement.condition_value;
        break;
      case 'speed_solve':
        unlocked = timeTaken && timeTaken < 120;
        break;
    }

    if (unlocked) {
      await pool.query('INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)', [userId, achievement.id]);
      if (achievement.xp_reward > 0) {
        await pool.query('UPDATE users SET xp = xp + ? WHERE id = ?', [achievement.xp_reward, userId]);
      }
      newAchievements.push(achievement);
    }
  }

  return newAchievements;
}

module.exports = router;
