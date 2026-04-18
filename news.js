// ─────────────────────────────────────────────────────────────────────────────
// /api/news.js
// Proxy for news APIs — APITube (default) or Currents API
//
// Key resolution:
//   APITUBE_KEY   env var → x-api-key header  (for provider=apitube)
//   CURRENTS_KEY  env var → x-api-key header  (for provider=currents)
//
// Query params: provider, country, category, count
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { provider = 'apitube', country, category, count = 10 } = req.query;
  const clientKey = req.headers['x-api-key'] || '';

  let key;
  if (provider === 'currents') {
    key = process.env.CURRENTS_KEY || clientKey;
  } else {
    key = process.env.APITUBE_KEY || clientKey;
  }

  if (!key) {
    return res.status(401).json({ error: 'No news API key. Set APITUBE_KEY or CURRENTS_KEY env var.' });
  }

  let url;
  if (provider === 'currents') {
    url = 'https://api.currentsapi.services/v1/latest-news'
      + '?apiKey=' + encodeURIComponent(key)
      + '&language=en'
      + '&page_size=' + count;
    if (country)  url += '&country='  + encodeURIComponent(country);
    if (category) url += '&category=' + encodeURIComponent(category);
  } else {
    url = 'https://api.apitube.io/v1/news/everything'
      + '?api_key=' + encodeURIComponent(key)
      + '&language.code=en'
      + '&per_page=' + count
      + '&sort.by=published_at&sort.order=desc';
    if (country)  url += '&source.country.code=' + encodeURIComponent(country);
    if (category) url += '&category.name=' + encodeURIComponent(category);
  }

  try {
    const upstream = await fetch(url, {
      headers: { 'User-Agent': 'EyethuRadio/1.0 (eyethu.ai)' }
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'News API error ' + upstream.status });
    }
    res.setHeader('Cache-Control', 'public, max-age=300'); // 5 min cache
    return res.status(200).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
