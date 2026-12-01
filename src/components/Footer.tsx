import {
  buildWhatsAppGeneralUrl,
  DEALERSHIP_ADDRESS,
  DEALERSHIP_NAME,
  WHATSAPP_DISPLAY,
} from '../utils/motorcycles';
import type { ActiveView } from './Header';

interface FooterProps {
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
}

export function Footer({ onNavigateView }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#111214] text-neutral-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-1.5">
          <p className="font-display text-2xl font-bold text-white tracking-tight">
            {DEALERSHIP_NAME}
          </p>
          <p className="text-sm text-neutral-400">
            {DEALERSHIP_ADDRESS} · Más de 30 años de trayectoria
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <a
            href="#catalogo"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('storefront', 'catalogo');
            }}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Catálogo
          </a>
          <a
            href="#nosotros"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('storefront', 'nosotros');
            }}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Nosotros
          </a>
          <a
            href="#ubicacion"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('storefront', 'ubicacion');
            }}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Ubicación
          </a>
          <button
            type="button"
            onClick={() => onNavigateView('admin')}
            className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Panel Agencia
          </button>
          <a
            href={buildWhatsAppGeneralUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono-tabular text-white hover:underline whitespace-nowrap"
          >
            WhatsApp {WHATSAPP_DISPLAY}
          </a>
        </div>
      </div>

      <div className="border-t border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-xs text-neutral-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {year} {DEALERSHIP_NAME}. Todos los derechos reservados.</span>
          <span>Pergamino, Buenos Aires, Argentina.</span>
        </div>
      </div>
    </footer>
  );
}
