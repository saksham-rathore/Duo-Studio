// Normal build (Vercel): server + API routes.
// Electron build (EXPORT=1): plain static files, API is called on your Vercel URL.
const exporting = process.env.EXPORT === '1';

export default {
  reactStrictMode: true,
  ...(exporting ? { output: 'export', trailingSlash: true, images: { unoptimized: true } } : {}),
};
