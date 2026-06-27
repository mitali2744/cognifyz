// ─── Utility ──────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showAlert(container, type, text) {
  container.innerHTML = `<div class="alert alert-${type} py-2 px-3 rounded-3">${escapeHtml(text)}</div>`;
  setTimeout(() => { container.innerHTML = ''; }, 4000);
}

// ─── Status ───────────────────────────────────────────────────────────────────
async function refreshStatus() {
  const statusCards = document.getElementById('statusCards');
  try {
    const res = await fetch('/api/status');
    const cacheHeader = res.headers.get('X-Cache') || '?';
    const data = await res.json();
    statusCards.innerHTML = `
      <div class="col-6 col-md-3">
        <div class="stat-card">
          <div class="stat-value">${escapeHtml(data.uptime)}</div>
          <div class="stat-label">Uptime</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="stat-card">
          <div class="stat-value">${data.queueLength}</div>
          <div class="stat-label">Jobs in Queue</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="stat-card">
          <div class="stat-value">${data.completedJobs}</div>
          <div class="stat-label">Completed Jobs</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="stat-card">
          <div class="stat-value">${data.cache.entries}</div>
          <div class="stat-label">Cache Entries</div>
        </div>
      </div>
      <div class="col-12">
        <div class="stat-card text-start">
          <p class="mb-1"><strong>Cache Hit Rate:</strong> ${escapeHtml(data.cache.hitRate)}</p>
          <p class="mb-0 text-muted small"><strong>X-Cache Header:</strong> <code>${cacheHeader}</code> — call again within 10s to see it switch to HIT</p>
        </div>
      </div>
    `;
  } catch (err) {
    statusCards.innerHTML = '<div class="alert alert-danger col-12">Failed to load status.</div>';
  }
}

document.getElementById('refreshStatus').addEventListener('click', refreshStatus);
refreshStatus();

// ─── Cache Demo ───────────────────────────────────────────────────────────────
document.getElementById('computeBtn').addEventListener('click', async () => {
  const n = document.getElementById('fibN').value;
  const resultDiv = document.getElementById('computeResult');
  resultDiv.innerHTML = '<p class="text-muted">Computing…</p>';
  const startTime = performance.now();
  const res = await fetch(`/api/compute?n=${encodeURIComponent(n)}`);
  const clientMs = (performance.now() - startTime).toFixed(1);
  const cacheHeader = res.headers.get('X-Cache') || 'UNKNOWN';
  const data = await res.json();
  const cacheColor = cacheHeader === 'HIT' ? 'success' : 'secondary';
  resultDiv.innerHTML = `
    <h4 class="fw-bold text-success">Fibonacci(${escapeHtml(String(data.n))})</h4>
    <div class="display-6 text-dark mb-3">${escapeHtml(String(data.result))}</div>
    <div class="d-flex flex-wrap gap-2">
      <span class="badge bg-${cacheColor} px-3 py-2 rounded-pill fs-6">X-Cache: ${cacheHeader}</span>
      <span class="badge bg-light text-dark border px-3 py-2 rounded-pill">Server: ${data.computedInMs}ms</span>
      <span class="badge bg-light text-dark border px-3 py-2 rounded-pill">Client round-trip: ${clientMs}ms</span>
    </div>
    <p class="text-muted small mt-3">${escapeHtml(data.note)}</p>
  `;
});

// ─── Cache Stats ──────────────────────────────────────────────────────────────
async function refreshCacheStats() {
  const cacheStats = document.getElementById('cacheStats');
  const res = await fetch('/api/cache/stats');
  const data = await res.json();
  cacheStats.innerHTML = `
    <div class="row g-2 mb-2">
      <div class="col-4 text-center">
        <div class="fw-bold text-success fs-5">${data.entries}</div>
        <div class="text-muted small">Entries</div>
      </div>
      <div class="col-4 text-center">
        <div class="fw-bold text-primary fs-5">${data.hits}</div>
        <div class="text-muted small">Hits</div>
      </div>
      <div class="col-4 text-center">
        <div class="fw-bold text-warning fs-5">${data.misses}</div>
        <div class="text-muted small">Misses</div>
      </div>
    </div>
    <div class="mb-2"><strong>Hit Rate:</strong> ${escapeHtml(data.hitRate)}</div>
    <div>
      <strong>Cached Keys:</strong><br />
      ${data.keys.length ? data.keys.map((k) => `<span class="cache-key">${escapeHtml(k)}</span>`).join('') : '<span class="text-muted small">No cached keys.</span>'}
    </div>
  `;
}

