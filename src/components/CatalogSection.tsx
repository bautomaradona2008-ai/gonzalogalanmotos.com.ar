import { Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  Motorcycle,
  MotorcycleCategory,
  MotorcycleCondition,
  MotorcycleFilterState,
  SortOption,
} from '../types/motorcycle';
import { CATEGORY_OPTIONS } from '../utils/motorcycles';
import { MotorcycleCard } from './MotorcycleCard';

interface CatalogSectionProps {
  motorcycles: Motorcycle[];
  totalCatalogCount: number;
  filters: MotorcycleFilterState;
  loading: boolean;
  isShowingSeedData: boolean;
  onChangeFilters: (next: MotorcycleFilterState) => void;
  onSelectMotorcycle: (moto: Motorcycle) => void;
}

export function CatalogSection({
  motorcycles,
  totalCatalogCount,
  filters,
  loading,
  onChangeFilters,
  onSelectMotorcycle,
}: CatalogSectionProps) {
  const hasActiveFilters =
    filters.category !== 'todas' ||
    filters.condition !== 'todas' ||
    filters.search.trim().length > 0;

  const setCategory = (category: MotorcycleCategory | 'todas') =>
    onChangeFilters({ ...filters, category });

  const setCondition = (condition: MotorcycleCondition | 'todas') =>
    onChangeFilters({ ...filters, condition });

  const setSort = (sortBy: SortOption) =>
    onChangeFilters({ ...filters, sortBy });

  const resetFilters = () =>
    onChangeFilters({
      category: 'todas',
      condition: 'todas',
      search: '',
      sortBy: 'newest',
    });

  return (
    <section id="catalogo" className="scroll-mt-16 py-16 sm:py-20 bg-[#F8F8F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-black/10 pb-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141517]">
              Catálogo de motos
            </h2>
            <p className="text-sm sm:text-base text-[#52555C]">
              Cada unidad cuenta con su ficha completa. Tocá «Consultar precio» para hablar directo por WhatsApp.
            </p>
          </div>
          <p className="text-sm text-[#52555C] font-mono-tabular whitespace-nowrap">
            Mostrando <strong className="text-[#141517]">{motorcycles.length}</strong> de{' '}
            {totalCatalogCount} {totalCatalogCount === 1 ? 'moto' : 'motos'}
          </p>
        </div>

        {/* Search, Condition & Sort Toolbar */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search input */}
            <div className="relative flex-1">
              <label htmlFor="catalog-search" className="sr-only">
                Buscar moto por marca, modelo, año o cilindrada
              </label>
              <Search
                className="w-4 h-4 text-[#6B6F76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={filters.search}
                onChange={(e) =>
                  onChangeFilters({ ...filters, search: e.target.value })
                }
                placeholder="Buscar por marca, modelo o año..."
                className="w-full h-11 pl-10 pr-10 bg-white border border-black/12 rounded-md text-sm text-[#141517] placeholder:text-[#787C84] focus:outline-none focus:border-[#141517]"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, search: '' })}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52555C] hover:text-[#141517] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Condition segmented buttons */}
            <div
              role="group"
              aria-label="Filtrar por condición"
              className="grid grid-cols-3 lg:inline-flex items-center p-1 bg-[#ECECE7] rounded-md shrink-0"
            >
              {(
                [
                  { value: 'todas', label: 'Todas' },
                  { value: '0km', label: '0 km' },
                  { value: 'usada', label: 'Usadas' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCondition(option.value)}
                  className={`px-3.5 py-2 lg:py-1.5 text-xs sm:text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filters.condition === option.value
                      ? 'bg-white text-[#141517] shadow-xs'
                      : 'text-[#52555C] hover:text-[#141517]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Sort select */}
            <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
              <SlidersHorizontal
                className="w-4 h-4 text-[#52555C] shrink-0"
                aria-hidden="true"
              />
              <label htmlFor="catalog-sort" className="sr-only">
                Ordenar catálogo
              </label>
              <select
                id="catalog-sort"
                value={filters.sortBy}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="flex-1 lg:flex-none h-11 px-3.5 bg-white border border-black/12 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517] cursor-pointer"
              >
                <option value="newest">Destacadas y recientes</option>
                <option value="year_desc">Año más nuevo</option>
                <option value="km_asc">Menor kilometraje</option>
              </select>
            </div>
          </div>

          {/* Interactive category filter bar */}
          <div
            role="group"
            aria-label="Filtrar por categoría"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <button
              type="button"
              onClick={() => setCategory('todas')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.category === 'todas'
                  ? 'bg-[#141517] text-white'
                  : 'bg-white border border-black/10 text-[#52555C] hover:text-[#141517] hover:border-black/25'
              }`}
            >
              Todas las categorías
            </button>
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.category === cat.value
                    ? 'bg-[#141517] text-white'
                    : 'bg-white border border-black/10 text-[#52555C] hover:text-[#141517] hover:border-black/25'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading / Empty / Grid States */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="bg-white border border-black/8 rounded-lg overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#E8E8E2]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#E8E8E2] rounded" />
                  <div className="h-5 w-48 bg-[#E8E8E2] rounded" />
                  <div className="h-10 w-full bg-[#ECECE7] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : motorcycles.length === 0 ? (
          <div className="bg-white border border-black/8 rounded-lg p-12 text-center space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#141517]">
              No encontramos motos con esos filtros
            </h3>
            <p className="text-sm text-[#52555C] max-w-md mx-auto">
              Probá borrando los filtros o escribinos por WhatsApp para contarnos qué modelo estás buscando en Pergamino.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#141517] hover:bg-[#2B2D31] rounded-md transition-colors cursor-pointer"
              >
                Ver todo el catálogo
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="motorcycle-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {motorcycles.map((moto) => (
              <MotorcycleCard
                key={moto.id}
                moto={moto}
                onSelect={onSelectMotorcycle}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
