const express = require('express');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get random time attack challenge
router.get('/time-attack', authMiddleware, async (req, res) => {
  try {
    const { difficulty } = req.query;
    let query = 'SELECT id, title, slug, difficulty, points, time_limit_seconds FROM problems WHERE is_approved = TRUE AND is_debug_challenge = FALSE AND is_story_mission = FALSE';
    const params = [];
    if (difficulty) { query += ' AND difficulty = ?'; params.push(difficulty); }
    query += ' ORDER BY RAND() LIMIT 1';
    
    const [problems] = await pool.query(query, params);
    if (problems.length === 0) return res.status(404).json({ error: 'No problems available' });
    
    // Set a shorter time limit for time attack
    const problem = problems[0];
    const timeAttackLimit = { 'easy': 180, 'medium': 300, 'hard': 480 };
    problem.time_limit_seconds = timeAttackLimit[problem.difficulty] || 300;
    
    res.json(problem);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get debug challenges
router.get('/debug', authMiddleware, async (req, res) => {
  try {
    const [problems] = await pool.query(
      `SELECT id, title, slug, description, difficulty, points, buggy_code, bug_description,
       starter_code_python, starter_code_java, starter_code_cpp, starter_code_js
       FROM problems WHERE is_debug_challenge = TRUE AND is_approved = TRUE ORDER BY id`
    );
    res.json(problems);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single debug challenge
router.get('/debug/:id', authMiddleware, async (req, res) => {
  try {
    const [problems] = await pool.query(
      `SELECT p.*, c.name as category_name FROM problems p 
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ? AND p.is_debug_challenge = TRUE`, [req.params.id]
    );
    if (problems.length === 0) return res.status(404).json({ error: 'Debug challenge not found' });
    
    const problem = problems[0];
    const [testCases] = await pool.query(
      'SELECT id, input, expected_output, order_num FROM test_cases WHERE problem_id = ? AND is_hidden = FALSE ORDER BY order_num',
      [req.params.id]
    );
    problem.testCases = testCases;
    res.json(problem);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get story mode missions
router.get('/story', authMiddleware, async (req, res) => {
  try {
    const [missions] = await pool.query(
      `SELECT p.id, p.title, p.slug, p.description, p.difficulty, p.points, 
       p.story_order, p.story_title, p.story_narrative,
       up.status as user_status
       FROM problems p 
       LEFT JOIN user_problems up ON p.id = up.problem_id AND up.user_id = ?
       WHERE p.is_story_mission = TRUE AND p.is_approved = TRUE 
       ORDER BY p.story_order`, [req.userId]
    );
    
    // Determine which missions are unlocked
    missions.forEach((m, i) => {
      if (i === 0) m.is_unlocked = true;
      else m.is_unlocked = missions[i-1].user_status === 'solved';
    });
    
    res.json(missions);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
