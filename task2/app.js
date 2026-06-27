const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;
const submissions = [];

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render('index', { errors: null, formData: {}, submissions });
});

app.post('/submit', (req, res) => {
  const { username, email, age, comments } = req.body;
  const errors = [];

  if (!username || username.trim().length < 4) {
    errors.push('Username must be at least 4 characters.');
  }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  const ageValue = parseInt(age, 10);
  if (!age || Number.isNaN(ageValue) || ageValue < 13 || ageValue > 100) {
    errors.push('Age must be a number between 13 and 100.');
  }
  if (!comments || comments.trim().length < 15) {
    errors.push('Comments must be at least 15 characters.');
  }

  if (errors.length > 0) {
    return res.render('index', {
      errors,
      formData: { username, email, age, comments },
      submissions,
    });
  }

  submissions.unshift({ username, email, age: ageValue, comments, submittedAt: new Date() });
  res.render('submissions', { submissions });
});

app.listen(port, () => {
  console.log(`Task 2 server running at http://localhost:${port}`);
});
