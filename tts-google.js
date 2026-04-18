// ─────────────────────────────────────────────────────────────────────────────
// /api/tts-google.js
// Proxy for Google Cloud Text-to-Speech
//
// Key resolution: GOOGLE_TTS_KEY env var → x-api-key header
//
// Request:  POST  { text: string }
// Response: { audioContent: base64-mp3 }  (same shape as Google's response)
// ─────────────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.GOOGLE_TTS_KEY || req.headers['x-api-key'] || '';
  if (!key) {
    return res.status(401).json({ error: 'No Google TTS key. Set GOOGLE_TTS_KEY env var.' });
  }

  const { text } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Missing text' });

  try {
    const upstream = await fetch(
      'https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: 'en-ZA', name: 'en-ZA-Neural2-A' },
          audioConfig: { audioEncoding: 'MP3', speakingRate: 0.95, pitch: -1.0 }
        })
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: 'Google TTS error: ' + (data.error && data.error.message || upstream.status)
      });
    }

    return res.status(200).json(data);

  } catch (err) {
    return res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
}
