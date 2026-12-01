import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, X } from 'lucide-react';
import type { Motorcycle } from '../types/motorcycle';
import {
  buildWhatsAppPriceUrl,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  DEALERSHIP_SHORT_ADDRESS,
  formatEngineCc,
  formatKilometers,
  STATUS_LABELS,
} from '../utils/motorcycles';
import { SafeImage } from './SafeImage';

interface MotorcycleDetailModalProps {
  moto: Motorcycle | null;
  onClose: () => void;
}

export function MotorcycleDetailModal({ moto, onClose }: MotorcycleDetailModalProps) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [moto?.id]);

  useEffect(() => {
    if (!moto) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && moto.photos.length > 1) {
        setPhotoIndex((prev) => (prev + 1) % moto.photos.length);
      } else if (event.key === 'ArrowLeft' && moto.photos.length > 1) {
        setPhotoIndex((prev) => (prev - 1 + moto.photos.length) % moto.photos.length);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [moto, onClose]);

  if (!moto) return null;

  const photos = moto.photos.length > 0 ? moto.photos : [''];
  const activePhoto = photos[Math.min(photoIndex, photos.length - 1)] || '';
  const fullName = `${moto.brand} ${moto.model}`;
  const whatsappUrl = buildWhatsAppPriceUrl(moto);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="moto-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative bg-white w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-xl shadow-2xl border border-black/10">
        {/* Top bar inside detail sheet */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-black/8 px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-[#52555C] truncate">
            <span className="font-semibold text-[#141517]">{moto.brand}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{CATEGORY_LABELS[moto.category]}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{CONDITION_LABELS[moto.condition]}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha técnica"
            className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#141517] hover:bg-black/6 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contiguous 2-column gallery & spec module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-5 sm:p-7">
          {/* Left: Gallery */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[4/3] w-full bg-[#ECECE7] rounded-lg overflow-hidden">
              <SafeImage
                src={activePhoto}
                alt={`${fullName} — foto ${photoIndex + 1}`}
                loading="eager"
                fallbackLabel={fullName}
                className="w-full h-full object-cover"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                    }
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                    aria-label="Foto siguiente"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 text-xs font-mono-tabular text-white bg-black/70 rounded">
                    {photoIndex + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>

            {photos.length > 1 ? (
              <div className="grid grid-cols-4 gap-2.5">
                {photos.map((photo, index) => (
                  <button
                    key={`${moto.id}-thumb-${index}`}
                    type="button"
                    onClick={() => setPhotoIndex(index)}
                    aria-label={`Ver foto ${index + 1} de ${fullName}`}
                    className={`aspect-[4/3] rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                      index === photoIndex
                        ? 'border-[#C8231C]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={photo}
                      alt={`${fullName} miniatura ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6B6F76]">
                GonzaloGalanMotos · Unidad verificada en salón · Consultá por más fotos o video por WhatsApp.
              </p>
            )}
          </div>

          {/* Right: Specs & WhatsApp Inquiry CTA (NO price displayed) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <h2
                  id="moto-detail-title"
                  className="font-display text-3xl sm:text-4xl font-bold text-[#141517] leading-tight"
                >
                  {fullName}
                </h2>
                <p className="text-sm text-[#52555C] mt-1">
                  Estado actual:{' '}
                  <strong
                    className={
                      moto.status === 'disponible'
                        ? 'text-[#15803D]'
                        : 'text-[#C8231C]'
                    }
                  >
                    {STATUS_LABELS[moto.status]}
                  </strong>
                </p>
              </div>

              {/* Technical specification table */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 py-4 border-y border-black/10 text-sm">
                <div>
                  <dt className="text-xs text-[#6B6F76]">Año</dt>
                  <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                    {moto.year}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Kilometraje</dt>
                  <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                    {formatKilometers(moto.km, moto.condition)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Cilindrada</dt>
                  <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                    {formatEngineCc(moto.engineCc)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Condición</dt>
                  <dd className="font-medium text-[#141517] mt-0.5">
                    {CONDITION_LABELS[moto.condition]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Transmisión</dt>
                  <dd className="font-medium text-[#141517] mt-0.5">
                    {moto.transmission}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Combustible</dt>
                  <dd className="font-medium text-[#141517] mt-0.5">{moto.fuel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Color</dt>
                  <dd className="font-medium text-[#141517] mt-0.5">{moto.color}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6F76]">Categoría</dt>
                  <dd className="font-medium text-[#141517] mt-0.5">
                    {CATEGORY_LABELS[moto.category]}
                  </dd>
                </div>
              </dl>

              {moto.description && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold tracking-wide text-[#52555C]">
                    Detalles de la unidad
                  </h3>
                  <p className="text-sm text-[#32353B] leading-relaxed whitespace-pre-line">
                    {moto.description}
                  </p>
                </div>
              )}
            </div>

            {/* Dominant WhatsApp price inquiry CTA */}
            <div className="space-y-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Consultar precio por WhatsApp</span>
              </a>

              <p className="flex items-center justify-center gap-1.5 text-xs text-[#52555C]">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Podés verla personalmente en {DEALERSHIP_SHORT_ADDRESS}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
