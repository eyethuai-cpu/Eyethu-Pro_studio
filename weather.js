// ─────────────────────────────────────────────────────────────────────────────
// /api/weather.js
// Proxy for OpenWeatherMap current weather
//
// Key resolution: OWM_KEY env var → x-api-key header
//
// Query params: q (city name), units (metric/imperial)
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.OWM_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No OWM key. Set OWM_KEY env var.' });
  }

  const { q, units = 'metric' } = req.query;
  if (!q) return res.status(400).json({ error: 'Missing city query (q)' });

  const url = 'https://api.openweathermap.org/data/2.5/weather'
    + '?q=' + encodeURIComponent(q)
    + '&appid=' + encodeURIComponent(key)
    + '&units=' + encodeURIComponent(units);

  try {
    const upstream = await fetch(url);
    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, max-age=600'); // 10 min cache
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
