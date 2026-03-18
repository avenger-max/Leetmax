const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// Get leaderboard
router.get('/', async (req, res) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const [users] = await pool.query(
      `SELECT id, username, xp, level, problems_solved, current_streak, max_streak,
       RANK() OVER (ORDER BY xp DESC) as \`rank\`
       FROM users ORDER BY xp DESC LIMIT ? OFFSET ?`,
      [parseInt(limit), offset]
    );

    const [total] = await pool.query('SELECT COUNT(*) as count FROM users');

    res.json({
      leaderboard: users,
      total: total[0].count,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
