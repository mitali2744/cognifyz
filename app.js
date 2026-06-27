const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render('index', { errors: null, formData: {} });
});

app.post('/submit', (req, res) => {
  const { fullName, email, message } = req.body;
  const errors = [];

  if (!fullName || fullName.trim().length < 3) {
    errors.push('Full Name must be at least 3 characters long.');
  }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (!message || message.trim().length < 10) {
    errors.push('Message must contain at least 10 characters.');
  }

  if (errors.length > 0) {
    return res.render('index', { errors, formData: { fullName, email, message } });
  }

  res.render('result', { fullName, email, message });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
