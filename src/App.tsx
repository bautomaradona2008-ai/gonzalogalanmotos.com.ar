import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import { SEED_MOTORCYCLES } from './data/seedMotorcycles';
import {
  checkUserIsAdmin,
  fetchPublishedMotorcycles,
} from './services/motorcycleService';
import type { Motorcycle, MotorcycleFilterState } from './types/motorcycle';
import { filterAndSortMotorcycles } from './utils/motorcycles';
import {
  isCacheFresh,
  readCachedCatalog,
  writeCachedCatalog,
} from './utils/catalogCache';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActiveView } from './components/Header';
import { Hero } from './components/Hero';
import { CatalogSection } from './components/CatalogSection';
import { HeritageLocationSection } from './components/HeritageLocationSection';
import { Footer } from './components/Footer';
import { MotorcycleDetailModal } from './components/MotorcycleDetailModal';
import { AdminPanel } from './components/AdminPanel';

function ShowroomApp() {
  const initialCache = useMemo(() => readCachedCatalog(), []);
  const [activeView, setActiveView] = useState<ActiveView>('storefront');
  const [firestoreMotorcycles, setFirestoreMotorcycles] = useState<Motorcycle[]>(
    () => initialCache?.items ?? [],
  );
  const [loadingCatalog, setLoadingCatalog] = useState(
    () => !(initialCache && initialCache.items.length > 0),
  );
  const [selectedMoto, setSelectedMoto] = useState<Motorcycle | null>(null);

  const [filters, setFilters] = useState<MotorcycleFilterState>({
    category: 'todas',
    condition: 'todas',
    search: '',
    sortBy: 'newest',
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Track Firebase Auth state and check admin authorization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setCheckingAdmin(false);
        return;
      }
      setCheckingAdmin(true);
      const allowed = await checkUserIsAdmin(nextUser);
      setIsAdmin(allowed);
      setCheckingAdmin(false);
    });
    return unsubscribe;
  }, []);

  // Cache-first load: reuse fresh local cache to save Firestore daily read quota,
  // and keep showing cached real motorcycles if Firestore temporarily hits quota or is offline.
  useEffect(() => {
    const cached = readCachedCatalog();
    if (cached && cached.items.length > 0 && isCacheFresh(cached.cachedAt)) {
      setFirestoreMotorcycles(cached.items);
      setLoadingCatalog(false);
      return;
    }

    let cancelled = false;
    fetchPublishedMotorcycles()
      .then((items) => {
        if (cancelled) return;
        if (items.length > 0) {
          setFirestoreMotorcycles(items);
        } else if (!cached || cached.items.length === 0) {
          setFirestoreMotorcycles([]);
        }
        setLoadingCatalog(false);
      })
      .catch(() => {
        if (cancelled) return;
        // Keep previously cached real motorcycles if available
        setLoadingCatalog(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCatalogChanged = useCallback((allItems: Motorcycle[]) => {
    const published = allItems.filter((item) => item.published);
    setFirestoreMotorcycles(published);
    writeCachedCatalog(allItems);
  }, []);

  const isShowingSeedData = !loadingCatalog && firestoreMotorcycles.length === 0;
  const displayMotorcycles =
    firestoreMotorcycles.length > 0 ? firestoreMotorcycles : SEED_MOTORCYCLES;

  const filteredMotorcycles = useMemo(
    () => filterAndSortMotorcycles(displayMotorcycles, filters),
    [displayMotorcycles, filters],
  );

  const handleNavigateView = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 20);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#141517]">
      <Header activeView={activeView} onNavigateView={handleNavigateView} />

      <main className="flex-1">
        {activeView === 'storefront' ? (
          <>
            <Hero totalUnits={displayMotorcycles.length} />
            <CatalogSection
              motorcycles={filteredMotorcycles}
              totalCatalogCount={displayMotorcycles.length}
              filters={filters}
              loading={loadingCatalog}
              isShowingSeedData={isShowingSeedData}
              onChangeFilters={setFilters}
              onSelectMotorcycle={setSelectedMoto}
            />
            <HeritageLocationSection />
          </>
        ) : (
          <AdminPanel
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            checkingAdmin={checkingAdmin}
            onCatalogChanged={handleCatalogChanged}
            onBackToStorefront={() => handleNavigateView('storefront', 'catalogo')}
          />
        )}
      </main>

      <Footer onNavigateView={handleNavigateView} />

      <MotorcycleDetailModal
        moto={selectedMoto}
        onClose={() => setSelectedMoto(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShowroomApp />
    </ErrorBoundary>
  );
}
