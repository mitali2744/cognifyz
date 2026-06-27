const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const port = process.env.PORT || 3008;

// ════════════════════════════════════════════════════════════════════
// 1. MIDDLEWARE LAYER
// ════════════════════════════════════════════════════════════════════

// Request ID middleware – stamps every request with a unique ID
app.use((req, res, next) => {
  req.requestId = uuidv4();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});

// HTTP request logger (using morgan)
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// Parse JSON & URL-encoded bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(cors());

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Request timing middleware
app.use((req, res, next) => {
  req.startTime = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    serverLog('request', `${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms) [${req.requestId.slice(0, 8)}]`);
  });
  next();
});

// ════════════════════════════════════════════════════════════════════
// 2. SERVER-SIDE CACHING
// ════════════════════════════════════════════════════════════════════

class MemoryCache {
  constructor() {
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  get(key) {
    if (!this.store.has(key)) { this.misses++; return null; }
    const entry = this.store.get(key);
    if (Date.now() > entry.expiry) {
      this.store.delete(key);
      this.misses++;
      return null;
    }
    this.hits++;
    return entry.value;
  }

  set(key, value, ttlMs = 60000) {
    this.store.set(key, { value, expiry: Date.now() + ttlMs, createdAt: new Date().toISOString() });
  }

  delete(key) { this.store.delete(key); }

  flush() { this.store.clear(); }

  stats() {
    return {
      entries: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0
        ? ((this.hits / (this.hits + this.misses)) * 100).toFixed(1) + '%'
        : '0%',
      keys: [...this.store.keys()],
    };
  }
}

const cache = new MemoryCache();

// Cache middleware factory
function cacheMiddleware(ttlMs = 30000) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const key = req.originalUrl;
    const cached = cache.get(key);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }
    res.setHeader('X-Cache', 'MISS');
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode < 400) cache.set(key, body, ttlMs);
      originalJson(body);
    };
    next();
  };
}

// ════════════════════════════════════════════════════════════════════
// 3. BACKGROUND JOB QUEUE (in-memory, no Redis required)
// ════════════════════════════════════════════════════════════════════

const jobQueue = [];
const completedJobs = [];
let isProcessing = false;

function serverLog(type, message) {
  const entry = { type, message, timestamp: new Date().toISOString() };
  requestLogs.push(entry);
  if (requestLogs.length > 200) requestLogs.shift();
  console.log(`[${type.toUpperCase()}] ${message}`);
}

const requestLogs = [];

async function processNextJob() {
  if (isProcessing || jobQueue.length === 0) return;
  isProcessing = true;
  const job = jobQueue.shift();
  job.status = 'running';
  job.startedAt = new Date().toISOString();
  serverLog('job', `Starting job #${job.id}: ${job.type}`);

  try {
    await simulateJob(job);
    job.status = 'completed';
    job.completedAt = new Date().toISOString();
    job.result = getJobResult(job);
    serverLog('job', `Completed job #${job.id}: ${job.type}`);
  } catch (err) {
    job.status = 'failed';
    job.error = err.message;
    job.completedAt = new Date().toISOString();
    serverLog('job', `Failed job #${job.id}: ${err.message}`);
  }

  completedJobs.unshift(job);
  if (completedJobs.length > 50) completedJobs.pop();
  isProcessing = false;
  processNextJob(); // process next if available
}

function simulateJob(job) {
  return new Promise((resolve, reject) => {
    const delay = job.type === 'report' ? 3000 : job.type === 'email' ? 1500 : 1000;
    setTimeout(() => {
      if (Math.random() < 0.05) { // 5% chance of simulated failure
        reject(new Error('Simulated transient failure'));
      } else {
        resolve();
      }
    }, delay);
  });
}

function getJobResult(job) {
  switch (job.type) {
    case 'report': return `Report generated for period ${job.payload.period || 'last 30 days'}.`;
    case 'email': return `Email sent to ${job.payload.recipient || 'unknown'}.`;
    case 'cleanup': return `Cleaned ${Math.floor(Math.random() * 100) + 10} expired records.`;
    default: return 'Job completed successfully.';
  }
}

// Poll queue every 500ms (simple scheduler)
setInterval(processNextJob, 500);

// Periodic background cleanup job (runs every 2 minutes)
setInterval(() => {
  const cleanupJob = {
    id: `auto-${Date.now()}`,
    type: 'cleanup',
    payload: {},
    status: 'queued',
    queuedAt: new Date().toISOString(),
    auto: true,
  };
  jobQueue.push(cleanupJob);
  serverLog('scheduler', 'Auto cleanup job queued.');
}, 2 * 60 * 1000);

// ════════════════════════════════════════════════════════════════════
// 4. API ROUTES
// ════════════════════════════════════════════════════════════════════

// — Status endpoint
app.get('/api/status', cacheMiddleware(10000), (req, res) => {
  res.json({
    status: 'OK',
    task: 'Task 8 – Advanced Server-Side Functionality',
    uptime: `${Math.floor(process.uptime())}s`,
    queueLength: jobQueue.length,
    completedJobs: completedJobs.length,
    cache: cache.stats(),
  });
});

// — Cache management
app.get('/api/cache/stats', (req, res) => {
  res.json(cache.stats());
});

app.delete('/api/cache', (req, res) => {
  cache.flush();
  serverLog('cache', 'Cache flushed by client request.');
  res.json({ message: 'Cache cleared successfully.' });
});

// — Jobs API
app.get('/api/jobs', (req, res) => {
  res.json({
    queued: jobQueue,
    completed: completedJobs.slice(0, 20),
  });
});

app.post('/api/jobs', (req, res) => {
  const { type, payload } = req.body;
  const allowedTypes = ['report', 'email', 'cleanup'];
  if (!type || !allowedTypes.includes(type)) {
    return res.status(400).json({ error: `Job type must be one of: ${allowedTypes.join(', ')}` });
  }
  const job = {
    id: uuidv4().slice(0, 8),
    type,
    payload: payload || {},
    status: 'queued',
    queuedAt: new Date().toISOString(),
    auto: false,
  };
  jobQueue.push(job);
  serverLog('job', `Job #${job.id} (${type}) added to queue.`);
  res.status(202).json({ message: 'Job accepted and queued.', job });
});

// — Logs API (for live log viewer)
app.get('/api/logs', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '50', 10), 200);
  res.json(requestLogs.slice(-limit).reverse());
});

// — Cached computation demo
app.get('/api/compute', cacheMiddleware(20000), (req, res) => {
  const n = Math.min(parseInt(req.query.n || '30', 10), 40);
  const startMs = Date.now();
  const result = fibonacci(n);
  const elapsed = Date.now() - startMs;
  serverLog('compute', `Fibonacci(${n}) = ${result} in ${elapsed}ms`);
  res.json({
    n,
    result,
    computedInMs: elapsed,
    note: 'This result is cached for 20 seconds. Watch X-Cache header.',
  });
});

function fibonacci(n) {
  if (n <= 1) return n;
  // Intentionally iterative to be deterministic
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) { [a, b] = [b, a + b]; }
  return b;
}

// ════════════════════════════════════════════════════════════════════
// 5. GLOBAL ERROR HANDLER
// ════════════════════════════════════════════════════════════════════

app.use((err, req, res, next) => {
  serverLog('error', `Unhandled error on ${req.method} ${req.originalUrl}: ${err.message}`);
  res.status(500).json({ error: 'Internal server error.', requestId: req.requestId });
});

app.listen(port, () => {
  console.log(`Task 8 server running at http://localhost:${port}`);
  serverLog('startup', `Task 8 server started on port ${port}`);
});
