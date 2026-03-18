const express = require('express');
const pool = require('../config/db');
const { authMiddleware, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Get all problems with filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { difficulty, category, search, page = 1, limit = 20 } = req.query;
    let query = `SELECT p.*, c.name as category_name, c.icon as category_icon, c.color as category_color FROM problems p LEFT JOIN categories c ON p.category_id = c.id WHERE p.is_approved = TRUE`;
    const params = [];

    if (difficulty) { query += ' AND p.difficulty = ?'; params.push(difficulty); }
    if (category) { query += ' AND c.slug = ?'; params.push(category); }
    if (search) { query += ' AND (p.title LIKE ? OR p.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    query += ' ORDER BY p.id ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const [problems] = await pool.query(query, params);

    // If user is logged in, get their solve status
    if (req.userId) {
      const [userProblems] = await pool.query(
        'SELECT problem_id, status FROM user_problems WHERE user_id = ?', [req.userId]
      );
      const statusMap = {};
      userProblems.forEach(up => statusMap[up.problem_id] = up.status);
      problems.forEach(p => p.user_status = statusMap[p.id] || null);
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM problems p LEFT JOIN categories c ON p.category_id = c.id WHERE p.is_approved = TRUE';
    const countParams = [];
    if (difficulty) { countQuery += ' AND p.difficulty = ?'; countParams.push(difficulty); }
    if (category) { countQuery += ' AND c.slug = ?'; countParams.push(category); }
    const [countResult] = await pool.query(countQuery, countParams);

    res.json({ problems, total: countResult[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Problems list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get categories
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.query(
      `SELECT c.*, COUNT(p.id) as problem_count 
       FROM categories c LEFT JOIN problems p ON c.id = p.category_id AND p.is_approved = TRUE
       GROUP BY c.id ORDER BY c.id`
    );
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single problem
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const [problems] = await pool.query(
      `SELECT p.*, c.name as category_name, c.icon as category_icon 
       FROM problems p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?`, [req.params.id]
    );
    if (problems.length === 0) return res.status(404).json({ error: 'Problem not found' });

    const problem = problems[0];

    // Get visible test cases
    const [testCases] = await pool.query(
      'SELECT id, input, expected_output, order_num FROM test_cases WHERE problem_id = ? AND is_hidden = FALSE ORDER BY order_num',
      [req.params.id]
    );
    problem.testCases = testCases;

    // Get total test case count
    const [totalTC] = await pool.query('SELECT COUNT(*) as total FROM test_cases WHERE problem_id = ?', [req.params.id]);
    problem.totalTestCases = totalTC[0].total;

    // User status
    if (req.userId) {
      const [up] = await pool.query('SELECT * FROM user_problems WHERE user_id = ? AND problem_id = ?', [req.userId, req.params.id]);
      problem.user_status = up.length > 0 ? up[0] : null;
    }

    res.json(problem);
  } catch (error) {
    console.error('Problem detail error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create problem (user-generated)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, difficulty, points, category_id, starter_code_python, starter_code_java, starter_code_cpp, starter_code_js, test_cases } = req.body;

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    
    const [result] = await pool.query(
      `INSERT INTO problems (title, slug, description, difficulty, points, category_id, 
       starter_code_python, starter_code_java, starter_code_cpp, starter_code_js, 
       created_by, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE)`,
      [title, slug, description, difficulty || 'easy', points || 10, category_id,
       starter_code_python || '', starter_code_java || '', starter_code_cpp || '', starter_code_js || '',
       req.userId]
    );

    // Insert test cases
    if (test_cases && test_cases.length > 0) {
      for (let i = 0; i < test_cases.length; i++) {
        await pool.query(
          'INSERT INTO test_cases (problem_id, input, expected_output, is_hidden, order_num) VALUES (?, ?, ?, ?, ?)',
          [result.insertId, test_cases[i].input, test_cases[i].expected_output, test_cases[i].is_hidden || false, i + 1]
        );
      }
    }

    res.status(201).json({ id: result.insertId, message: 'Problem created. Pending approval.' });
  } catch (error) {
    console.error('Create problem error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
