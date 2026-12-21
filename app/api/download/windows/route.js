export function GET() {
  const installerUrl = process.env.NEXT_PUBLIC_DOWNLOAD_URL;
  if (!installerUrl) {
    return Response.json(
      { error: 'The Windows installer is not published yet.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const destination = new URL(installerUrl);
    if (!['https:', 'http:'].includes(destination.protocol) || !/\.(exe|msi)$/i.test(destination.pathname)) {
      throw new Error('The download URL must point to a Windows installer');
    }
    return new Response(null, {
      status: 307,
      headers: {
        Location: destination.href,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json(
      { error: 'The Windows installer URL is invalid.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
