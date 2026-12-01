import { MessageCircle } from 'lucide-react';
import type { Motorcycle } from '../types/motorcycle';
import {
  buildWhatsAppPriceUrl,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  formatEngineCc,
  formatKilometers,
  STATUS_LABELS,
} from '../utils/motorcycles';
import { SafeImage } from './SafeImage';

interface MotorcycleCardProps {
  moto: Motorcycle;
  onSelect: (moto: Motorcycle) => void;
}

export function MotorcycleCard({ moto, onSelect }: MotorcycleCardProps) {
  const coverPhoto = moto.photos[0] || '';
  const whatsappUrl = buildWhatsAppPriceUrl(moto);
  const fullName = `${moto.brand} ${moto.model}`;

  return (
    <article className="group bg-white border border-black/8 rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(20,21,23,0.14)]">
      {/* Image showcase: 4:3 uniform studio aspect ratio */}
      <button
        type="button"
        onClick={() => onSelect(moto)}
        aria-label={`Ver ficha completa de ${fullName}`}
        className="relative aspect-[4/3] w-full bg-[#ECECE7] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C8231C]"
      >
        <SafeImage
          src={coverPhoto}
          alt={`${fullName} año ${moto.year}`}
          fallbackLabel={fullName}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {moto.photos.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 text-[11px] font-medium text-white bg-black/70 rounded">
            {moto.photos.length} fotos
          </span>
        )}
      </button>

      {/* Clean editorial metadata & specs — ZERO price shown */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#52555C]">
            <span className="font-semibold text-[#141517] tracking-wide">
              {moto.brand}
            </span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[moto.category]}</span>
            {moto.status !== 'disponible' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#C8231C]">
                  {STATUS_LABELS[moto.status]}
                </span>
              </>
            )}
          </div>

          <h3 className="text-lg font-semibold text-[#141517] leading-snug tracking-tight">
            <button
              type="button"
              onClick={() => onSelect(moto)}
              className="text-left hover:text-[#C8231C] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8231C]"
            >
              {moto.model}
            </button>
          </h3>

          {/* Technical specs in clean tabular row */}
          <dl className="grid grid-cols-3 gap-2 pt-2 border-t border-black/6 text-xs">
            <div>
              <dt className="text-[#6B6F76]">Año</dt>
              <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                {moto.year}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B6F76]">Kilómetros</dt>
              <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                {formatKilometers(moto.km, moto.condition)}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B6F76]">Cilindrada</dt>
              <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                {formatEngineCc(moto.engineCc)}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[#52555C]">
            {CONDITION_LABELS[moto.condition]}
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            {moto.color}
          </p>
        </div>

        {/* Action row: Consultar precio -> WhatsApp + Ver ficha */}
        <div className="pt-3 border-t border-black/8 flex items-center gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Consultar precio de ${fullName} por WhatsApp`}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Consultar precio</span>
          </a>

          <button
            type="button"
            onClick={() => onSelect(moto)}
            aria-label={`Ver ficha técnica de ${fullName}`}
            className="px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#141517] bg-[#F3F3EF] hover:bg-[#E7E7E0] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141517]"
          >
            Ver ficha
          </button>
        </div>
      </div>
    </article>
  );
}
