const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');
const { getLevelProgress } = require('../services/xp');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );

    // Initialize skill progress
    const skills = ['Arrays', 'Strings', 'Hashing', 'Sorting', 'Binary Search', 'Graphs', 'Dynamic Programming', 'Trees', 'Recursion', 'Math'];
    for (const skill of skills) {
      await pool.query(
        'INSERT INTO skill_progress (user_id, skill_name, is_unlocked) VALUES (?, ?, ?)',
        [result.insertId, skill, skill === 'Arrays' || skill === 'Strings']
      );
    }

    const token = jwt.sign({ userId: result.insertId, username }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: result.insertId, username, email } });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update streak
    const today = new Date().toISOString().split('T')[0];
    const lastActivity = user.last_activity ? new Date(user.last_activity).toISOString().split('T')[0] : null;
    
    let newStreak = user.current_streak;
    if (lastActivity) {
      const diff = (new Date(today) - new Date(lastActivity)) / (1000 * 60 * 60 * 24);
      if (diff === 1) newStreak += 1;
      else if (diff > 1) newStreak = 1;
    } else {
      newStreak = 1;
    }

    const maxStreak = Math.max(newStreak, user.max_streak);
    await pool.query('UPDATE users SET last_activity = ?, current_streak = ?, max_streak = ? WHERE id = ?',
      [today, newStreak, maxStreak, user.id]);

    const token = jwt.sign({ userId: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        xp: user.xp,
        level: user.level,
        problems_solved: user.problems_solved,
        current_streak: newStreak,
        max_streak: maxStreak,
        preferred_theme: user.preferred_theme,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, email, xp, level, problems_solved, current_streak, max_streak, preferred_theme, created_at FROM users WHERE id = ?',
      [req.userId]
    );
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = users[0];
    const levelProgress = getLevelProgress(user.xp);

    // Get achievements
    const [achievements] = await pool.query(
      `SELECT a.*, ua.unlocked_at FROM achievements a 
       LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
       ORDER BY a.id`, [req.userId]
    );

    // Get rank (two-step to avoid subquery issues)
    const userXp = user.xp || 0;
    const [rank] = await pool.query(
      'SELECT COUNT(*) + 1 as `rank` FROM users WHERE xp > ?', [userXp]
    );

    // Get recent submissions
    const [submissions] = await pool.query(
      `SELECT s.*, p.title, p.difficulty FROM submissions s 
       JOIN problems p ON s.problem_id = p.id 
       WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 10`, [req.userId]
    );

    // Get skill progress
    const [skills] = await pool.query(
      'SELECT * FROM skill_progress WHERE user_id = ? ORDER BY id', [req.userId]
    );

    res.json({
      ...user,
      ...levelProgress,
      rank: rank[0].rank,
      achievements,
      recentSubmissions: submissions,
      skills
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update theme
router.put('/theme', authMiddleware, async (req, res) => {
  try {
    const { theme } = req.body;
    await pool.query('UPDATE users SET preferred_theme = ? WHERE id = ?', [theme, req.userId]);
    res.json({ success: true, theme });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
