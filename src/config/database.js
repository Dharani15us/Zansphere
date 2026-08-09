const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

let pool;

const useSqlite = process.env.USE_SQLITE === 'true' || process.env.NODE_ENV === 'test';

if (useSqlite) {
  const BetterSqlite = require('better-sqlite3');
  // Use in-memory for tests, or persistent database.sqlite for development
  const dbPath = process.env.NODE_ENV === 'test' ? ':memory:' : path.join(__dirname, '../../database.sqlite');
  const db = new BetterSqlite(dbPath);

  // Enable foreign keys
  db.pragma('foreign_keys = ON');

  // Auto-initialize schema if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      UNIQUE(group_id, email),
      UNIQUE(group_id, name)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      amount DECIMAL(10, 2) NOT NULL,
      payer_id INTEGER NOT NULL,
      split_type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY (payer_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expense_splits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      amount DECIMAL(10, 2) NOT NULL,
      percentage DECIMAL(5, 2),
      FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
      UNIQUE(expense_id, member_id)
    );
  `);

  // Seed sample data if empty
  const countRow = db.prepare('SELECT COUNT(*) as count FROM groups').get();
  if (countRow.count === 0) {
    db.exec(`
      INSERT INTO groups (id, name, description) VALUES
      (1, 'Goa Trip 2026', 'Vacation expenses for Goa trip'),
      (2, 'Roommates', 'Shared apartment expenses');

      INSERT INTO members (id, group_id, name, email) VALUES
      (1, 1, 'Alice', 'alice@example.com'),
      (2, 1, 'Bob', 'bob@example.com'),
      (3, 1, 'Charlie', 'charlie@example.com'),
      (4, 2, 'David', 'david@example.com'),
      (5, 2, 'Emma', 'emma@example.com');
    `);
  }

  const executeQuery = (sql, params = []) => {
    const trimSql = sql.trim().toUpperCase();
    if (trimSql.startsWith('SELECT') || trimSql.startsWith('SHOW') || trimSql.startsWith('PRAGMA')) {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...params);
      return [rows];
    } else {
      const stmt = db.prepare(sql);
      const info = stmt.run(...params);
      return [{ insertId: Number(info.lastInsertRowid), affectedRows: info.changes }];
    }
  };

  pool = {
    async query(sql, params = []) {
      return executeQuery(sql, params);
    },
    async getConnection() {
      return {
        async query(sql, params = []) {
          return executeQuery(sql, params);
        },
        async beginTransaction() {
          db.prepare('BEGIN TRANSACTION').run();
        },
        async commit() {
          db.prepare('COMMIT').run();
        },
        async rollback() {
          db.prepare('ROLLBACK').run();
        },
        release() {}
      };
    }
  };
} else {
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'expense_splitter',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
}

module.exports = pool;
