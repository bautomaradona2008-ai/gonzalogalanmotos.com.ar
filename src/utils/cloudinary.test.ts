import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOptimizedCloudinaryUrl,
  getCloudinaryConfig,
  uploadToCloudinary,
} from './cloudinary';

test('getCloudinaryConfig returns null when env vars are missing or invalid', () => {
  assert.equal(getCloudinaryConfig({}), null);
  assert.equal(
    getCloudinaryConfig({ VITE_CLOUDINARY_CLOUD_NAME: 'demo', VITE_CLOUDINARY_UPLOAD_PRESET: '' }),
    null,
  );
  assert.equal(
    getCloudinaryConfig({
      VITE_CLOUDINARY_CLOUD_NAME: 'bad name/123',
      VITE_CLOUDINARY_UPLOAD_PRESET: 'preset1',
    }),
    null,
  );
  assert.deepEqual(
    getCloudinaryConfig({
      VITE_CLOUDINARY_CLOUD_NAME: ' dxy123 ',
      VITE_CLOUDINARY_UPLOAD_PRESET: ' motos_unsigned ',
    }),
    { cloudName: 'dxy123', uploadPreset: 'motos_unsigned' },
  );
});

test('buildOptimizedCloudinaryUrl injects f_auto,q_auto,w_1280,c_limit transformation once', () => {
  const raw = 'https://res.cloudinary.com/demo/image/upload/v1700000000/gonzalogalanmotos/moto1.jpg';
  const optimized = buildOptimizedCloudinaryUrl(raw);
  assert.equal(
    optimized,
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1280,c_limit/v1700000000/gonzalogalanmotos/moto1.jpg',
  );
  // Idempotent if called again
  assert.equal(buildOptimizedCloudinaryUrl(optimized), optimized);
  // Non-Cloudinary URLs remain untouched
  assert.equal(buildOptimizedCloudinaryUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
});

test('uploadToCloudinary posts FormData to Cloudinary endpoint and returns optimized URL', async () => {
  let calledUrl = '';
  let receivedPreset = '';
  let receivedFolder = '';

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calledUrl = String(input);
    const body = init?.body as FormData;
    receivedPreset = String(body.get('upload_preset'));
    receivedFolder = String(body.get('folder'));
    return new Response(
      JSON.stringify({
        secure_url: 'https://res.cloudinary.com/ggmcloud/image/upload/v1/gonzalogalanmotos/xr250.jpg',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const url = await uploadToCloudinary(
    new Blob(['fake-image'], { type: 'image/jpeg' }),
    { cloudName: 'ggmcloud', uploadPreset: 'motos_public' },
    mockFetch,
  );

  assert.equal(calledUrl, 'https://api.cloudinary.com/v1_1/ggmcloud/image/upload');
  assert.equal(receivedPreset, 'motos_public');
  assert.equal(receivedFolder, 'gonzalogalanmotos');
  assert.equal(
    url,
    'https://res.cloudinary.com/ggmcloud/image/upload/f_auto,q_auto,w_1280,c_limit/v1/gonzalogalanmotos/xr250.jpg',
  );
});
