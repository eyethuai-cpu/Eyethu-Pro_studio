// ─────────────────────────────────────────────────────────────────────────────
// /api/traffic-flow.js
// Proxy for TomTom Flow Segment Data API v4
//
// Key resolution: TOMTOM_KEY env var → x-api-key header
//
// Query params: lat, lon
// Response: flowSegmentData object or null
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.TOMTOM_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No TomTom key. Set TOMTOM_KEY env var.' });
  }

  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Missing lat/lon' });

  const url = 'https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json'
    + '?key=' + encodeURIComponent(key)
    + '&point=' + lat + ',' + lon;

  try {
    const upstream = await fetch(url);
    if (!upstream.ok) return res.status(200).json(null); // non-fatal: flow data is optional
    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).json(data.flowSegmentData || null);
  } catch (err) {
    return res.status(200).json(null); // fail silently — flow is supplementary
  }
}
