import { ExternalLink, MapPin, MessageCircle } from 'lucide-react';
import {
  buildWhatsAppGeneralUrl,
  DEALERSHIP_ADDRESS,
  DEALERSHIP_NAME,
  MAPS_DIRECTIONS_URL,
  WHATSAPP_DISPLAY,
} from '../utils/motorcycles';

export function HeritageLocationSection() {
  const whatsappUrl = buildWhatsAppGeneralUrl();

  return (
    <section id="nosotros" className="scroll-mt-16 bg-white border-t border-black/8 py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Heritage & Dealership Trust */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#C8231C]">
              Nuestra historia en Pergamino
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#141517] leading-[1.02] [text-wrap:balance]">
              Más de 30 años dedicados a las motos, con trato directo y respaldo.
            </h2>
            <p className="text-base text-[#52555C] leading-relaxed max-w-2xl">
              En {DEALERSHIP_NAME} conocemos cada unidad que ingresa al salón. Acompañamos a clientes de Pergamino y toda la región en la elección de su próxima moto, con asesoramiento honesto y seguimiento de punta a punta.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-black/8">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#141517]">
                01. Selección cuidada
              </h3>
              <p className="text-sm text-[#52555C] leading-relaxed">
                Cada moto usada se revisa en mecánica, estado general y documentación antes de publicarse.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#141517]">
                02. Permutas y consultas
              </h3>
              <p className="text-sm text-[#52555C] leading-relaxed">
                Evaluamos tu moto usada como parte de pago y cotizamos en el momento por WhatsApp.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#141517]">
                03. Gestoría clara
              </h3>
              <p className="text-sm text-[#52555C] leading-relaxed">
                Transferencias y patentamientos ordenados para que te lleves tu moto sin demoras ni sorpresas.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Location & Direct Contact */}
        <div
          id="ubicacion"
          className="scroll-mt-20 lg:col-span-5 bg-[#F8F8F6] border border-black/10 rounded-lg p-7 sm:p-8 space-y-6"
        >
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#52555C]">
              Visitanos en el salón
            </p>
            <h3 className="font-display text-3xl font-bold text-[#141517]">
              Av. Yrigoyen 318
            </h3>
            <p className="text-sm text-[#52555C]">Pergamino, Provincia de Buenos Aires</p>
          </div>

          <dl className="space-y-4 pt-4 border-t border-black/8 text-sm">
            <div>
              <dt className="text-xs text-[#6B6F76]">Dirección</dt>
              <dd className="font-medium text-[#141517] mt-0.5">{DEALERSHIP_ADDRESS}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B6F76]">WhatsApp de ventas</dt>
              <dd className="font-mono-tabular font-semibold text-[#141517] mt-0.5">
                {WHATSAPP_DISPLAY}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6B6F76]">Atención en salón</dt>
              <dd className="text-[#32353B] mt-0.5">
                Lunes a viernes · Mañana y tarde · Sábados por la mañana
              </dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Escribir por WhatsApp</span>
            </a>
            <a
              href={MAPS_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#141517] bg-white border border-black/15 hover:bg-black/4 rounded-md transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Abrir en Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
