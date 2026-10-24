// server.js - Node.js Express server for handling user statistics
// Storage backend: PostgreSQL (persistent across restarts/idle spin-downs)
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = 8000;

// Simple shared-secret protection for the export endpoint.
// Set this to something private via an environment variable on your host
// (e.g. Render's "Environment" tab) rather than relying on the default.
const EXPORT_KEY = process.env.EXPORT_KEY || 'changeme';

if (!process.env.DATABASE_URL) {
  console.error(
    'Missing DATABASE_URL environment variable. Set it to your Postgres ' +
    'connection string before starting the server (see README).'
  );
  process.exit(1);
}

// Render's external Postgres connection requires SSL; internal connections
// on the same private network typically don't. Set DATABASE_SSL=false to
// disable SSL for local development against a local Postgres instance.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
});

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse JSON bodies
app.use(express.static('.')); // Serve static files from current directory

// Create tables if they don't already exist
async function initializeSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      user_name TEXT,
      first_attempt TIMESTAMPTZ NOT NULL,
      last_activity TIMESTAMPTZ NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS attempts (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(user_id),
      message_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      correct BOOLEAN,
      ts TIMESTAMPTZ NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS button_click_logs (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      ts TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  console.log('Database schema ready');
}

// API endpoint to save button click logs
app.post('/api/log-button-click', async (req, res) => {
  try {
    const { userId, action } = req.body;

    if (!userId || !action) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const now = new Date();
    await pool.query(
      'INSERT INTO button_click_logs (user_id, action, ts) VALUES ($1, $2, $3)',
      [userId, action, now]
    );

    process.stdout.write(`${now.toISOString()} ${userId} ${action}\n`);
    res.json({ success: true, message: 'Button click logged' });
  } catch (error) {
    console.error('Error in /api/log-button-click:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to log button click'
    });
  }
});

// API endpoint to save user progress
app.post('/api/save-progress', async (req, res) => {
  const client = await pool.connect();
  try {
    const { userId, userName, messageId, action, correct, timestamp } = req.body;

    if (!userId || !messageId || !action) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, messageId, action'
      });
    }

    const ts = timestamp ? new Date(timestamp) : new Date();

    await client.query('BEGIN');

    // Create the user on first contact, or just bump last_activity if they
    // already exist. first_attempt and user_name are only ever set once.
    await client.query(
      `INSERT INTO users (user_id, user_name, first_attempt, last_activity)
       VALUES ($1, $2, $3, $3)
       ON CONFLICT (user_id) DO UPDATE SET last_activity = EXCLUDED.last_activity`,
      [userId, userName || `User_${userId}`, ts]
    );

    await client.query(
      `INSERT INTO attempts (user_id, message_id, action, correct, ts)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, messageId, action, correct === undefined ? null : correct, ts]
    );

    await client.query('COMMIT');

    // Compute summary stats for the response
    const { rows } = await pool.query(
      `SELECT
         COUNT(*) AS total_attempts,
         COUNT(*) FILTER (WHERE action = 'question') AS questions_asked,
         COUNT(*) FILTER (WHERE action != 'question' AND correct = true) AS correct_answers
       FROM attempts WHERE user_id = $1`,
      [userId]
    );

    const totalAttempts = parseInt(rows[0].total_attempts, 10);
    const questionsAsked = parseInt(rows[0].questions_asked, 10);
    const correctAnswers = parseInt(rows[0].correct_answers, 10);
    const scored = totalAttempts - questionsAsked;

    res.json({
      success: true,
      message: 'Progress saved successfully',
      userStats: {
        totalAttempts,
        correctAnswers,
        accuracy: scored > 0 ? Math.round((correctAnswers / scored) * 100) : 0
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in /api/save-progress:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  } finally {
    client.release();
  }
});

// API endpoint to get user statistics
app.get('/api/user-stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const userResult = await pool.query('SELECT * FROM users WHERE user_id = $1', [userId]);
    if (userResult.rows.length === 0) {
      return res.json({ success: false, message: 'User not found' });
    }
    const userRow = userResult.rows[0];

    const attemptsResult = await pool.query(
      'SELECT message_id, action, correct, ts FROM attempts WHERE user_id = $1 ORDER BY ts ASC',
      [userId]
    );

    const attempts = attemptsResult.rows.map(r => ({
      messageId: r.message_id,
      action: r.action,
      correct: r.correct,
      timestamp: r.ts.toISOString()
    }));

    const summary = {
      totalAttempts: attempts.length,
      correctAnswers: attempts.filter(a => a.action !== 'question' && a.correct === true).length,
      incorrectAnswers: attempts.filter(a => a.action !== 'question' && a.correct === false).length,
      questionsAsked: attempts.filter(a => a.action === 'question').length,
      messagesCompleted: attempts.filter(a => a.action !== 'question').map(a => a.messageId)
    };

    res.json({
      success: true,
      user: {
        userId: userRow.user_id,
        userName: userRow.user_name,
        firstAttempt: userRow.first_attempt.toISOString(),
        lastActivity: userRow.last_activity.toISOString(),
        attempts,
        summary
      }
    });
  } catch (error) {
    console.error('Error in /api/user-stats:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// API endpoint to export the full statistics set for download
app.get('/api/export', async (req, res) => {
  if (req.query.key !== EXPORT_KEY) {
    return res.status(403).json({ success: false, error: 'Unauthorized' });
  }

  try {
    const usersResult = await pool.query('SELECT * FROM users ORDER BY first_attempt ASC');
    const attemptsResult = await pool.query(
      'SELECT user_id, message_id, action, correct, ts FROM attempts ORDER BY user_id, ts ASC'
    );

    const attemptsByUser = {};
    for (const row of attemptsResult.rows) {
      if (!attemptsByUser[row.user_id]) attemptsByUser[row.user_id] = [];
      attemptsByUser[row.user_id].push({
        messageId: row.message_id,
        action: row.action,
        correct: row.correct,
        timestamp: row.ts.toISOString()
      });
    }

    const users = usersResult.rows.map(userRow => {
      const attempts = attemptsByUser[userRow.user_id] || [];
      return {
        userId: userRow.user_id,
        userName: userRow.user_name,
        firstAttempt: userRow.first_attempt.toISOString(),
        lastActivity: userRow.last_activity.toISOString(),
        attempts,
        summary: {
          totalAttempts: attempts.length,
          correctAnswers: attempts.filter(a => a.action !== 'question' && a.correct === true).length,
          incorrectAnswers: attempts.filter(a => a.action !== 'question' && a.correct === false).length,
          questionsAsked: attempts.filter(a => a.action === 'question').length,
          messagesCompleted: attempts.filter(a => a.action !== 'question').map(a => a.messageId)
        }
      };
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    res.setHeader('Content-Disposition', `attachment; filename="user-statistics-${timestamp}.json"`);
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify({ users }, null, 2));
  } catch (error) {
    console.error('Error in /api/export:', error);
    res.status(500).json({ success: false, error: 'Failed to export statistics' });
  }
});

// Start server
async function startServer() {
  console.log("Current Node.js version:", process.version); 
  console.log("Clean version string:", process.versions.node);
  await initializeSchema();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();