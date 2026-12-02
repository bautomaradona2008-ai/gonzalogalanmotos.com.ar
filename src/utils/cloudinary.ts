export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

const CLOUD_NAME_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function getCloudinaryConfig(
  env: Record<string, string | undefined> = (import.meta.env ?? {}) as Record<
    string,
    string | undefined
  >,
): CloudinaryConfig | null {
  const cloudName = (env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim();
  const uploadPreset = (env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim();

  if (!cloudName || !uploadPreset) {
    return null;
  }
  if (!CLOUD_NAME_REGEX.test(cloudName)) {
    return null;
  }
  return { cloudName, uploadPreset };
}

export function buildOptimizedCloudinaryUrl(secureUrl: string): string {
  const trimmed = secureUrl.trim();
  if (!trimmed.startsWith('https://res.cloudinary.com/')) {
    return trimmed;
  }
  const marker = '/image/upload/';
  const index = trimmed.indexOf(marker);
  if (index === -1) {
    return trimmed;
  }
  const before = trimmed.slice(0, index + marker.length);
  const after = trimmed.slice(index + marker.length);
  if (after.startsWith('f_auto,q_auto')) {
    return trimmed;
  }
  return `${before}f_auto,q_auto,w_1280,c_limit/${after}`;
}

export async function uploadToCloudinary(
  file: Blob,
  config: CloudinaryConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', config.uploadPreset);
  formData.append('folder', 'gonzalogalanmotos');

  const response = await fetchImpl(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      detail = errBody?.error?.message ?? '';
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(
      detail
        ? `No pudimos subir la foto a Cloudinary (${detail}).`
        : 'No pudimos subir la foto a Cloudinary. Revisá el nombre del preset en Vercel.',
    );
  }

  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url || !data.secure_url.startsWith('https://')) {
    throw new Error('Cloudinary no devolvió una dirección de imagen válida.');
  }

  return buildOptimizedCloudinaryUrl(data.secure_url);
}

export function isCloudinaryUrl(url: string): boolean {
  return url.trim().startsWith('https://res.cloudinary.com/');
}

export function isInlineDataImage(url: string): boolean {
  return url.trim().startsWith('data:image/');
}

export function countInlinePhotos(photos: readonly string[]): number {
  return photos.filter((photo) => isInlineDataImage(photo)).length;
}

export function getMotorcyclesNeedingMigration<T extends { photos: readonly string[] }>(
  items: readonly T[],
): T[] {
  return items.filter((item) => countInlinePhotos(item.photos) > 0);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1 || !dataUrl.startsWith('data:')) {
    throw new Error('La imagen guardada no tiene un formato válido para migrar.');
  }
  const header = dataUrl.slice(5, commaIndex);
  const payload = dataUrl.slice(commaIndex + 1);
  const mimeType = header.split(';')[0] || 'image/jpeg';
  const isBase64 = header.includes(';base64');

  if (!isBase64) {
    return new Blob([decodeURIComponent(payload)], { type: mimeType });
  }

  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export interface PhotoMigrationResult {
  photos: string[];
  migratedCount: number;
}

export async function migrateMotorcyclePhotosToCloudinary(
  photos: readonly string[],
  config: CloudinaryConfig,
  uploader: (file: Blob, cfg: CloudinaryConfig) => Promise<string> = uploadToCloudinary,
): Promise<PhotoMigrationResult> {
  const nextPhotos: string[] = [];
  let migratedCount = 0;

  for (const photo of photos) {
    if (isInlineDataImage(photo)) {
      const blob = dataUrlToBlob(photo);
      const uploadedUrl = await uploader(blob, config);
      nextPhotos.push(uploadedUrl);
      migratedCount += 1;
    } else {
      nextPhotos.push(photo);
    }
  }

  return { photos: nextPhotos, migratedCount };
}

