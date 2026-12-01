import { useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { buildWhatsAppGeneralUrl, DEALERSHIP_NAME } from '../utils/motorcycles';

export type ActiveView = 'storefront' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
}

export function Header({ activeView, onNavigateView }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const whatsappHref = buildWhatsAppGeneralUrl();

  const handleLinkClick = (view: ActiveView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-black/8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('storefront', 'inicio');
          }}
          className="font-display text-2xl sm:text-[1.65rem] font-bold tracking-tight text-[#141517] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8231C]"
        >
          {DEALERSHIP_NAME}
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52555C]"
        >
          <a
            href="#catalogo"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'catalogo');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'storefront'
                ? 'border-transparent text-[#141517] hover:border-[#C8231C]'
                : 'border-transparent hover:text-[#141517] hover:border-black/20'
            }`}
          >
            Catálogo
          </a>
          <a
            href="#nosotros"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'nosotros');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141517] hover:border-black/20 transition-colors"
          >
            Nosotros
          </a>
          <a
            href="#ubicacion"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'ubicacion');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#141517] hover:border-black/20 transition-colors"
          >
            Ubicación
          </a>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              activeView === 'admin'
                ? 'border-[#C8231C] text-[#141517] font-semibold'
                : 'border-transparent hover:text-[#141517] hover:border-black/20'
            }`}
          >
            Panel Agencia
          </button>
        </nav>

        {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#141517] hover:bg-black/5 rounded-md transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden bg-white border-t border-black/8 px-4 py-3 flex flex-col gap-1"
        >
          <a
            href="#catalogo"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'catalogo');
            }}
            className="px-3 py-2.5 text-sm font-medium text-[#141517] hover:bg-black/5 rounded-md"
          >
            Catálogo
          </a>
          <a
            href="#nosotros"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'nosotros');
            }}
            className="px-3 py-2.5 text-sm font-medium text-[#141517] hover:bg-black/5 rounded-md"
          >
            Nosotros
          </a>
          <a
            href="#ubicacion"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('storefront', 'ubicacion');
            }}
            className="px-3 py-2.5 text-sm font-medium text-[#141517] hover:bg-black/5 rounded-md"
          >
            Ubicación
          </a>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`px-3 py-2.5 text-left text-sm font-medium rounded-md cursor-pointer ${
              activeView === 'admin'
                ? 'bg-[#141517] text-white'
                : 'text-[#141517] hover:bg-black/5'
            }`}
          >
            Panel Agencia
          </button>
        </nav>
      )}
    </header>
  );
}
