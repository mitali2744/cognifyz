const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const port = process.env.PORT || 3007;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(morgan('dev')); // request logging middleware
app.use(express.static(path.join(__dirname, 'public')));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again after a minute.' },
});

const weatherLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10, // stricter limit for external API calls
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Weather API rate limit reached. Try again in a minute.' },
});

app.use(globalLimiter);

// ─── In-memory quote store (simulated internal API resource) ─────────────────
let quotes = [
  { id: 1, text: 'The best way to predict the future is to create it.', author: 'Peter Drucker' },
  { id: 2, text: 'Innovation distinguishes between a leader and a follower.', author: 'Steve Jobs' },
  { id: 3, text: 'Data is the new oil.', author: 'Clive Humby' },
];
let nextQuoteId = 4;

// ─── Simple in-memory cache ───────────────────────────────────────────────────
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getCached(key) {
  if (!cache.has(key)) return null;
  const { value, expiry } = cache.get(key);
  if (Date.now() > expiry) { cache.delete(key); return null; }
  return value;
}

function setCache(key, value) {
  cache.set(key, { value, expiry: Date.now() + CACHE_TTL_MS });
}

// ─── Validation helper ────────────────────────────────────────────────────────
function validateQuote({ text, author }) {
  const errors = [];
  if (!text || typeof text !== 'string' || text.trim().length < 10) {
    errors.push('Quote text must be at least 10 characters.');
  }
  if (!author || typeof author !== 'string' || author.trim().length < 2) {
    errors.push('Author name must be at least 2 characters.');
  }
  return errors;
}

// ─── Quotes CRUD API ──────────────────────────────────────────────────────────
app.get('/api/quotes', (req, res) => {
  res.json(quotes);
});

app.get('/api/quotes/:id', (req, res) => {
  const quote = quotes.find((q) => q.id === Number(req.params.id));
  if (!quote) return res.status(404).json({ error: 'Quote not found.' });
  res.json(quote);
});

app.post('/api/quotes', (req, res) => {
  const errors = validateQuote(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const newQuote = { id: nextQuoteId++, text: req.body.text.trim(), author: req.body.author.trim() };
  quotes.unshift(newQuote);
  res.status(201).json(newQuote);
});

app.put('/api/quotes/:id', (req, res) => {
  const index = quotes.findIndex((q) => q.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Quote not found.' });
  const errors = validateQuote(req.body);
  if (errors.length) return res.status(400).json({ errors });
  quotes[index] = { ...quotes[index], text: req.body.text.trim(), author: req.body.author.trim() };
  res.json(quotes[index]);
});

app.delete('/api/quotes/:id', (req, res) => {
  const id = Number(req.params.id);
  const original = quotes.length;
  quotes = quotes.filter((q) => q.id !== id);
  if (quotes.length === original) return res.status(404).json({ error: 'Quote not found.' });
  res.status(204).send();
});

// ─── External API: Open-Meteo (no API key required) ──────────────────────────
app.get('/api/weather', weatherLimiter, async (req, res) => {
  const { city = 'Mumbai' } = req.query;
  const cacheKey = `weather:${city.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return res.json({ ...cached, fromCache: true });
  }

  // Use Open-Meteo geocoding + weather (no API key)
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoResponse = await fetch(geoUrl);
    if (!geoResponse.ok) throw new Error('Geocoding request failed.');
    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) {
      return res.status(404).json({ error: `City "${city}" not found.` });
    }

    const { latitude, longitude, name, country } = geoData.results[0];
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relative_humidity_2m&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto`;
    const weatherResponse = await fetch(weatherUrl);
    if (!weatherResponse.ok) throw new Error('Weather request failed.');
    const weatherData = await weatherResponse.json();

    const current = weatherData.current_weather;
    const result = {
      city: name,
      country,
      latitude,
      longitude,
      temperature: current.temperature,
      windspeed: current.windspeed,
      weathercode: current.weathercode,
      isDay: current.is_day === 1,
      fromCache: false,
      fetchedAt: new Date().toISOString(),
    };

    setCache(cacheKey, result);
    res.json(result);
  } catch (error) {
    res.status(502).json({ error: 'Failed to fetch weather data. Please try again.' });
  }
});

// ─── External API: Random Joke (JokeAPI – no key required) ───────────────────
app.get('/api/joke', async (req, res) => {
  const bust = req.query.refresh === '1';
  const cacheKey = 'joke:latest';
  if (!bust) {
    const cached = getCached(cacheKey);
    if (cached) return res.json({ ...cached, fromCache: true });
  } else {
    cache.delete(cacheKey);
  }

  try {
    const response = await fetch('https://v2.jokeapi.dev/joke/Programming?safe-mode');
    if (!response.ok) throw new Error('JokeAPI request failed.');
    const data = await response.json();
    const joke = data.type === 'single'
      ? { type: 'single', joke: data.joke }
      : { type: 'twopart', setup: data.setup, delivery: data.delivery };
    setCache(cacheKey, joke);
    res.json({ ...joke, fromCache: false });
  } catch (error) {
    res.status(502).json({ error: 'Failed to fetch joke. Please try again.' });
  }
});

// ─── OAuth Info Endpoint ──────────────────────────────────────────────────────
app.get('/api/oauth-info', (req, res) => {
  res.json({
    description: 'OAuth 2.0 allows secure delegated access without sharing credentials.',
    flows: [
      {
        name: 'Authorization Code',
        use: 'Web apps (server-side)',
        steps: [
          'User clicks "Sign in with Provider"',
          'App redirects to Provider with client_id and scope',
          'User authenticates and grants permission',
          'Provider redirects back with an authorization code',
          'App exchanges code for access_token using client_secret',
          'App uses access_token to call protected APIs',
        ],
      },
      {
        name: 'Client Credentials',
        use: 'Machine-to-machine (no user)',
        steps: [
          'App sends client_id and client_secret to token endpoint',
          'Provider returns access_token',
          'App uses token to call APIs',
        ],
      },
    ],
    bestPractices: [
      'Always use HTTPS',
      'Store tokens securely (HttpOnly cookies or server-side)',
      'Use short-lived tokens with refresh tokens',
      'Validate token scopes on every protected endpoint',
      'Use PKCE for public clients (SPAs, mobile)',
    ],
  });
});

// ─── API Status ───────────────────────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  res.json({
    status: 'OK',
    task: 'Task 7 – Advanced API Usage & External API Integration',
    cacheEntries: cache.size,
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(port, () => {
  console.log(`Task 7 server running at http://localhost:${port}`);
});
