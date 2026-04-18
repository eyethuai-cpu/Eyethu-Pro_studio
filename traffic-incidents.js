// ─────────────────────────────────────────────────────────────────────────────
// /api/traffic-incidents.js
// Proxy for TomTom Traffic Incident Details API v5
//
// Key resolution: TOMTOM_KEY env var → x-api-key header
//
// Query params: lat, lon, radius (metres)
// Response: TomTom incidents array
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.TOMTOM_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No TomTom key. Set TOMTOM_KEY env var.' });
  }

  const { lat, lon, radius = 5000 } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'Missing lat/lon' });

  const deg = parseFloat(radius) / 111000;
  const minLat = (parseFloat(lat) - deg).toFixed(6);
  const maxLat = (parseFloat(lat) + deg).toFixed(6);
  const minLon = (parseFloat(lon) - deg).toFixed(6);
  const maxLon = (parseFloat(lon) + deg).toFixed(6);
  const bbox = minLon + ',' + minLat + ',' + maxLon + ',' + maxLat;

  const fields = encodeURIComponent(
    '{incidents{type,properties{iconCategory,magnitudeOfDelay,events{description},from,to,length,delay,roadNumbers}}}'
  );

  const url = 'https://api.tomtom.com/traffic/services/5/incidentDetails'
    + '?key=' + encodeURIComponent(key)
    + '&bbox=' + encodeURIComponent(bbox)
    + '&fields=' + fields
    + '&language=en-GB&categoryFilter=0,1,2,3,4,5,6,7,8,9,10,11,14&timeValidityFilter=present';

  try {
    const upstream = await fetch(url);
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'TomTom incidents error ' + upstream.status });
    }
    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, max-age=60'); // traffic data: 1 min cache
    return res.status(200).json(data.incidents || []);
  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
