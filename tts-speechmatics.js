// ─────────────────────────────────────────────────────────────────────────────
// /api/tts-speechmatics.js
// Proxy for Speechmatics TTS — https://preview.tts.speechmatics.com/generate/
//
// Key resolution (in order):
//   1. process.env.SPEECHMATICS_KEY  — set in Vercel dashboard (recommended)
//   2. x-api-key request header      — fallback: key entered in Eyethu UI
//
// Request:  POST  { text: string, voice: string }
// Response: audio/mpeg binary stream from Speechmatics
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.SPEECHMATICS_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No Speechmatics API key. Set SPEECHMATICS_KEY env var or enter key in app.' });
  }

  const { text, voice } = req.body || {};
  if (!text || !voice) {
    return res.status(400).json({ error: 'Missing text or voice' });
  }

  try {
    const upstream = await fetch(
      'https://preview.tts.speechmatics.com/generate/' + encodeURIComponent(voice),
      {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + key,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text })
      }
    );

    if (!upstream.ok) {
      const body = await upstream.text();
      let parsed;
      try { parsed = JSON.parse(body); } catch (_) {}
      const msg = (parsed && (parsed.detail || parsed.message || parsed.error)) || body;
      return res.status(upstream.status).json({ error: 'Speechmatics: ' + msg });
    }

    // Stream audio bytes back to the client
    const audioBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(Buffer.from(audioBuffer));

  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
