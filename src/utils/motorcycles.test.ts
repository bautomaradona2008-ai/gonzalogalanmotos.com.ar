import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHATSAPP_NUMBER,
  VALID_ID_REGEX,
  buildWhatsAppPriceUrl,
  buildWhatsAppGeneralUrl,
  formatKilometers,
  formatEngineCc,
  filterAndSortMotorcycles,
  validateMotorcycleForm,
  sanitizeMotorcyclePayload,
  generateMotorcycleId,
  createEmptyFormValues,
} from './motorcycles';
import type { Motorcycle } from '../types/motorcycle';

const sampleMotos: Motorcycle[] = [
  {
    id: 'honda-tornado-2024',
    brand: 'Honda',
    model: 'XR 250 Tornado',
    year: 2024,
    km: 3200,
    engineCc: 250,
    category: 'enduro',
    condition: 'usada',
    transmission: 'Manual 6 velocidades',
    fuel: 'Nafta',
    color: 'Rojo / Blanco',
    description: 'Impecable estado, cubiertas nuevas.',
    photos: ['/src/assets/images/moto_enduro_250_1796147364107.jpg'],
    status: 'disponible',
    featured: true,
    published: true,
    createdBy: 'seed',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'yamaha-mt03-2025',
    brand: 'Yamaha',
    model: 'MT-03 ABS',
    year: 2025,
    km: 0,
    engineCc: 321,
    category: 'naked',
    condition: '0km',
    transmission: 'Manual 6 velocidades',
    fuel: 'Nafta',
    color: 'Azul / Grafito',
    description: 'Unidad 0 km entrega inmediata.',
    photos: ['/src/assets/images/moto_naked_300_1796147365763.jpg'],
    status: 'disponible',
    featured: false,
    published: true,
    createdBy: 'seed',
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
  {
    id: 'bmw-f850-2022',
    brand: 'BMW',
    model: 'F 850 GS',
    year: 2022,
    km: 14800,
    engineCc: 853,
    category: 'touring',
    condition: 'usada',
    transmission: 'Manual 6 velocidades',
    fuel: 'Nafta',
    color: 'Blanco / Negro',
    description: 'Full equipada para ruta.',
    photos: ['/src/assets/images/moto_adventure_800_1796147366490.jpg'],
    status: 'disponible',
    featured: false,
    published: true,
    createdBy: 'seed',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  },
];

test('buildWhatsAppPriceUrl targets exact dealership WhatsApp 542477594467 with bike details and no price', () => {
  const url = buildWhatsAppPriceUrl(sampleMotos[0]);
  assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /GonzaloGalanMotos/);
  assert.match(decoded, /Honda XR 250 Tornado/);
  assert.match(decoded, /2024/);
  assert.match(decoded, /3\.200 km/);
  assert.match(decoded, /consultar el precio/i);
});

test('buildWhatsAppGeneralUrl targets 542477594467 with Av. Yrigoyen 318 Pergamino', () => {
  const url = buildWhatsAppGeneralUrl();
  assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /Av\. Yrigoyen 318/);
  assert.match(decoded, /Pergamino/);
});

test('formatKilometers and formatEngineCc produce clean es-AR formatting', () => {
  assert.equal(formatKilometers(0, '0km'), '0 km');
  assert.equal(formatKilometers(14800, 'usada'), '14.800 km');
  assert.equal(formatKilometers(125000), '125.000 km');
  assert.equal(formatEngineCc(321), '321 cc');
});

test('filterAndSortMotorcycles filters by category, condition, search, and sorts accurately', () => {
  const enduroOnly = filterAndSortMotorcycles(sampleMotos, {
    category: 'enduro',
    condition: 'todas',
    search: '',
    sortBy: 'newest',
  });
  assert.equal(enduroOnly.length, 1);
  assert.equal(enduroOnly[0].brand, 'Honda');

  const zeroKmOnly = filterAndSortMotorcycles(sampleMotos, {
    category: 'todas',
    condition: '0km',
    search: '',
    sortBy: 'newest',
  });
  assert.equal(zeroKmOnly.length, 1);
  assert.equal(zeroKmOnly[0].model, 'MT-03 ABS');

  const searchBmw = filterAndSortMotorcycles(sampleMotos, {
    category: 'todas',
    condition: 'todas',
    search: 'ruta',
    sortBy: 'newest',
  });
  assert.equal(searchBmw.length, 1);
  assert.equal(searchBmw[0].brand, 'BMW');

  const sortedByKm = filterAndSortMotorcycles(sampleMotos, {
    category: 'todas',
    condition: 'todas',
    search: '',
    sortBy: 'km_asc',
  });
  assert.deepEqual(
    sortedByKm.map((m) => m.km),
    [0, 3200, 14800],
  );
});

test('validateMotorcycleForm rejects empty required fields and invalid bounds', () => {
  const empty = createEmptyFormValues();
  const errors = validateMotorcycleForm(empty);
  assert.ok(errors.brand);
  assert.ok(errors.model);
  assert.ok(errors.engineCc);
  assert.ok(errors.color);
  assert.ok(errors.photos);

  const valid = {
    ...empty,
    brand: 'Kawasaki',
    model: 'Ninja 400',
    year: '2023',
    km: '4100',
    engineCc: '399',
    color: 'Verde / Negro',
    photos: ['/src/assets/images/moto_sport_400_1796147364670.jpg'],
  };
  assert.deepEqual(validateMotorcycleForm(valid), {});
});

test('sanitizeMotorcyclePayload and generateMotorcycleId satisfy Firestore blueprint constraints', () => {
  const sanitized = sanitizeMotorcyclePayload({
    ...createEmptyFormValues(),
    brand: '  Honda  ',
    model: '  Tornado 250 ',
    year: '2024',
    km: '1500',
    engineCc: '250',
    color: 'Rojo',
    photos: ['/src/assets/images/moto_enduro_250_1796147364107.jpg'],
  });
  assert.equal(sanitized.brand, 'Honda');
  assert.equal(sanitized.model, 'Tornado 250');
  assert.equal(sanitized.year, 2024);
  assert.equal(sanitized.km, 1500);
  assert.equal(sanitized.engineCc, 250);

  const generatedId = generateMotorcycleId('Yamaha España', 'MT-03 ABS (2025)');
  assert.match(generatedId, VALID_ID_REGEX);
  assert.ok(generatedId.length <= 128);
});
