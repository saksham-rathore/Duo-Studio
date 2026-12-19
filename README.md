# Duo Studio backend (free to host)

Backend for a 2-person P2P app: video call, chat, file sharing, screen sharing, recording.
Video, audio, chat and files go **directly between the two users** (WebRTC). The backend only does:

1. **Signaling** (the "receptionist"): rooms, host approval, and passing WebRTC offer/answer/ICE messages.
2. **ICE config**: STUN servers, plus optional TURN credentials, kept server-side.
3. **Electron main process**: ffmpeg (recording, MP4 export, thumbnails, compression), saving received files, screen picker, auto-update.

```
app/api/...            Next.js API routes (deploy free on Vercel)
lib/store.js           Upstash Redis (free) or in-memory fallback for local dev
lib/http.js            CORS, JSON, errors, rate limiting
lib/rooms.js           room lifecycle + signaling mailboxes
lib/client/duoClient.js  frontend helper (API calls + WebRTC connection class)
electron/              main process: ffmpeg, files, IPC, updater, static server
scripts/build-static.mjs  builds the UI for Electron
```

## 1. Add to your project

Copy these into your Next.js project root (merge `package.json` dependencies and `build` section; keep your own `app/layout`, `app/page`):

`app/api`, `lib`, `electron`, `scripts`, `jsconfig.json` (or keep your own `@/*` alias), `next.config.mjs`, `.env.example`.

Using TypeScript or a `src/` folder? Put `lib` and `app/api` inside `src/` and the `@/` alias still works.

```
npm install
```

## 2. Free services you need

| What | Where | Needed? |
|---|---|---|
| Hosting for the API | **Vercel** (Hobby plan, connect your GitHub repo) | Yes |
| Room storage | **Upstash Redis** free database, copy the REST URL and token | Yes (production) |
| TURN relay for strict networks | **Metered** free tier, copy app name and API key | Optional |
| Windows installer hosting and updates | **GitHub Releases** | Yes for the .exe |

Free-tier limits change, so check each provider's current limits. Vercel Hobby is for non-commercial use.

## 3. Deploy the API on Vercel

1. Push the project to GitHub.
2. Vercel: **Add New Project**, import the repo.
3. Environment variables (from `.env.example`):
   - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
   - `METERED_APP_NAME`, `METERED_API_KEY` (optional)
   - `ELECTRON_SKIP_BINARY_DOWNLOAD=1` (stops Vercel downloading the 100 MB Electron binary)
4. Deploy, then open `https://YOUR-APP.vercel.app/api/health`. It should say `"storage":"redis"`. If it says `memory (dev only)`, your Upstash variables are missing.

## 4. Run locally

```
cp .env.example .env.local     # leave Upstash empty to use memory mode
npm run dev                    # web app + API on http://localhost:3000
npm run electron:dev           # same, inside the Electron window
```

## 5. Build the Windows app

```
NEXT_PUBLIC_API_BASE=https://YOUR-APP.vercel.app npm run dist
```

On Windows PowerShell:

```
$env:NEXT_PUBLIC_API_BASE="https://YOUR-APP.vercel.app"; npm run dist
```

This exports the UI as static files, then builds `dist/Duo Studio Setup.exe`. For auto-update, set `owner` and `repo` in the `build.publish` section of `package.json` and publish the installer as a GitHub Release.

## API reference

All requests are JSON. Secret tokens go in the `X-Room-Token` header.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /api/rooms` | host | Create a room. Returns `code`, `hostToken` |
| `POST /api/rooms/:code/join` | guest | Ask to join. Body `{name}`. Returns `guestToken` |
| `GET /api/rooms/:code/state?role=` | both | `waiting`, `pending`, `active`, `rejected` (host also gets `guestName`) |
| `POST /api/rooms/:code/decision` | host | Body `{accept: true or false}` |
| `POST /api/rooms/:code/signal` | both | Body `{role, type: offer/answer/ice/bye, payload}` |
| `GET /api/rooms/:code/signal?role=&since=` | both | Returns `{messages, cursor}`, pass `cursor` back as `since` |
| `POST /api/rooms/:code/leave` | both | Host leaving deletes the room, guest leaving reopens it |
| `GET /api/ice` | both | STUN and optional TURN servers |
| `GET /api/health` | anyone | Storage mode check |

## Using it from your UI

```js
import { api, waitForGuest, waitForDecision, DuoConnection } from '@/lib/client/duoClient';

// HOST
const { code, hostToken } = await api.createRoom();      // show `code` to your friend
const guestName = await waitForGuest(code, hostToken);   // ask "Let Sam in?"
await api.decide(code, hostToken, true);
const conn = new DuoConnection({ role: 'host', code, token: hostToken, stream: localStream,
  onRemoteStream: s => (remoteVideo.srcObject = s),
  onChannel: ch => (ch.onmessage = e => console.log(e.data)) });
await conn.start();

// GUEST
const { guestToken } = await api.join(code, 'Sam');
if ((await waitForDecision(code, guestToken)) === 'active') {
  const conn = new DuoConnection({ role: 'guest', code, token: guestToken, stream: localStream, onRemoteStream: ... });
  await conn.start();
}
```

Electron features are available on `window.duo` when `window.duo?.isElectron` is true:
`duo.rec.start / chunk / stop / exportMp4`, `duo.files.openWrite / write / close`, `duo.media.thumbnail / compress`, `duo.screens.list / select`.

## Good to know

- **Polling, not WebSockets:** Vercel's free serverless functions cannot hold sockets open, so the client polls every second until connected, then stops. This keeps Redis usage low.
- **Memory mode** only works on a single local server. On Vercel always use Upstash.
- **ffmpeg never runs on Vercel.** It runs on each user's PC inside Electron.
- **Security:** random room codes, secret tokens, host approval, one guest per room, rate limits, size limits. Rooms expire after 2 hours (`ROOM_TTL_SECONDS`).
- **Windows SmartScreen** will warn about an unsigned installer: More info, then Run anyway.
- ffmpeg-static ships a GPL build. If you distribute the app, include its license notice.
