import type {
  Motorcycle,
  MotorcycleCategory,
  MotorcycleCondition,
  MotorcycleFilterState,
  MotorcycleFormValues,
  MotorcycleStatus,
} from '../types/motorcycle';

export const DEALERSHIP_NAME = 'GonzaloGalanMotos';
export const DEALERSHIP_ADDRESS = 'Av. Yrigoyen 318, Pergamino, Buenos Aires';
export const DEALERSHIP_SHORT_ADDRESS = 'Av. Yrigoyen 318 · Pergamino';
export const DEALERSHIP_YEARS = '+30 años';
export const WHATSAPP_NUMBER = '542477594467';
export const WHATSAPP_DISPLAY = '+54 2477 59-4467';
export const OWNER_EMAIL = 'bautomaradona2008@gmail.com';
export const MAPS_DIRECTIONS_URL =
  'https://www.google.com/maps/search/?api=1&query=Av.+Yrigoyen+318,+Pergamino,+Buenos+Aires,+Argentina';

// Validation bounds synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  brandMax: 60,
  modelMax: 80,
  yearMin: 1950,
  yearMax: 2030,
  kmMin: 0,
  kmMax: 999999,
  ccMin: 49,
  ccMax: 3000,
  transmissionMax: 40,
  fuelMax: 30,
  colorMax: 40,
  descriptionMax: 1200,
  photosMin: 1,
  photosMax: 4,
  photoCharsMax: 240000,
  idMax: 128,
} as const;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const CATEGORY_LABELS: Record<MotorcycleCategory, string> = {
  enduro: 'Enduro / Trail',
  naked: 'Street / Naked',
  touring: 'Adventure / Touring',
  deportiva: 'Deportiva',
  scooter: 'Scooter',
  cub: 'Cub / Urbana',
  custom: 'Custom / Clásica',
};

export const CATEGORY_OPTIONS: { value: MotorcycleCategory; label: string }[] = [
  { value: 'enduro', label: CATEGORY_LABELS.enduro },
  { value: 'naked', label: CATEGORY_LABELS.naked },
  { value: 'touring', label: CATEGORY_LABELS.touring },
  { value: 'deportiva', label: CATEGORY_LABELS.deportiva },
  { value: 'scooter', label: CATEGORY_LABELS.scooter },
  { value: 'cub', label: CATEGORY_LABELS.cub },
  { value: 'custom', label: CATEGORY_LABELS.custom },
];

export const CONDITION_LABELS: Record<MotorcycleCondition, string> = {
  '0km': '0 km',
  usada: 'Usada seleccionada',
};

export const STATUS_LABELS: Record<MotorcycleStatus, string> = {
  disponible: 'Disponible',
  reservada: 'Reservada',
  vendida: 'Vendida',
};

export function createEmptyFormValues(): MotorcycleFormValues {
  return {
    brand: '',
    model: '',
    year: String(new Date().getFullYear()),
    km: '0',
    engineCc: '',
    category: 'naked',
    condition: 'usada',
    transmission: 'Manual 6 velocidades',
    fuel: 'Nafta',
    color: '',
    description: '',
    photos: [],
    status: 'disponible',
    featured: false,
    published: true,
  };
}

export function formatKilometers(km: number, condition?: MotorcycleCondition): string {
  if (condition === '0km' && km === 0) {
    return '0 km';
  }
  const safeKm = Math.max(0, Math.round(km));
  const formatted = safeKm.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formatted} km`;
}

export function formatEngineCc(cc: number): string {
  const safeCc = Math.max(0, Math.round(cc));
  return `${safeCc} cc`;
}

export function buildWhatsAppPriceUrl(
  moto: Pick<Motorcycle, 'brand' | 'model' | 'year' | 'km' | 'condition'>,
): string {
  const kmText = formatKilometers(moto.km, moto.condition);
  const message = `Hola ${DEALERSHIP_NAME}! Quisiera consultar el precio de la ${moto.brand} ${moto.model} (${moto.year} · ${kmText}).`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppGeneralUrl(customMessage?: string): string {
  const text =
    customMessage ??
    `Hola ${DEALERSHIP_NAME}! Quiero hacer una consulta por motos disponibles en la agencia de Av. Yrigoyen 318, Pergamino.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function filterAndSortMotorcycles(
  motorcycles: Motorcycle[],
  filters: MotorcycleFilterState,
): Motorcycle[] {
  const normalizedQuery = filters.search.trim().toLowerCase();

  const filtered = motorcycles.filter((moto) => {
    if (filters.category !== 'todas' && moto.category !== filters.category) {
      return false;
    }
    if (filters.condition !== 'todas' && moto.condition !== filters.condition) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = [
        moto.brand,
        moto.model,
        String(moto.year),
        String(moto.engineCc),
        moto.color,
        CATEGORY_LABELS[moto.category],
        moto.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'year_desc') {
      if (b.year !== a.year) return b.year - a.year;
      return a.km - b.km;
    }
    if (filters.sortBy === 'km_asc') {
      if (a.km !== b.km) return a.km - b.km;
      return b.year - a.year;
    }
    // 'newest' — featured available units first, then most recent
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return b.createdAtMs - a.createdAtMs;
  });
}

