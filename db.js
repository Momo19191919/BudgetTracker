const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'budget.db'));
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE,
    type  TEXT NOT NULL CHECK (type IN ('income', 'expense'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    type         TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    amount       REAL NOT NULL CHECK (amount > 0),
    category_id  INTEGER NOT NULL REFERENCES categories(id),
    description  TEXT,
    date         TEXT NOT NULL            -- format YYYY-MM-DD
  );

  CREATE TABLE IF NOT EXISTS budgets (
    month   TEXT PRIMARY KEY,             -- format YYYY-MM
    amount  REAL NOT NULL CHECK (amount >= 0)
  );
`);

const count = db.prepare('SELECT COUNT(*) AS n FROM categories').get().n;
if (count === 0) {
  const insert = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)');
  const defaults = [
    ['Salary', 'income'], ['Other income', 'income'],
    ['Food', 'expense'], ['Rent', 'expense'], ['Transport', 'expense'],
    ['Leisure', 'expense'], ['Shopping', 'expense'], ['Other', 'expense']
  ];
  defaults.forEach(([name, type]) => insert.run(name, type));
}

module.exports = db;