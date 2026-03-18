const express = require('express');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

const router = express.Router();

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const JWT_SECRET = process.env.JWT_SECRET;

// Admin login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, message: 'Admin login successful' });
  } else {
    res.status(401).json({ error: 'Invalid admin credentials' });
  }
});

// Admin auth middleware — checks for admin-specific JWT
function adminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Admin token required' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired admin token' });
  }
}

// Verify admin token
router.get('/verify', adminAuth, (req, res) => {
  res.json({ valid: true });
});

// Get admin dashboard stats
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
    const [problemCount] = await pool.query('SELECT COUNT(*) as count FROM problems');
    const [submissionCount] = await pool.query('SELECT COUNT(*) as count FROM submissions');
    const [acceptedCount] = await pool.query("SELECT COUNT(*) as count FROM submissions WHERE status = 'accepted'");
    const [matchCount] = await pool.query('SELECT COUNT(*) as count FROM arena_matches');

    res.json({
      totalUsers: userCount[0].count,
      totalProblems: problemCount[0].count,
      totalSubmissions: submissionCount[0].count,
      acceptedSubmissions: acceptedCount[0].count,
      totalMatches: matchCount[0].count
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT id, username, email, xp, level, problems_solved, current_streak, max_streak, 
       preferred_theme, created_at, last_activity 
       FROM users ORDER BY created_at DESC`
    );
    res.json(users);
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a user
router.delete('/users/:id', adminAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all submissions
router.get('/submissions', adminAuth, async (req, res) => {
  try {
    const [submissions] = await pool.query(
      `SELECT s.id, s.status, s.language, s.runtime_ms, s.score, s.created_at,
       u.username, p.title as problem_title, p.difficulty
       FROM submissions s
       JOIN users u ON s.user_id = u.id
       JOIN problems p ON s.problem_id = p.id
       ORDER BY s.created_at DESC
       LIMIT 100`
    );
    res.json(submissions);
  } catch (error) {
    console.error('Admin submissions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all achievements with unlock counts
router.get('/achievements', adminAuth, async (req, res) => {
  try {
    const [achievements] = await pool.query(
      `SELECT a.*, COUNT(ua.id) as unlocked_count
       FROM achievements a
       LEFT JOIN user_achievements ua ON a.id = ua.achievement_id
       GROUP BY a.id
       ORDER BY a.id`
    );
    res.json(achievements);
  } catch (error) {
    console.error('Admin achievements error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
