const API = '/api/items';

const itemList    = document.getElementById('itemList');
const messageBox  = document.getElementById('messageBox');
const titleInput  = document.getElementById('itemTitle');
const descInput   = document.getElementById('itemDesc');
const titleError  = document.getElementById('titleError');
const createBtn   = document.getElementById('createBtn');
const refreshBtn  = document.getElementById('refreshBtn');
const editModal   = new bootstrap.Modal(document.getElementById('editModal'));
const editItemId  = document.getElementById('editItemId');
const editTitle   = document.getElementById('editTitle');
const editDesc    = document.getElementById('editDesc');
const editDone    = document.getElementById('editCompleted');
const editTitleErr= document.getElementById('editTitleError');
const saveEditBtn = document.getElementById('saveEditBtn');

function msg(type, text) {
  messageBox.innerHTML = `<div class="alert alert-${type}">${text}</div>`;
  setTimeout(() => messageBox.innerHTML = '', 3000);
}

function stats(items) {
  document.getElementById('statTotal').textContent   = items.length;
  document.getElementById('statPending').textContent = items.filter(i => !i.completed).length;
  document.getElementById('statDone').textContent    = items.filter(i => i.completed).length;
}

function render(items) {
  stats(items);
  if (!items.length) {
    itemList.innerHTML = `
      <div class="empty-state">
        <div class="icon">📭</div>
        <h5>No items yet</h5>
        <p class="small">Add your first task using the form.</p>
      </div>`;
    return;
  }
  itemList.innerHTML = items.map(item => `
    <div class="item-card">
      <div class="d-flex justify-content-between align-items-start gap-3">
        <div>
          <h5>${item.title}</h5>
          <p>${item.description || 'No description.'}</p>
          <span class="${item.completed ? 'badge-done' : 'badge-pending'}">
            ${item.completed ? '✅ Completed' : '⏳ Pending'}
          </span>
        </div>
        <div class="d-flex flex-column gap-2 flex-shrink-0">
          <button class="btn btn-sm btn-outline-primary" data-id="${item.id}" data-action="edit">Edit</button>
          <button class="btn btn-sm btn-outline-danger"  data-id="${item.id}" data-action="del">Delete</button>
        </div>
      </div>
    </div>`).join('');
}

async function load() {
  try {
    const r = await fetch(API);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    render(await r.json());
  } catch(e) {
    itemList.innerHTML = `<div class="alert alert-danger">Could not load items. Is the server running?</div>`;
  }
}

createBtn.addEventListener('click', async () => {
  titleError.textContent = '';
  const t = titleInput.value.trim();
  const d = descInput.value.trim();
  if (!t)       { titleError.textContent = 'Title is required.'; return; }
  if (t.length < 3) { titleError.textContent = 'Minimum 3 characters.'; return; }

  createBtn.disabled = true;
  createBtn.textContent = 'Adding…';
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({title: t, description: d})
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    titleInput.value = '';
    descInput.value  = '';
    msg('success', `"${data.title}" added!`);
    load();
  } catch(e) {
    msg('danger', e.message);
  } finally {
    createBtn.disabled = false;
    createBtn.textContent = 'Create Item';
  }
});

itemList.addEventListener('click', async e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);

  if (btn.dataset.action === 'edit') {
    const r = await fetch(`${API}/${id}`);
    const item = await r.json();
    editItemId.value   = item.id;
    editTitle.value    = item.title;
    editDesc.value     = item.description || '';
    editDone.checked   = item.completed;
    editTitleErr.textContent = '';
    editModal.show();
  }

  if (btn.dataset.action === 'del') {
    if (!confirm('Delete this item?')) return;
    const res = await fetch(`${API}/${id}`, {method:'DELETE'});
    if (res.ok) { msg('success', 'Deleted.'); load(); }
    else { msg('danger', 'Could not delete item.'); }
  }
});

saveEditBtn.addEventListener('click', async () => {
  editTitleErr.textContent = '';
  const t = editTitle.value.trim();
  if (!t) { editTitleErr.textContent = 'Title is required.'; return; }
  const r = await fetch(`${API}/${editItemId.value}`, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({title: t, description: editDesc.value.trim(), completed: editDone.checked})
  });
  if (r.ok) { editModal.hide(); msg('success', 'Updated!'); load(); }
  else { const d = await r.json(); msg('danger', d.error); }
});

refreshBtn.addEventListener('click', load);
load();
