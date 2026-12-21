# Repository Guidelines

## Project Structure & Module Organization

The Next.js application lives in `app/`; API route handlers are under `app/api/`. Shared React UI is in `components/`, and WebRTC, signaling, protocol, storage, and history helpers are in `lib/` (with the browser client in `lib/client/`). Electron main-process code and its preload bridge are in `electron/`. Static assets belong in `public/`, build helpers in `scripts/`, and automated tests in `tests/`.

## Build, Test, and Development Commands

- `npm install` installs dependencies.
- `npm run dev` starts the Next.js app at `http://localhost:3000`.
- `npm test` runs `tests/*.test.mjs` with Node’s built-in test runner.
- `npm run build` creates a production Next.js build; `npm start` serves it locally.
- `npm run electron:dev` runs the web app with the Electron desktop shell.
- `npm run build:static` prepares the static export; `npm run dist` packages the Windows installer. Set `NEXT_PUBLIC_API_BASE` before the desktop build.

## Coding Style & Naming Conventions

Use the existing JavaScript style: two-space indentation, semicolons, single-quoted strings, and `camelCase` for variables and functions. React components use `PascalCase`; Next.js route folders and files follow the framework’s lowercase route conventions. Keep API behavior and WebRTC message shapes consistent with the existing helpers in `lib/`. No dedicated formatter or linter is configured, so match nearby code and keep changes focused.

## Testing Guidelines

Add regression tests in `tests/` using the `*.test.mjs` naming pattern and Node’s `node:test`/`node:assert` APIs. Run `npm test` for the suite. For changes to the web or desktop build, also run `npm run build` or the relevant static packaging command; exercise two browser peers for changes to room or call flows.

## Commit & Pull Request Guidelines

Recent commits use short imperative subjects with a type prefix, such as `feat: ...` and `fix: ...`. Follow that pattern and describe one focused change per commit. Pull requests should explain user-visible behavior and implementation impact, link related issues when available, list validation commands run, and include screenshots for UI changes.

## Security & Configuration

Copy `.env.example` to `.env.local` for local configuration. Keep credentials out of source control; configure Upstash and optional TURN values through environment variables. Review Electron IPC changes with the preload bridge’s context isolation and existing validation in mind.


All UI motion uses the transitions.dev token scale; never hard-code durations or easing.