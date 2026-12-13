// server.js 
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

//helper: check the data of a transaction
function validateTransaction(body) {
  const { type, amount, category_id, date } = body;
  if (type !== 'income' && type !== 'expense') return 'type must be income or expense';
  if (!(Number(amount) > 0)) return 'amount must be a number greater than 0';
  if (!category_id) return 'category_id is required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return 'date must have the format YYYY-MM-DD';
  const cat = db.prepare('SELECT type FROM categories WHERE id = ?').get(category_id);
  if (!cat) return 'category does not exist';
  if (cat.type !== type) return 'category does not match the transaction type';
  return null;
}

//categories
app.get('/api/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM categories ORDER BY type, name').all());
});

//transactions 
app.get('/api/transactions', (req, res) => {
  const rows = db.prepare(`
    SELECT t.*, c.name AS category
    FROM transactions t JOIN categories c ON c.id = t.category_id
    ORDER BY t.date DESC, t.id DESC
  `).all();
  res.json(rows);
});

app.post('/api/transactions', (req, res) => {
  const error = validateTransaction(req.body);
  if (error) return res.status(400).json({ error });
  const { type, amount, category_id, description, date } = req.body;
  const result = db.prepare(`
    INSERT INTO transactions (type, amount, category_id, description, date)
    VALUES (?, ?, ?, ?, ?)
  `).run(type, Number(amount), category_id, description || '', date);
  res.status(201).json({ id: result.lastInsertRowid });
});

app.put('/api/transactions/:id', (req, res) => {
  const error = validateTransaction(req.body);
  if (error) return res.status(400).json({ error });
  const { type, amount, category_id, description, date } = req.body;
  const result = db.prepare(`
    UPDATE transactions SET type = ?, amount = ?, category_id = ?, description = ?, date = ?
    WHERE id = ?
  `).run(type, Number(amount), category_id, description || '', date, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'transaction not found' });
  res.json({ ok: true });
});

app.delete('/api/transactions/:id', (req, res) => {
  const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'transaction not found' });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Budget Tracker running on http://localhost:${PORT}`);
});