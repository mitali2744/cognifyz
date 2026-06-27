// ─── Utility ──────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showAlert(container, type, text) {
  container.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">
    ${escapeHtml(text)}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  </div>`;
}

// ─── Weather code → emoji map ─────────────────────────────────────────────────
function weatherEmoji(code) {
  if (code === 0) return '☀️';
  if (code <= 2) return '⛅';
  if (code <= 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 57) return '🌦️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  if (code <= 99) return '⛈️';
  return '🌡️';
}

function weatherDesc(code) {
  if (code === 0) return 'Clear sky';
  if (code <= 2) return 'Partly cloudy';
  if (code <= 3) return 'Overcast';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Unknown';
}

// ─── Quotes ───────────────────────────────────────────────────────────────────
const quoteList = document.getElementById('quoteList');
const quoteMessage = document.getElementById('quoteMsg');
const quoteSaveBtn = document.getElementById('quoteSaveBtn');
const quoteCancelBtn = document.getElementById('quoteCancelBtn');
const editQuoteId = document.getElementById('editQuoteId');

async function loadQuotes() {
  const res = await fetch('/api/quotes');
  const data = await res.json();
  if (!data.length) {
    quoteList.innerHTML = '<p class="text-muted">No quotes yet. Add one!</p>';
    return;
  }
  quoteList.innerHTML = data.map((q) => `
    <div class="quote-item">
      <blockquote>"${escapeHtml(q.text)}"</blockquote>
      <cite>— ${escapeHtml(q.author)}</cite>
      <div class="mt-2 d-flex gap-2">
        <button class="btn btn-sm btn-outline-primary" onclick="startEditQuote(${q.id}, '${escapeHtml(q.text).replace(/'/g,"\\'")}', '${escapeHtml(q.author).replace(/'/g,"\\'")}')">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteQuote(${q.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

window.startEditQuote = function (id, text, author) {
  editQuoteId.value = id;
  document.getElementById('quoteText').value = text;
  document.getElementById('quoteAuthor').value = author;
  quoteSaveBtn.textContent = 'Update Quote';
  quoteCancelBtn.classList.remove('d-none');
  document.getElementById('quotes').scrollIntoView({ behavior: 'smooth' });
};

quoteCancelBtn.addEventListener('click', () => {
  editQuoteId.value = '';
  document.getElementById('quoteText').value = '';
  document.getElementById('quoteAuthor').value = '';
  quoteSaveBtn.textContent = 'Add Quote';
  quoteCancelBtn.classList.add('d-none');
});

quoteSaveBtn.addEventListener('click', async () => {
  const text = document.getElementById('quoteText').value.trim();
  const author = document.getElementById('quoteAuthor').value.trim();
  const id = editQuoteId.value;

  const url = id ? `/api/quotes/${id}` : '/api/quotes';
  const method = id ? 'PUT' : 'POST';
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, author }),
  });
  const data = await res.json();
  if (!res.ok) {
    showAlert(quoteMessage, 'danger', (data.errors || [data.error]).join(' '));
    return;
  }
  showAlert(quoteMessage, 'success', id ? 'Quote updated!' : 'Quote added!');
  editQuoteId.value = '';
  document.getElementById('quoteText').value = '';
  document.getElementById('quoteAuthor').value = '';
  quoteSaveBtn.textContent = 'Add Quote';
  quoteCancelBtn.classList.add('d-none');
  loadQuotes();
});

window.deleteQuote = async function (id) {
  if (!confirm('Delete this quote?')) return;
  const res = await fetch(`/api/quotes/${id}`, { method: 'DELETE' });
  if (res.ok) {
    showAlert(quoteMessage, 'success', 'Quote deleted.');
    loadQuotes();
  } else {
    showAlert(quoteMessage, 'danger', 'Could not delete quote.');
  }
};

document.getElementById('refreshQuotes').addEventListener('click', loadQuotes);

