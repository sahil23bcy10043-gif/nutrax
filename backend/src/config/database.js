/**
 * Database Configuration
 * SQLite database initialization and schema management
 * Uses sql.js (pure JS WASM implementation) for cross-platform compatibility
 */

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'nutrax.db');
let db = null;
let dbReady = null;

/**
 * Initialize sql.js and load or create database
 */
async function initDbAsync() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      age INTEGER,
      gender TEXT,
      weight REAL,
      height REAL,
      dietary_type TEXT DEFAULT 'veg',
      allergies TEXT DEFAULT '[]',
      health_goals TEXT DEFAULT '[]',
      budget TEXT DEFAULT 'medium',
      lifestyle TEXT DEFAULT 'moderate',
      favorite_cuisines TEXT DEFAULT '[]',
      junk_frequency INTEGER DEFAULT 3,
      daily_routine TEXT DEFAULT 'regular',
      onboarding_complete INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS meal_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      meal_type TEXT NOT NULL,
      meal_name TEXT NOT NULL,
      calories INTEGER DEFAULT 0,
      protein REAL DEFAULT 0,
      carbs REAL DEFAULT 0,
      fat REAL DEFAULT 0,
      fiber REAL DEFAULT 0,
      category TEXT,
      cuisine TEXT,
      cost_level TEXT DEFAULT 'medium',
      was_craving_swap INTEGER DEFAULT 0,
      original_craving TEXT,
      status TEXT DEFAULT 'accepted',
      explanation TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      preference_key TEXT NOT NULL,
      preference_value TEXT NOT NULL,
      confidence_score REAL DEFAULT 0.5,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, preference_key, preference_value)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS feedback_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      meal_log_id INTEGER,
      feedback_type TEXT NOT NULL,
      meal_name TEXT,
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS daily_meal_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_date TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      meal_data TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, plan_date, meal_type)
    )
  `);

  // Create indexes
  db.run('CREATE INDEX IF NOT EXISTS idx_meal_logs_user ON meal_logs(user_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_meal_logs_date ON meal_logs(logged_at)');
  db.run('CREATE INDEX IF NOT EXISTS idx_preferences_user ON user_preferences(user_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback_logs(user_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date ON daily_meal_plans(user_id, plan_date)');

  // Save to disk
  saveDb();

  console.log('  Database initialized successfully');
  return db;
}

/**
 * Save database to disk (debounced)
 */
let saveTimeout = null;
function saveDb() {
  // Debounce saves - only write after 2 seconds of inactivity
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    if (db) {
      try {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(DB_PATH, buffer);
      } catch (e) {
        console.error('Failed to save database:', e.message);
      }
    }
  }, 2000);
}

// Also auto-save every 60 seconds as backup
setInterval(() => {
  if (db) {
    try {
      const data = db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(DB_PATH, buffer);
    } catch (e) {
      console.error('Auto-save failed:', e.message);
    }
  }
}, 60000);

/**
 * Get database instance (singleton).
 * Returns a wrapper that mimics the better-sqlite3 API using sql.js
 */
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }

  return {
    /**
     * Prepare a statement (mimics better-sqlite3's prepare().get/all/run)
     */
    prepare(sql) {
      return {
        get(...params) {
          try {
            const stmt = db.prepare(sql);
            if (params.length > 0) stmt.bind(params);
            if (stmt.step()) {
              const row = stmt.getAsObject();
              stmt.free();
              // Don't save on read operations
              return row;
            }
            stmt.free();
            return undefined;
          } catch (e) {
            console.error('DB get error:', e.message, sql);
            return undefined;
          }
        },
        all(...params) {
          try {
            const results = [];
            const stmt = db.prepare(sql);
            if (params.length > 0) stmt.bind(params);
            while (stmt.step()) {
              results.push(stmt.getAsObject());
            }
            stmt.free();
            // Don't save on read operations
            return results;
          } catch (e) {
            console.error('DB all error:', e.message, sql);
            return [];
          }
        },
        run(...params) {
          try {
            db.run(sql, params);
            // Only save on write operations
            saveDb();
            const lastId = db.exec("SELECT last_insert_rowid() as id")[0]?.values[0]?.[0] || 0;
            return { lastInsertRowid: lastId, changes: db.getRowsModified() };
          } catch (e) {
            console.error('DB run error:', e.message, sql);
            throw e; // Throw error so controller can handle it
          }
        }
      };
    },
    exec(sql) {
      try {
        db.run(sql);
        // Only save if it's a write operation
        if (sql.toUpperCase().match(/^(INSERT|UPDATE|DELETE|CREATE)/)) {
          saveDb();
        }
      } catch (e) {
        console.error('DB exec error:', e.message, sql);
        throw e;
      }
    }
  };
}

/**
 * Initialize database (async wrapper that blocks until ready)
 */
function initDatabase() {
  dbReady = initDbAsync().catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
  return dbReady;
}

/**
 * Wait for database to be ready
 */
async function waitForDb() {
  if (dbReady) await dbReady;
}

module.exports = { getDb, initDatabase, waitForDb, saveDb };
