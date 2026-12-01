import { ArrowDownRight, MessageCircle } from 'lucide-react';
import { HERO_SHOWROOM_IMAGE } from '../data/seedMotorcycles';
import {
  buildWhatsAppGeneralUrl,
  DEALERSHIP_YEARS,
} from '../utils/motorcycles';
import { SafeImage } from './SafeImage';

interface HeroProps {
  totalUnits: number;
}

export function Hero({ totalUnits }: HeroProps) {
  const whatsappUrl = buildWhatsAppGeneralUrl();

  return (
    <section id="inicio" className="scroll-mt-16 bg-[#111214] text-white">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={HERO_SHOWROOM_IMAGE}
            alt="Salón de ventas de GonzaloGalanMotos en Pergamino"
            loading="eager"
            darkFallback
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#111214]/92 via-[#111214]/70 to-[#111214]/30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111214] via-transparent to-black/30"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs sm:text-sm font-medium tracking-[0.12em] text-neutral-300">
              <span>Av. Yrigoyen 318, Pergamino</span>
              <span className="mx-2.5 text-[#E03A32]" aria-hidden="true">
                ·
              </span>
              <span>{DEALERSHIP_YEARS} de trayectoria</span>
            </p>

            <h1 className="font-display text-[clamp(2.75rem,5.5vw,4.75rem)] font-bold leading-[0.96] tracking-tight text-white [text-wrap:balance]">
              Más de 30 años sobre dos ruedas en Pergamino.
            </h1>

            <p className="text-base sm:text-lg text-neutral-200 leading-relaxed max-w-xl">
              Motos 0 km y usadas seleccionadas, revisadas en detalle en nuestro salón de Av. Yrigoyen 318. Elegí la unidad que buscás y consultá el precio directo por WhatsApp.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#catalogo"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#C8231C] hover:bg-[#A81B15] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explorar catálogo</span>
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/20 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width quiet dealership trust bar below hero */}
      <div className="border-t border-white/10 bg-[#141517]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-white">
              +30 años
            </p>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Trayectoria ininterrumpida en Pergamino
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-white">
              {totalUnits} {totalUnits === 1 ? 'unidad' : 'unidades'}
            </p>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Disponibles en catálogo actualizado
            </p>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-semibold text-white tracking-tight">
              Av. Yrigoyen 318
            </p>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Salón de ventas en Pergamino
            </p>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-semibold text-white tracking-tight">
              Atención directa
            </p>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              Consultá precio y permutas al instante
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
