# Duo Studio

A two-person WebRTC studio with a Next.js web app and an Electron Windows wrapper. The signaling API introduces peers; media, chat, and files use WebRTC. No accounts or billing are built into the product.

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000/`. The local API uses in-memory room storage when Redis is not configured. Use two browser windows, create a room, share its code, approve the guest, and connect. Run `npm test` and `npm run build` before deployment.

## Deploy the web app

Deploy this repository to Vercel. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from a free Upstash database so rooms work across serverless instances. See `.env.example`. `METERED_APP_NAME` and `METERED_API_KEY` are optional TURN credentials; a relay can help restrictive networks. Third-party free-tier limits may apply.

The API contract from the backend zip is unchanged. The client helper now keeps signaling polling available after connection and adds ICE restart. This only uses the existing offer, answer, and ICE messages.

## Build the Windows app

```powershell
$env:NEXT_PUBLIC_API_BASE='https://YOUR-APP.vercel.app'
npm run build:static
npm run dist
```

`build:static` temporarily moves `app/api` out of the static export, then restores it in a `finally` block. Fixed routes are `/`, `/studio/`, `/dashboard/`, `/dashboard/usage/`, `/dashboard/recordings/`, and `/dashboard/settings/`. Room codes use `/studio/#code`. Electron opens the dashboard. Update `package.json` build metadata before publishing an installer or auto-updates.

Upload the generated `.exe` from `dist/` to a public file host. Set `NEXT_PUBLIC_DOWNLOAD_URL` to that direct `.exe` URL before deploying the site. The Download buttons then use `/api/download/windows`, which redirects to the installer file. A GitHub release listing is not an installer URL; without a published installer, the buttons stay disabled.

## Architecture

- `app/api`, `lib/rooms.js`, `lib/store.js`: signaling and free Redis or local-memory room storage.
- `lib/client/duoClient.js`: API calls and WebRTC connection.
- `components/studio`, `lib/protocol.js`: lobby, call controls, data-channel messages, files, screen share, recording.
- `electron`: isolated preload bridge, ffmpeg tasks, Downloads file writing, local history and recording index. Recording IPC resolves tracked IDs in the main process.
- `lib/historyStore.js`: Electron history bridge or browser IndexedDB fallback. Browser recordings download as WebM; Windows exports MP4.

The dark call stage and light landing/dashboard share design tokens in `app/globals.css`: white background `#fff`, gray surface `#f3f3f3`, ink `#111`, line `#e7e7e7`, yellow accent `#f5c542`, 28px cards, 18px inner tiles, and pill controls. Geist and Geist Mono are bundled by `next/font/google`.

## Limits and privacy

One host and one guest per room. Browser file reception is capped at 500 MB, desktop at 2 GB. Recordings save locally after you explicitly start recording. The signaling service exchanges room state and WebRTC connection data. WebRTC may use an optional TURN relay when direct connection fails; encrypted media can pass through that relay. An unsigned Windows installer may show a SmartScreen warning. The ffmpeg-static package includes a GPL build; include the required license notice when distributing.

In the Windows app, videos larger than 50 MB can be compressed before sending. If a recording was interrupted, the studio lobby offers recovery or discard on the next launch.
