// Skrip uji beban CAP-1 (QS4): 20 pengguna bersamaan selama 120 detik (default).
// Menjalankan request GET bergantian ke /api/tickets, /api/units, dan /api/reports/sla
// menggunakan token Keycloak asli, lalu menghitung total request, RPS, error rate, p50, p95, p99.

const BASE_URL = process.env.APP_URL || 'http://capstone.localhost:8088';
const TOKEN = process.env.ACCESS_TOKEN;
const VUS = Number(process.env.VUS || 20);
const DURATION_MS = Number(process.env.DURATION_SEC || 120) * 1000;

if (!TOKEN) {
  console.error('ACCESS_TOKEN wajib diisi');
  process.exit(1);
}

const PATHS = ['/api/tickets', '/api/units', '/api/reports/sla'];
const latencies = [];
let okCount = 0;
let errCount = 0;
const statusCounts = new Map();

const headers = { Authorization: `Bearer ${TOKEN}` };
const endAt = Date.now() + DURATION_MS;

async function worker(id) {
  let i = id;
  while (Date.now() < endAt) {
    const path = PATHS[i % PATHS.length];
    i++;
    const t0 = performance.now();
    try {
      const res = await fetch(`${BASE_URL}${path}`, { headers });
      await res.arrayBuffer();
      const ms = performance.now() - t0;
      latencies.push(ms);
      statusCounts.set(res.status, (statusCounts.get(res.status) || 0) + 1);
      if (res.status >= 200 && res.status < 400) okCount++;
      else errCount++;
    } catch {
      const ms = performance.now() - t0;
      latencies.push(ms);
      statusCounts.set('ERR', (statusCounts.get('ERR') || 0) + 1);
      errCount++;
    }
  }
}

const tStart = Date.now();
await Promise.all(Array.from({ length: VUS }, (_, i) => worker(i)));
const elapsedSec = (Date.now() - tStart) / 1000;

latencies.sort((a, b) => a - b);
const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))] || 0;
const total = okCount + errCount;
const errPct = total ? (errCount / total) * 100 : 0;

console.log(JSON.stringify({
  vus: VUS,
  durationSec: Number(elapsedSec.toFixed(2)),
  totalRequests: total,
  rps: Number((total / elapsedSec).toFixed(2)),
  okCount,
  errCount,
  errorRatePercent: Number(errPct.toFixed(3)),
  p50Ms: Number(pct(50).toFixed(2)),
  p95Ms: Number(pct(95).toFixed(2)),
  p99Ms: Number(pct(99).toFixed(2)),
  maxMs: Number((latencies[latencies.length - 1] || 0).toFixed(2)),
  statuses: Object.fromEntries(statusCounts),
}, null, 2));
