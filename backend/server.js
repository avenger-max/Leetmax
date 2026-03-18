const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const pool = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problems'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/leaderboard', require('./routes/leaderboard'));
app.use('/api/achievements', require('./routes/achievements'));
app.use('/api/challenges', require('./routes/challenges'));
app.use('/api/arena', require('./routes/arena'));
app.use('/api/portfolio', require('./routes/portfolio'));
app.use('/api/admin', require('./routes/admin'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
  }
});

// Initialize database and start server
async function initDB() {
  try {
    // Test connection
    const connection = await pool.getConnection();
    console.log('✅ MySQL connected successfully');
    
    // Run schema if tables don't exist
    try {
      const [tables] = await connection.query("SHOW TABLES LIKE 'users'");
      if (tables.length === 0) {
        console.log('📦 Initializing database schema...');
        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        const statements = schema.split(';').filter(s => s.trim().length > 0);
        for (const stmt of statements) {
          try {
            await connection.query(stmt);
          } catch (e) {
            // Skip errors for IF NOT EXISTS tables that might partially exist
            if (!e.message.includes('already exists') && !e.message.includes('Duplicate')) {
              console.warn('⚠️ Schema warning:', e.message.substring(0, 100));
            }
          }
        }
        console.log('✅ Database schema initialized');
      } else {
        console.log('✅ Database tables already exist');
      }
    } catch (schemaErr) {
      console.warn('⚠️ Schema init warning:', schemaErr.message);
    }
    
    connection.release();
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.log('⚠️ Server will start without database. Make sure MySQL is running and the database exists.');
    console.log('   Run: CREATE DATABASE leetmax;');
  }
}

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════╗
║         🚀 LeetMax Server               ║
║         Running on port ${PORT}             ║
║         http://localhost:${PORT}            ║
╠══════════════════════════════════════════╣
║  Frontend: http://localhost:${PORT}         ║
║  API:      http://localhost:${PORT}/api     ║
╚══════════════════════════════════════════╝
    `);
  });
});

module.exports = app;
