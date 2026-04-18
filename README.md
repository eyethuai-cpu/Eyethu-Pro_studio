# Eyethu Pro Radio Studio — Vercel Deployment

Single-file browser radio automation app hosted on Vercel with
serverless API proxies that keep all API keys off the client.

---

## Project structure

```
eyethu-vercel/
├── vercel.json              ← routing config
├── public/
│   └── index.html           ← full Eyethu app (single file)
└── api/
    ├── tts-speechmatics.js  ← Speechmatics TTS proxy
    ├── tts-google.js        ← Google Cloud TTS proxy
    ├── news.js              ← APITube / Currents news proxy
    ├── weather.js           ← OpenWeatherMap proxy
    ├── traffic-geocode.js   ← TomTom geocode proxy
    ├── traffic-incidents.js ← TomTom incidents proxy
    └── traffic-flow.js      ← TomTom flow proxy
```

---

## Deploy in 3 steps

### 1. Push to GitHub

Create a new GitHub repo and push this folder:

```bash
cd eyethu-vercel
git init
git add .
git commit -m "Eyethu Pro Radio Studio"
git remote add origin https://github.com/YOUR_USERNAME/eyethu-pro.git
git push -u origin main
```

### 2. Import on Vercel

1. Go to https://vercel.com/new
2. Click **Import Git Repository** → select your repo
3. Framework preset: **Other**
4. Root directory: leave as `/` (default)
5. Click **Deploy**

### 3. Add environment variables

In your Vercel project → **Settings → Environment Variables**, add:

| Variable name        | Where to get it                                      | Required for          |
|----------------------|------------------------------------------------------|-----------------------|
| `SPEECHMATICS_KEY`   | https://portal.speechmatics.com                      | TTS (primary)         |
| `GOOGLE_TTS_KEY`     | https://console.cloud.google.com                     | TTS (fallback)        |
| `APITUBE_KEY`        | https://apitube.io/sign-up                           | News breaks           |
| `CURRENTS_KEY`       | https://currentsapi.services                         | News (alt provider)   |
| `OWM_KEY`            | https://openweathermap.org/api                       | Weather breaks        |
| `TOMTOM_KEY`         | https://developer.tomtom.com/user/register           | Traffic breaks        |

**After adding variables → Deployments → Redeploy** (so functions pick them up).

---

## How the proxy works

```
Browser (Eyethu app)
  └─ POST /api/tts-speechmatics  ──►  Vercel function
                                          └─ reads SPEECHMATICS_KEY from env
                                          └─ forwards to preview.tts.speechmatics.com
                                          └─ streams audio back to browser
```

- Keys are **never in the HTML** or browser network log
- If a key isn't set as an env var, the app falls back to the key
  typed in the Eyethu settings panel (still works, just less secure)
- When running as `file://` (local Android WebView), all API calls
  go direct as before — proxy detection uses `location.protocol`

---

## Custom domain (optional)

Vercel → Settings → Domains → Add `radio.yourdomain.com`
Point your DNS CNAME to `cname.vercel-dns.com`.

---

## Free tier limits

All APIs used have generous free tiers:

| Service         | Free quota              |
|-----------------|-------------------------|
| Vercel          | 100 GB bandwidth/month  |
| Speechmatics    | 1000 chars/month        |
| APITube         | 200 requests/day        |
| OpenWeatherMap  | 1,000 calls/day         |
| TomTom          | 2,500 requests/day      |
| Google TTS      | 1M chars/month          |