export function validateMotorcycleForm(values: MotorcycleFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  const brand = values.brand.trim();
  if (!brand) {
    errors.brand = 'Ingresá la marca de la moto.';
  } else if (brand.length > BLUEPRINT_LIMITS.brandMax) {
    errors.brand = `Máximo ${BLUEPRINT_LIMITS.brandMax} caracteres.`;
  }

  const model = values.model.trim();
  if (!model) {
    errors.model = 'Ingresá el modelo.';
  } else if (model.length > BLUEPRINT_LIMITS.modelMax) {
    errors.model = `Máximo ${BLUEPRINT_LIMITS.modelMax} caracteres.`;
  }

  const yearNum = Number(values.year);
  if (!values.year.trim() || !Number.isInteger(yearNum)) {
    errors.year = 'Ingresá un año válido (sin decimales).';
  } else if (yearNum < BLUEPRINT_LIMITS.yearMin || yearNum > BLUEPRINT_LIMITS.yearMax) {
    errors.year = `El año debe estar entre ${BLUEPRINT_LIMITS.yearMin} y ${BLUEPRINT_LIMITS.yearMax}.`;
  }

  const kmNum = Number(values.km);
  if (values.km.trim() === '' || !Number.isInteger(kmNum)) {
    errors.km = 'Ingresá los kilómetros en número entero.';
  } else if (kmNum < BLUEPRINT_LIMITS.kmMin || kmNum > BLUEPRINT_LIMITS.kmMax) {
    errors.km = `Los kilómetros deben estar entre 0 y ${BLUEPRINT_LIMITS.kmMax.toLocaleString('es-AR')}.`;
  }

  const ccNum = Number(values.engineCc);
  if (!values.engineCc.trim() || !Number.isInteger(ccNum)) {
    errors.engineCc = 'Ingresá la cilindrada en cc (ej. 250).';
  } else if (ccNum < BLUEPRINT_LIMITS.ccMin || ccNum > BLUEPRINT_LIMITS.ccMax) {
    errors.engineCc = `La cilindrada debe estar entre ${BLUEPRINT_LIMITS.ccMin} y ${BLUEPRINT_LIMITS.ccMax} cc.`;
  }

  const transmission = values.transmission.trim();
  if (!transmission) {
    errors.transmission = 'Indicá el tipo de transmisión.';
  } else if (transmission.length > BLUEPRINT_LIMITS.transmissionMax) {
    errors.transmission = `Máximo ${BLUEPRINT_LIMITS.transmissionMax} caracteres.`;
  }

  const fuel = values.fuel.trim();
  if (!fuel) {
    errors.fuel = 'Indicá el combustible.';
  } else if (fuel.length > BLUEPRINT_LIMITS.fuelMax) {
    errors.fuel = `Máximo ${BLUEPRINT_LIMITS.fuelMax} caracteres.`;
  }

  const color = values.color.trim();
  if (!color) {
    errors.color = 'Indicá el color.';
  } else if (color.length > BLUEPRINT_LIMITS.colorMax) {
    errors.color = `Máximo ${BLUEPRINT_LIMITS.colorMax} caracteres.`;
  }

  if (values.description.trim().length > BLUEPRINT_LIMITS.descriptionMax) {
    errors.description = `La descripción no puede superar ${BLUEPRINT_LIMITS.descriptionMax} caracteres.`;
  }

  if (values.photos.length < BLUEPRINT_LIMITS.photosMin) {
    errors.photos = 'Subí al menos una foto de la moto.';
  } else if (values.photos.length > BLUEPRINT_LIMITS.photosMax) {
    errors.photos = `Podés subir hasta ${BLUEPRINT_LIMITS.photosMax} fotos por unidad.`;
  } else if (
    values.photos.some((p) => p.length < 5 || p.length > BLUEPRINT_LIMITS.photoCharsMax)
  ) {
    errors.photos = 'Una de las fotos excede el tamaño máximo permitido.';
  }

  return errors;
}

export function sanitizeMotorcyclePayload(values: MotorcycleFormValues) {
  return {
    brand: values.brand.trim().slice(0, BLUEPRINT_LIMITS.brandMax),
    model: values.model.trim().slice(0, BLUEPRINT_LIMITS.modelMax),
    year: Math.min(
      BLUEPRINT_LIMITS.yearMax,
      Math.max(BLUEPRINT_LIMITS.yearMin, Math.round(Number(values.year))),
    ),
    km: Math.min(
      BLUEPRINT_LIMITS.kmMax,
      Math.max(BLUEPRINT_LIMITS.kmMin, Math.round(Number(values.km))),
    ),
    engineCc: Math.min(
      BLUEPRINT_LIMITS.ccMax,
      Math.max(BLUEPRINT_LIMITS.ccMin, Math.round(Number(values.engineCc))),
    ),
    category: values.category,
    condition: values.condition,
    transmission: values.transmission.trim().slice(0, BLUEPRINT_LIMITS.transmissionMax),
    fuel: values.fuel.trim().slice(0, BLUEPRINT_LIMITS.fuelMax),
    color: values.color.trim().slice(0, BLUEPRINT_LIMITS.colorMax),
    description: values.description.trim().slice(0, BLUEPRINT_LIMITS.descriptionMax),
    photos: values.photos
      .slice(0, BLUEPRINT_LIMITS.photosMax)
      .filter((p) => p.length >= 5 && p.length <= BLUEPRINT_LIMITS.photoCharsMax),
    status: values.status,
    featured: Boolean(values.featured),
    published: Boolean(values.published),
  };
}

export function generateMotorcycleId(brand: string, model: string): string {
  const slug = `${brand}-${model}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const id = `${slug || 'moto'}-${suffix}`.slice(0, BLUEPRINT_LIMITS.idMax);
  return VALID_ID_REGEX.test(id) ? id : `moto-${suffix}`;
}
