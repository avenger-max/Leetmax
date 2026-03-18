const express = require('express');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Join matchmaking queue
router.post('/join', authMiddleware, async (req, res) => {
  try {
    // Check for waiting matches
    const [waiting] = await pool.query(
      'SELECT * FROM arena_matches WHERE status = ? AND player1_id != ? ORDER BY created_at ASC LIMIT 1',
      ['waiting', req.userId]
    );

    if (waiting.length > 0) {
      // Join existing match
      const match = waiting[0];
      
      // Get a random problem for the match
      const [problems] = await pool.query(
        'SELECT id FROM problems WHERE is_approved = TRUE AND is_debug_challenge = FALSE AND is_story_mission = FALSE AND difficulty IN (?, ?) ORDER BY RAND() LIMIT 1',
        ['easy', 'medium']
      );
      
      const problemId = problems.length > 0 ? problems[0].id : 1;
      
      await pool.query(
        'UPDATE arena_matches SET player2_id = ?, problem_id = ?, status = ?, started_at = NOW() WHERE id = ?',
        [req.userId, problemId, 'active', match.id]
      );
      
      const [updatedMatch] = await pool.query(
        `SELECT am.*, p.title as problem_title, p.difficulty, p.description,
         p.starter_code_python, p.starter_code_java, p.starter_code_cpp, p.starter_code_js,
         u1.username as player1_name, u2.username as player2_name
         FROM arena_matches am
         JOIN problems p ON am.problem_id = p.id
         JOIN users u1 ON am.player1_id = u1.id
         JOIN users u2 ON am.player2_id = u2.id
         WHERE am.id = ?`, [match.id]
      );
      
      // Get test cases
      const [testCases] = await pool.query(
        'SELECT id, input, expected_output, order_num FROM test_cases WHERE problem_id = ? AND is_hidden = FALSE ORDER BY order_num',
        [problemId]
      );
      updatedMatch[0].testCases = testCases;
      
      res.json({ match: updatedMatch[0], status: 'matched' });
    } else {
      // Create new match and wait
      const [result] = await pool.query(
        'INSERT INTO arena_matches (player1_id, status) VALUES (?, ?)',
        [req.userId, 'waiting']
      );
      
      res.json({ match_id: result.insertId, status: 'waiting' });
    }
  } catch (error) {
    console.error('Arena join error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Check match status
router.get('/status/:matchId', authMiddleware, async (req, res) => {
  try {
    const [matches] = await pool.query(
      `SELECT am.*, p.title as problem_title, p.difficulty, p.description,
       p.starter_code_python, p.starter_code_java, p.starter_code_cpp, p.starter_code_js,
       u1.username as player1_name,
       COALESCE(u2.username, '') as player2_name
       FROM arena_matches am
       LEFT JOIN problems p ON am.problem_id = p.id
       JOIN users u1 ON am.player1_id = u1.id
       LEFT JOIN users u2 ON am.player2_id = u2.id
       WHERE am.id = ?`, [req.params.matchId]
    );
    
    if (matches.length === 0) return res.status(404).json({ error: 'Match not found' });
    
    const match = matches[0];
    
    if (match.problem_id) {
      const [testCases] = await pool.query(
        'SELECT id, input, expected_output, order_num FROM test_cases WHERE problem_id = ? AND is_hidden = FALSE ORDER BY order_num',
        [match.problem_id]
      );
      match.testCases = testCases;
    }
    
    res.json(match);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit arena solution
router.post('/submit', authMiddleware, async (req, res) => {
  try {
    const { match_id, submission_id } = req.body;
    
    const [matches] = await pool.query('SELECT * FROM arena_matches WHERE id = ? AND status = ?', [match_id, 'active']);
    if (matches.length === 0) return res.status(404).json({ error: 'Active match not found' });
    
    const match = matches[0];
    const isPlayer1 = match.player1_id === req.userId;
    const isPlayer2 = match.player2_id === req.userId;
    
    if (!isPlayer1 && !isPlayer2) return res.status(403).json({ error: 'Not in this match' });
    
    // Update match with submission
    if (isPlayer1) {
      await pool.query('UPDATE arena_matches SET player1_submission_id = ? WHERE id = ?', [submission_id, match_id]);
    } else {
      await pool.query('UPDATE arena_matches SET player2_submission_id = ? WHERE id = ?', [submission_id, match_id]);
    }
    
    // Check if both submitted
    const [updated] = await pool.query('SELECT * FROM arena_matches WHERE id = ?', [match_id]);
    const m = updated[0];
    
    if (m.player1_submission_id && m.player2_submission_id) {
      // Both submitted, determine winner
      const [s1] = await pool.query('SELECT * FROM submissions WHERE id = ?', [m.player1_submission_id]);
      const [s2] = await pool.query('SELECT * FROM submissions WHERE id = ?', [m.player2_submission_id]);
      
      let winnerId = null;
      if (s1[0].status === 'accepted' && s2[0].status !== 'accepted') winnerId = m.player1_id;
      else if (s2[0].status === 'accepted' && s1[0].status !== 'accepted') winnerId = m.player2_id;
      else if (s1[0].status === 'accepted' && s2[0].status === 'accepted') {
        winnerId = s1[0].runtime_ms <= s2[0].runtime_ms ? m.player1_id : m.player2_id;
      }
      
      await pool.query('UPDATE arena_matches SET status = ?, winner_id = ?, completed_at = NOW() WHERE id = ?',
        ['completed', winnerId, match_id]);
      
      // Award XP to winner
      if (winnerId) {
        await pool.query('UPDATE users SET xp = xp + 100 WHERE id = ?', [winnerId]);
      }
      
      res.json({ status: 'completed', winner_id: winnerId });
    } else {
      res.json({ status: 'waiting_for_opponent' });
    }
  } catch (error) {
    console.error('Arena submit error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Cancel/leave match
router.post('/leave', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM arena_matches WHERE (player1_id = ? OR player2_id = ?) AND status = ?',
      [req.userId, req.userId, 'waiting']
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
