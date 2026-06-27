const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3005;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), { etag: false, maxAge: 0 }));

let items = [
  { id: 1, title: 'Build task list', description: 'Create a task board UI and connect it to the API.', completed: false },
  { id: 2, title: 'Implement CRUD', description: 'Support create, read, update, and delete operations.', completed: false },
];
let nextId = 3;

app.get('/api/items', (req, res) => {
  res.json(items);
});

app.get('/api/items/:id', (req, res) => {
  const item = items.find((entry) => entry.id === Number(req.params.id));
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(item);
});

app.post('/api/items', (req, res) => {
  const { title, description } = req.body;
  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    return res.status(400).json({ error: 'Title must be at least 3 characters long.' });
  }
  const newItem = {
    id: nextId++,
    title: title.trim(),
    description: description ? description.trim() : '',
    completed: false,
  };
  items.unshift(newItem);
  res.status(201).json(newItem);
});

app.put('/api/items/:id', (req, res) => {
  const item = items.find((entry) => entry.id === Number(req.params.id));
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  const { title, description, completed } = req.body;
  if (title && typeof title === 'string' && title.trim().length < 3) {
    return res.status(400).json({ error: 'Title must be at least 3 characters long.' });
  }
  if (title) item.title = title.trim();
  if (typeof description === 'string') item.description = description.trim();
  if (typeof completed === 'boolean') item.completed = completed;
  res.json(item);
});

app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  const originalLength = items.length;
  items = items.filter((entry) => entry.id !== id);
  if (items.length === originalLength) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.status(204).send();
});

app.listen(port, () => {
  console.log(`Task 5 API server running at http://localhost:${port}`);
});
