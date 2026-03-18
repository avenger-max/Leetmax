const express = require('express');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all achievements with user unlock status
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [achievements] = await pool.query(
      `SELECT a.*, ua.unlocked_at,
       CASE WHEN ua.id IS NOT NULL THEN TRUE ELSE FALSE END as is_unlocked
       FROM achievements a 
       LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
       ORDER BY a.id`, [req.userId]
    );
    res.json(achievements);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
