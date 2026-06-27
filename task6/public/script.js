const API = '/api';
let token = null;

const authSection      = document.getElementById('authSection');
const appSection       = document.getElementById('appSection');
const globalMsg        = document.getElementById('globalMsg');
const notesMsg         = document.getElementById('notesMsg');
const notesList        = document.getElementById('notesList');
const welcomeText      = document.getElementById('welcomeText');
const noteTitleInput   = document.getElementById('noteTitle');
const noteContentInput = document.getElementById('noteContent');
const saveNoteBtn      = document.getElementById('saveNoteBtn');
const refreshNotesBtn  = document.getElementById('refreshNotesBtn');
const logoutBtn        = document.getElementById('logoutBtn');
const registerBtn      = document.getElementById('registerBtn');
const loginBtn         = document.getElementById('loginBtn');

function showGlobalMsg(type, text) {
  globalMsg.innerHTML = `<div class="alert alert-${type}">${text}</div>`;
  setTimeout(() => globalMsg.innerHTML = '', 4000);
}

function showNotesMsg(type, text) {
  notesMsg.innerHTML = `<div class="alert alert-${type}">${text}</div>`;
  setTimeout(() => notesMsg.innerHTML = '', 3000);
}

async function call(url, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function showApp(username) {
  authSection.classList.add('d-none');
  appSection.classList.remove('d-none');
  welcomeText.textContent = `Welcome, ${username}! 👋`;
  loadNotes();
}

function showAuth() {
  appSection.classList.add('d-none');
  authSection.classList.remove('d-none');
  token = null;
  notesList.innerHTML = '';
}

function escape(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function loadNotes() {
  const { ok, data } = await call(`${API}/notes`);
  if (!ok) { showNotesMsg('danger', data.error || 'Could not load notes.'); return; }

  if (!data.length) {
    notesList.innerHTML = `
      <div class="empty-state">
        <div class="icon">📒</div>
        <h5>No notes yet</h5>
        <p class="small">Create your first note using the form.</p>
      </div>`;
    return;
  }

  notesList.innerHTML = data.map(note => `
    <div class="note-card" data-id="${note.id}">
      <div class="d-flex justify-content-between align-items-start gap-3">
        <div class="flex-grow-1">
          <div class="note-title">${escape(note.title)}</div>
          <div class="note-body">${escape(note.content)}</div>
          <div class="note-time">Updated: ${new Date(note.updatedAt).toLocaleString()}</div>
        </div>
        <div class="d-flex flex-column gap-1 flex-shrink-0">
          <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${note.id}"
            data-title="${escape(note.title)}" data-content="${escape(note.content)}">Edit</button>
          <button class="btn btn-sm btn-outline-danger" data-action="del" data-id="${note.id}">Delete</button>
        </div>
      </div>
    </div>`).join('');
}

// ── Register ──────────────────────────────────────────────────
registerBtn.addEventListener('click', async () => {
  const username = document.getElementById('regUsername').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  if (!username || !email || !password) { showGlobalMsg('warning', 'All fields are required.'); return; }
  const { ok, data } = await call(`${API}/auth/register`, {
    method: 'POST', body: JSON.stringify({ username, email, password })
  });
  if (!ok) { showGlobalMsg('danger', data.error || 'Registration failed.'); return; }
  token = data.token;
  showApp(data.username);
});

// ── Login ─────────────────────────────────────────────────────
loginBtn.addEventListener('click', async () => {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!email || !password) { showGlobalMsg('warning', 'Email and password are required.'); return; }
  const { ok, data } = await call(`${API}/auth/login`, {
    method: 'POST', body: JSON.stringify({ email, password })
  });
  if (!ok) { showGlobalMsg('danger', data.error || 'Login failed.'); return; }
  token = data.token;
  showApp(data.username);
});

// ── Save Note ─────────────────────────────────────────────────
saveNoteBtn.addEventListener('click', async () => {
  const title   = noteTitleInput.value.trim();
  const content = noteContentInput.value.trim();
  if (!title || !content) { showNotesMsg('warning', 'Title and content are required.'); return; }
  const { ok, data } = await call(`${API}/notes`, {
    method: 'POST', body: JSON.stringify({ title, content })
  });
  if (!ok) { showNotesMsg('danger', data.error || 'Could not save note.'); return; }
  noteTitleInput.value   = '';
  noteContentInput.value = '';
  showNotesMsg('success', 'Note saved!');
  loadNotes();
});

// ── Edit / Delete via delegation ──────────────────────────────
notesList.addEventListener('click', async e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id     = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === 'del') {
    if (!confirm('Delete this note?')) return;
    const { ok } = await call(`${API}/notes/${id}`, { method: 'DELETE' });
    if (ok) { showNotesMsg('success', 'Note deleted.'); loadNotes(); }
    else showNotesMsg('danger', 'Could not delete.');
  }

  if (action === 'edit') {
    const card   = btn.closest('.note-card');
    const title   = btn.dataset.title;
    const content = btn.dataset.content;
    card.innerHTML = `
      <div class="mb-2">
        <input class="form-control mb-2" id="et-${id}" value="${escape(title)}"/>
        <textarea class="form-control" id="ec-${id}" rows="3">${escape(content)}</textarea>
      </div>
      <div class="d-flex gap-2 mt-2">
        <button class="btn btn-sm btn-primary"   id="sv-${id}">Save</button>
        <button class="btn btn-sm btn-outline-secondary" id="cl-${id}">Cancel</button>
      </div>`;
    document.getElementById(`cl-${id}`).onclick = () => loadNotes();
    document.getElementById(`sv-${id}`).onclick = async () => {
      const t = document.getElementById(`et-${id}`).value.trim();
      const c = document.getElementById(`ec-${id}`).value.trim();
      if (!t || !c) return;
      const { ok, data } = await call(`${API}/notes/${id}`, {
        method: 'PUT', body: JSON.stringify({ title: t, content: c })
      });
      if (ok) { showNotesMsg('success', 'Note updated.'); loadNotes(); }
      else showNotesMsg('danger', data.error || 'Could not update.');
    };
  }
});

refreshNotesBtn.addEventListener('click', loadNotes);
logoutBtn.addEventListener('click', showAuth);
