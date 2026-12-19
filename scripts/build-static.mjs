// Builds the UI as static files for Electron. Static export cannot contain API
// routes, so app/api is moved aside during the build and put back afterwards.
import { renameSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (!process.env.NEXT_PUBLIC_API_BASE) {
  console.error(
    "Set NEXT_PUBLIC_API_BASE to your deployed API URL first, e.g.",
  );
  console.error(
    "  NEXT_PUBLIC_API_BASE=https://your-app.vercel.app npm run dist",
  );
  process.exit(1);
}

const api = "app/api";
const hold = ".api-held";
if (existsSync(api)) renameSync(api, hold);

let status = 1;
try {
  status =
    spawnSync("npx", ["next", "build"], {
      stdio: "inherit",
      shell: true,
      env: { ...process.env, EXPORT: "1" },
    }).status ?? 1;
} finally {
  if (existsSync(hold)) renameSync(hold, api);
}
process.exit(status);
