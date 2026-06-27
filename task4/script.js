const routes = {
  '/home': renderHome,
  '/form': renderForm,
  '/submissions': renderSubmissions,
};

const state = {
  submissions: [],
};

function setActiveNav(path) {
  const links = document.querySelectorAll('.nav-link');
  links.forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${path}`);
  });
}

function renderHome() {
  const template = document.getElementById('home-template');
  const page = document.getElementById('page-content');
  page.innerHTML = '';
  page.appendChild(document.importNode(template.content, true));
}

function renderForm() {
  const template = document.getElementById('form-template');
  const page = document.getElementById('page-content');
  page.innerHTML = '';
  page.appendChild(document.importNode(template.content, true));

  const form = document.getElementById('feedbackForm');
  const nameInput = document.getElementById('fullName');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const messageInput = document.getElementById('message');
  const strengthText = document.getElementById('strengthText');
  const previewName = document.getElementById('previewName');
  const previewEmail = document.getElementById('previewEmail');
  const previewPassword = document.getElementById('previewPassword');
  const previewMessage = document.getElementById('previewMessage');

  function updatePreview() {
    previewName.textContent = nameInput.value || '-';
    previewEmail.textContent = emailInput.value || '-';
    previewPassword.textContent = passwordInput.value ? '•'.repeat(passwordInput.value.length) : '-';
    previewMessage.textContent = messageInput.value || '-';
  }

  function computeStrength(password) {
    const lengthScore = Math.min(password.length / 10, 1);
    const variety = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].reduce((count, regex) => count + (regex.test(password) ? 1 : 0), 0);
    const score = lengthScore + variety * 0.25;
    if (score >= 1.7) return 'strong';
    if (score >= 1.1) return 'medium';
    return 'weak';
  }

  function showStrength() {
    const strength = computeStrength(passwordInput.value);
    strengthText.textContent = strength;
    const text = document.querySelector('.password-strength');
    text.classList.remove('weak', 'medium', 'strong');
    text.classList.add(strength);
  }

  [nameInput, emailInput, passwordInput, messageInput].forEach((input) => {
    input.addEventListener('input', updatePreview);
  });

  passwordInput.addEventListener('input', showStrength);
  updatePreview();
  showStrength();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = {
      fullName: nameInput.value.trim(),
      email: emailInput.value.trim(),
      password: passwordInput.value,
      message: messageInput.value.trim(),
    };
    const errors = validateFeedback(data);

    document.querySelectorAll('.invalid-feedback').forEach((element) => {
      element.textContent = '';
    });
    document.querySelectorAll('.form-control').forEach((field) => {
      field.classList.remove('is-invalid');
    });

    if (errors.length > 0) {
      errors.forEach(({ field, message }) => {
        const inputField = document.getElementById(field);
        inputField.classList.add('is-invalid');
        inputField.nextElementSibling.textContent = message;
      });
      return;
    }

    state.submissions.unshift({
      id: Date.now(),
      ...data,
      submittedAt: new Date().toLocaleString(),
    });
    form.reset();
    updatePreview();
    showStrength();
    window.location.hash = '#/submissions';
  });
}

function validateFeedback({ fullName, email, password, message }) {
  const errors = [];
  if (fullName.length < 5) {
    errors.push({ field: 'fullName', message: 'Full name must be at least 5 characters.' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.push({ field: 'email', message: 'Please enter a valid email.' });
  }
  // Combined password check — single error message covering all rules
  const pwErrors = [];
  if (password.length < 8) pwErrors.push('at least 8 characters');
  if (!/[A-Z]/.test(password)) pwErrors.push('one uppercase letter');
  if (!/[0-9]/.test(password)) pwErrors.push('one number');
  if (!/[^A-Za-z0-9]/.test(password)) pwErrors.push('one special character');
  if (pwErrors.length > 0) {
    errors.push({ field: 'password', message: `Password must contain: ${pwErrors.join(', ')}.` });
  }
  if (message.length < 20) {
    errors.push({ field: 'message', message: 'Message must be at least 20 characters long.' });
  }
  return errors;
}

function renderSubmissions() {
  const template = document.getElementById('submissions-template');
  const page = document.getElementById('page-content');
  page.innerHTML = '';
  page.appendChild(document.importNode(template.content, true));

  const container = document.getElementById('submissionList');
  if (state.submissions.length === 0) {
    container.innerHTML = '<div class="alert alert-info">No submissions yet. Fill the form to add one.</div>';
    return;
  }
  container.innerHTML = '';
  state.submissions.forEach((submission) => {
    const item = document.createElement('div');
    item.className = 'submission-item';
    item.innerHTML = `
      <h3>${submission.fullName}</h3>
      <p><strong>Email:</strong> ${submission.email}</p>
      <p><strong>Message:</strong> ${submission.message}</p>
      <p><small>Submitted: ${submission.submittedAt}</small></p>
    `;
    container.appendChild(item);
  });
}

function navigate() {
  const path = window.location.hash.replace('#', '') || '/home';
  setActiveNav(path);  const route = routes[path] || renderHome;
  route();
}

window.addEventListener('hashchange', navigate);
window.addEventListener('DOMContentLoaded', navigate);
