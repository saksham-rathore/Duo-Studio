// Normal build (Vercel): server + API routes.
// Electron build (EXPORT=1): plain static files, API is called on your Vercel URL.
const exporting = process.env.EXPORT === '1';
const devDistDir = process.env.NODE_ENV === 'development'
  ? process.env.DUO_DEV_DIST_DIR || '.next-dev'
  : undefined;

export default {
  reactStrictMode: true,
  ...(devDistDir ? { distDir: devDistDir } : {}),
  ...(exporting ? { output: 'export', trailingSlash: true, images: { unoptimized: true } } : {}),
};