document.getElementById('refreshCache').addEventListener('click', refreshCacheStats);
refreshCacheStats();

document.getElementById('flushCache').addEventListener('click', async () => {
  const res = await fetch('/api/cache', { method: 'DELETE' });
  const data = await res.json();
  showAlert(document.getElementById('flushMsg'), 'success', data.message);
  refreshCacheStats();
  refreshStatus();
});

// ─── Job Queue ────────────────────────────────────────────────────────────────
const jobTypeSelect = document.getElementById('jobType');
const emailRecipientField = document.getElementById('emailField');
const reportPeriodField = document.getElementById('reportField');

jobTypeSelect.addEventListener('change', () => {
  emailRecipientField.style.display = jobTypeSelect.value === 'email' ? 'block' : 'none';
  reportPeriodField.style.display = jobTypeSelect.value === 'report' ? 'block' : 'none';
});

document.getElementById('enqueueBtn').addEventListener('click', async () => {
  const type = jobTypeSelect.value;
  const payload = {};
  if (type === 'email') payload.recipient = document.getElementById('emailRecipient').value;
  if (type === 'report') payload.period = document.getElementById('reportPeriod').value;

  const res = await fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, payload }),
  });
  const data = await res.json();
  if (!res.ok) {
    showAlert(document.getElementById('jobMsg'), 'danger', data.error);
    return;
  }
  showAlert(document.getElementById('jobMsg'), 'success', `Job #${data.job.id} queued!`);
  refreshJobs();
});

function statusBadge(status) {
  const cls = {
    queued: 'badge-queued',
    running: 'badge-running',
    completed: 'badge-completed',
    failed: 'badge-failed',
  }[status] || 'badge-queued';
  return `<span class="badge ${cls} rounded-pill px-2 py-1">${status}</span>`;
}

async function refreshJobs() {
  const jobList = document.getElementById('jobList');
  const res = await fetch('/api/jobs');
  const data = await res.json();
  const allJobs = [...data.queued, ...data.completed];
  if (!allJobs.length) {
    jobList.innerHTML = '<p class="text-muted">No jobs yet. Submit one!</p>';
    return;
  }
  jobList.innerHTML = allJobs.slice(0, 15).map((job) => `
    <div class="job-item">
      <div class="d-flex justify-content-between align-items-center">
        <div>
          <span class="job-type">#${escapeHtml(job.id)}</span>
          <span class="ms-2 text-muted">${escapeHtml(job.type)}</span>
          ${job.auto ? '<span class="badge bg-secondary ms-1">auto</span>' : ''}
        </div>
        ${statusBadge(job.status)}
      </div>
      ${job.result ? `<div class="text-muted small mt-1">✅ ${escapeHtml(job.result)}</div>` : ''}
      ${job.error ? `<div class="text-danger small mt-1">❌ ${escapeHtml(job.error)}</div>` : ''}
      <div class="text-muted small mt-1">Queued: ${new Date(job.queuedAt).toLocaleTimeString()}</div>
    </div>
  `).join('');
}

document.getElementById('refreshJobs').addEventListener('click', refreshJobs);
setInterval(refreshJobs, 3000); // auto-refresh jobs
refreshJobs();

// ─── Live Log Viewer ──────────────────────────────────────────────────────────
const logViewer = document.getElementById('logViewer');
let logPaused = false;
let logInterval;

function logColorClass(type) {
  return `log-${type}`;
}

async function refreshLogs() {
  if (logPaused) return;
  const res = await fetch('/api/logs?limit=80');
  const logs = await res.json();
  logViewer.innerHTML = logs.map((entry) => {
    const time = new Date(entry.timestamp).toLocaleTimeString();
    return `<div class="${logColorClass(entry.type)}">[${time}] [${entry.type.toUpperCase()}] ${escapeHtml(entry.message)}</div>`;
  }).join('');
}

document.getElementById('toggleLogs').addEventListener('click', (e) => {
  logPaused = !logPaused;
  e.target.textContent = logPaused ? 'Resume' : 'Pause';
  const dot = document.getElementById('liveDot');
  dot.classList.toggle('paused', logPaused);
});

document.getElementById('clearLogs').addEventListener('click', () => {
  logViewer.innerHTML = '';
});

logInterval = setInterval(refreshLogs, 3000);
refreshLogs();
