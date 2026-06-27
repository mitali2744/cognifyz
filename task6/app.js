const express = require('express');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const port = process.env.PORT || 3006;
const jwtSecret = process.env.JWT_SECRET || 'cognifyz_task6_secret';
const dbFile = path.join(__dirname, 'task6.sqlite');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database(dbFile, (error) => {
  if (error) {
    console.error('SQLite open error:', error);
    process.exit(1);
  }
});

const initSql = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY(userId) REFERENCES users(id)
);
`;

db.exec(initSql, (error) => {
  if (error) {
    console.error('SQLite init error:', error);
    process.exit(1);
  }
});

function generateToken(user) {
  return jwt.sign({ userId: user.id, username: user.username, email: user.email }, jwtSecret, {
    expiresIn: '2h',
  });
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization header.' });
  }
  const token = authHeader.split(' ')[1];
  jwt.verify(token, jwtSecret, (err, payload) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }
    req.user = payload;
    next();
  });
}

app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const createdAt = new Date().toISOString();
  const insert = 'INSERT INTO users (username, email, passwordHash, createdAt) VALUES (?, ?, ?, ?)';

  db.run(insert, [username.trim(), email.trim().toLowerCase(), passwordHash, createdAt], function (error) {
    if (error) {
      if (error.code === 'SQLITE_CONSTRAINT') {
        return res.status(409).json({ error: 'Email or username already registered.' });
      }
      return res.status(500).json({ error: 'Unable to create user.' });
    }
    const token = generateToken({ id: this.lastID, username, email });
    res.status(201).json({ token, username, email });
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const query = 'SELECT id, username, email, passwordHash FROM users WHERE email = ?';
  db.get(query, [email.trim().toLowerCase()], async (error, user) => {
    if (error) {
      return res.status(500).json({ error: 'Login failed.' });
    }
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    const token = generateToken(user);
    res.json({ token, username: user.username, email: user.email });
  });
});

app.get('/api/notes', authenticate, (req, res) => {
  const query = 'SELECT id, title, content, createdAt, updatedAt FROM notes WHERE userId = ? ORDER BY updatedAt DESC';
  db.all(query, [req.user.userId], (error, rows) => {
    if (error) {
      return res.status(500).json({ error: 'Could not load notes.' });
    }
    res.json(rows);
  });
});

app.post('/api/notes', authenticate, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }
  const now = new Date().toISOString();
  const insert = 'INSERT INTO notes (userId, title, content, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)';
  db.run(insert, [req.user.userId, title.trim(), content.trim(), now, now], function (error) {
    if (error) {
      return res.status(500).json({ error: 'Could not create note.' });
    }
    res.status(201).json({ id: this.lastID, title, content, createdAt: now, updatedAt: now });
  });
});

app.put('/api/notes/:id', authenticate, (req, res) => {
  const { title, content } = req.body;
  const noteId = Number(req.params.id);
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }
  const now = new Date().toISOString();
  const update = 'UPDATE notes SET title = ?, content = ?, updatedAt = ? WHERE id = ? AND userId = ?';
  db.run(update, [title.trim(), content.trim(), now, noteId, req.user.userId], function (error) {
    if (error) {
      return res.status(500).json({ error: 'Could not update note.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    res.json({ id: noteId, title, content, updatedAt: now });
  });
});

app.delete('/api/notes/:id', authenticate, (req, res) => {
  const noteId = Number(req.params.id);
  const del = 'DELETE FROM notes WHERE id = ? AND userId = ?';
  db.run(del, [noteId, req.user.userId], function (error) {
    if (error) {
      return res.status(500).json({ error: 'Could not delete note.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    res.status(204).send();
  });
});

app.get('/api/me', authenticate, (req, res) => {
  res.json({ userId: req.user.userId, username: req.user.username, email: req.user.email });
});

app.get('/api/status', (req, res) => {
  res.json({ status: 'OK', task: 'Task 6 authentication and database integration' });
});

app.listen(port, () => {
  console.log(`Task 6 server running at http://localhost:${port}`);
});