// ─── Weather ──────────────────────────────────────────────────────────────────
document.getElementById('fetchWeather').addEventListener('click', async () => {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;
  const btn = document.getElementById('fetchWeather');
  btn.disabled = true;
  btn.textContent = 'Loading…';
  const weatherResult = document.getElementById('weatherResult');
  const weatherContent = document.getElementById('weatherContent');

  try {
    const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    const data = await res.json();
    if (!res.ok) {
      weatherResult.classList.remove('d-none');
      weatherContent.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.error)}</div>`;
      return;
    }
    weatherResult.classList.remove('d-none');
    weatherContent.innerHTML = `
      <div class="d-flex align-items-center gap-3 mb-3">
        <div class="weather-icon">${weatherEmoji(data.weathercode)}</div>
        <div>
          <div class="weather-temp">${data.temperature}°C</div>
          <div class="text-muted">${weatherDesc(data.weathercode)}</div>
        </div>
      </div>
      <h4 class="fw-bold mb-2">${escapeHtml(data.city)}, ${escapeHtml(data.country)}</h4>
      <div class="mt-1">
        <span class="weather-badge">💨 Wind: ${data.windspeed} km/h</span>
        <span class="weather-badge">${data.isDay ? '🌞 Daytime' : '🌙 Nighttime'}</span>
        <span class="weather-badge">${data.fromCache ? '📦 Cached' : '🔄 Live'}</span>
      </div>
      <small class="text-muted d-block mt-2">Fetched: ${new Date(data.fetchedAt).toLocaleString()}</small>
    `;
  } catch (err) {
    weatherResult.classList.remove('d-none');
    weatherContent.innerHTML = `<div class="alert alert-danger">Network error. Please try again.</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Get Weather';
  }
});

// ─── Joke ─────────────────────────────────────────────────────────────────────
document.getElementById('fetchJoke').addEventListener('click', async () => {
  const jokeContent = document.getElementById('jokeContent');
  const cacheNote = document.getElementById('jokeCacheNote');
  const btn = document.getElementById('fetchJoke');
  const isRefresh = btn.dataset.fetched === '1';
  jokeContent.textContent = 'Loading joke…';
  try {
    const url = isRefresh ? '/api/joke?refresh=1' : '/api/joke';
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) {
      jokeContent.textContent = data.error || 'Failed to load joke.';
      return;
    }
    if (data.type === 'single') {
      jokeContent.textContent = data.joke;
    } else {
      jokeContent.innerHTML = `<strong>${escapeHtml(data.setup)}</strong><br/><br/>😄 ${escapeHtml(data.delivery)}`;
    }
    cacheNote.classList.remove('d-none');
    cacheNote.textContent = data.fromCache ? '📦 Served from server cache' : '🔄 Fresh from JokeAPI';
    btn.dataset.fetched = '1';
    btn.textContent = '🔄 Get Another Joke';
  } catch (err) {
    jokeContent.textContent = 'Network error. Please try again.';
  }
});

// ─── OAuth Info ───────────────────────────────────────────────────────────────
document.getElementById('loadOauth').addEventListener('click', async () => {
  const oauthContent = document.getElementById('oauthContent');
  const btn = document.getElementById('loadOauth');
  btn.disabled = true;
  try {
    const res = await fetch('/api/oauth-info');
    const data = await res.json();
    oauthContent.innerHTML = `
      <div class="col-12 mb-3">
        <div class="oauth-item">
          <p class="mb-0">${escapeHtml(data.description)}</p>
        </div>
      </div>
      ${data.flows.map((flow) => `
        <div class="col-md-6">
          <div class="oauth-item">
            <h5>${escapeHtml(flow.name)}</h5>
            <p class="text-muted small mb-2">Used for: ${escapeHtml(flow.use)}</p>
            <ol class="ps-3">
              ${flow.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
            </ol>
          </div>
        </div>
      `).join('')}
      <div class="col-12">
        <div class="oauth-item">
          <h5>Best Practices</h5>
          <div class="mt-2">
            ${data.bestPractices.map((p) => `<span class="bp-tag">${escapeHtml(p)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
    btn.textContent = 'Reload OAuth Info';
    btn.disabled = false;
  } catch (err) {
    oauthContent.innerHTML = '<div class="alert alert-danger">Failed to load OAuth info.</div>';
    btn.disabled = false;
  }
});

// ─── Init ─────────────────────────────────────────────────────────────────────
loadQuotes();
