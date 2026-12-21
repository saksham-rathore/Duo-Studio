import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/api/download/windows/route.js';

test('Windows download endpoint only redirects to a configured installer', () => {
  const previous = process.env.NEXT_PUBLIC_DOWNLOAD_URL;

  try {
    delete process.env.NEXT_PUBLIC_DOWNLOAD_URL;
    assert.equal(GET().status, 503);

    process.env.NEXT_PUBLIC_DOWNLOAD_URL = 'javascript:alert(1)';
    assert.equal(GET().status, 500);

    process.env.NEXT_PUBLIC_DOWNLOAD_URL = 'https://github.com/example/app/releases';
    assert.equal(GET().status, 500);

    process.env.NEXT_PUBLIC_DOWNLOAD_URL = 'https://downloads.example.com/Duo-Studio-Setup.exe';
    const response = GET();
    assert.equal(response.status, 307);
    assert.equal(response.headers.get('location'), process.env.NEXT_PUBLIC_DOWNLOAD_URL);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_DOWNLOAD_URL;
    else process.env.NEXT_PUBLIC_DOWNLOAD_URL = previous;
  }
});
