// ─────────────────────────────────────────────────────────────────────────────
// /api/traffic-geocode.js
// Proxy for TomTom Geocoding API
//
// Key resolution: TOMTOM_KEY env var → x-api-key header
//
// Query params: q (location string)
// Response: { lat, lon, label }
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.TOMTOM_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No TomTom key. Set TOMTOM_KEY env var.' });
  }

  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Missing query (q)' });

  const url = 'https://api.tomtom.com/search/2/geocode/'
    + encodeURIComponent(q)
    + '.json?key=' + encodeURIComponent(key)
    + '&limit=1';

  try {
    const upstream = await fetch(url);
    if (!upstream.ok) {
      if (upstream.status === 403) return res.status(403).json({ error: 'Location lookup failed — check TomTom API key' });
      if (upstream.status === 429) return res.status(429).json({ error: 'TomTom rate-limited — try again shortly' });
      return res.status(upstream.status).json({ error: 'TomTom geocode error ' + upstream.status });
    }
    const data = await upstream.json();
    if (!data.results || !data.results.length) {
      return res.status(404).json({ error: 'Location not found: ' + q });
    }
    const pos = data.results[0].position;
    res.setHeader('Cache-Control', 'public, max-age=86400'); // geocode results stable for 24h
    return res.status(200).json({
      lat: pos.lat,
      lon: pos.lon,
      label: data.results[0].address.freeformAddress || q
    });
  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
