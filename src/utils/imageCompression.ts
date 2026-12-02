import { BLUEPRINT_LIMITS } from './motorcycles';

const MAX_DIMENSION = 900;
const TARGET_MAX_CHARS = 78000; // ~55KB per photo to minimize Firestore read units
const HARD_MAX_CHARS = BLUEPRINT_LIMITS.photoCharsMax - 8000;
const QUALITY_STEPS = [0.78, 0.68, 0.58, 0.48, 0.38];

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No pudimos leer esa imagen. Probá con formato JPG, PNG o WebP.'));
    };
    img.src = objectUrl;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`El archivo "${file.name}" no es una imagen válida.`);
  }

  const img = await loadImageElement(file);

  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / targetWidth, MAX_DIMENSION / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no soporta procesamiento de imágenes.');
  }

  let bestCandidate = '';
  let scale = 1;
  for (let attempt = 0; attempt < 3; attempt++) {
    canvas.width = Math.max(1, Math.round(targetWidth * scale));
    canvas.height = Math.max(1, Math.round(targetHeight * scale));
    ctx.fillStyle = '#F2F2EE';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITY_STEPS) {
      const dataUrl = encodeCanvas(canvas, quality);
      if (!bestCandidate || dataUrl.length < bestCandidate.length) {
        bestCandidate = dataUrl;
      }
      if (dataUrl.length <= TARGET_MAX_CHARS) {
        return dataUrl;
      }
    }
    scale *= 0.78;
  }

  if (bestCandidate && bestCandidate.length <= HARD_MAX_CHARS) {
    return bestCandidate;
  }

  throw new Error('La imagen es demasiado pesada. Probá con una foto más liviana.');
}
