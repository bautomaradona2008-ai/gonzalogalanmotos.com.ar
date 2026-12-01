import { BLUEPRINT_LIMITS } from './motorcycles';

const MAX_DIMENSION = 1120;
const QUALITY_STEPS = [0.82, 0.72, 0.62, 0.5, 0.4];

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

  let scale = 1;
  for (let attempt = 0; attempt < 3; attempt++) {
    canvas.width = Math.max(1, Math.round(targetWidth * scale));
    canvas.height = Math.max(1, Math.round(targetHeight * scale));
    ctx.fillStyle = '#F2F2EE';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= BLUEPRINT_LIMITS.photoCharsMax - 8000) {
        return dataUrl;
      }
    }
    scale *= 0.78;
  }

  throw new Error('La imagen es demasiado pesada. Probá con una foto más liviana.');
}
