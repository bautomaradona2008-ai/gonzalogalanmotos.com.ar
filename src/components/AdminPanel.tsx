import { useCallback, useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  CloudUpload,
  Edit3,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { auth, FIREBASE_UPGRADE_URL, googleProvider } from '../firebase';
import { SEED_MOTORCYCLES } from '../data/seedMotorcycles';
import {
  createMotorcycle,
  deleteMotorcycle,
  fetchAllMotorcycles,
  quickUpdateMotorcycle,
  updateMotorcycle,
} from '../services/motorcycleService';
import type {
  Motorcycle,
  MotorcycleFormValues,
  MotorcycleStatus,
} from '../types/motorcycle';
import {
  createEmptyFormValues,
  DEALERSHIP_NAME,
  formatEngineCc,
  formatKilometers,
  STATUS_LABELS,
} from '../utils/motorcycles';
import {
  isQuotaExceededError,
  readCachedCatalog,
} from '../utils/catalogCache';
import {
  countInlinePhotos,
  getCloudinaryConfig,
  getMotorcyclesNeedingMigration,
  isCloudinaryUrl,
  migrateMotorcyclePhotosToCloudinary,
} from '../utils/cloudinary';
import { MotorcycleForm } from './MotorcycleForm';
import { SafeImage } from './SafeImage';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  onCatalogChanged: (allItems: Motorcycle[]) => void;
  onBackToStorefront: () => void;
}

export function AdminPanel({
  user,
  authReady,
  isAdmin,
  checkingAdmin,
  onCatalogChanged,
  onBackToStorefront,
}: AdminPanelProps) {
  const [inventory, setInventory] = useState<Motorcycle[]>(
    () => readCachedCatalog()?.items ?? [],
  );
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [quotaReached, setQuotaReached] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [formValues, setFormValues] = useState<MotorcycleFormValues>(createEmptyFormValues());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [migrating, setMigrating] = useState<{ current: number; total: number } | null>(null);

  const cloudinaryConfig = getCloudinaryConfig();
  const motosToMigrate = getMotorcyclesNeedingMigration(inventory);

  const loadInventory = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    setQuotaReached(false);
    try {
      const items = await fetchAllMotorcycles();
      setInventory(items);
      onCatalogChanged(items);
    } catch (error) {
      const cached = readCachedCatalog();
      if (cached && cached.items.length > 0) {
        setInventory(cached.items);
      }
      if (isQuotaExceededError(error)) {
        setQuotaReached(true);
        setListError(
          'Se alcanzó el límite diario gratuito de lecturas de Firebase. Mostrando el último catálogo guardado en caché.',
        );
      } else {
        setListError('No pudimos cargar el inventario del panel.');
      }
    } finally {
      setLoadingList(false);
    }
  }, [onCatalogChanged]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      return;
    }
    void loadInventory();
  }, [authReady, user, isAdmin, loadInventory]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Cerraste la ventana de inicio de sesión antes de completar el ingreso.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'Este dominio todavía no está autorizado en Firebase (Authentication → Dominios autorizados).',
        );
      } else {
        setAuthError(
          'No pudimos iniciar sesión con Google. Abrí la página en Chrome o Safari y permití ventanas emergentes.',
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEditingId(null);
    setFormValues(createEmptyFormValues());
  };

  const handleFormSubmit = async (values: MotorcycleFormValues) => {
    if (!user) return;
    setSubmitting(true);
    setSubmitError(null);
    setFeedbackMessage(null);
    try {
      if (editingId) {
        const updatedFields = await updateMotorcycle(editingId, values);
        const nextList = inventory.map((item) =>
          item.id === editingId ? { ...item, ...updatedFields } : item,
        );
        setInventory(nextList);
        onCatalogChanged(nextList);
        setFeedbackMessage(`Actualizamos ${values.brand} ${values.model} en el catálogo.`);
        setEditingId(null);
      } else {
        const created = await createMotorcycle(values, user.uid);
        const nextList = [created, ...inventory];
        setInventory(nextList);
        onCatalogChanged(nextList);
        setFeedbackMessage(`Publicamos ${values.brand} ${values.model} en el catálogo.`);
      }
      setFormValues(createEmptyFormValues());
    } catch (error) {
      if (isQuotaExceededError(error)) {
        setQuotaReached(true);
        setSubmitError(
          'Se alcanzó la cuota diaria gratuita de Firebase. Podés esperar al reinicio de mañana o ampliar el plan desde tu consola.',
        );
      } else {
        setSubmitError(
          'No pudimos guardar la moto en la base de datos. Verificá tu conexión e intentá nuevamente.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditStart = (moto: Motorcycle) => {
    setEditingId(moto.id);
    setSubmitError(null);
    setFeedbackMessage(null);
    setFormValues({
      brand: moto.brand,
      model: moto.model,
      year: String(moto.year),
      km: String(moto.km),
      engineCc: String(moto.engineCc),
      category: moto.category,
      condition: moto.condition,
      transmission: moto.transmission,
      fuel: moto.fuel,
      color: moto.color,
      description: moto.description,
      photos: moto.photos,
      status: moto.status,
      featured: moto.featured,
      published: moto.published,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStatusChange = async (moto: Motorcycle, status: MotorcycleStatus) => {
    setFeedbackMessage(null);
    try {
      await quickUpdateMotorcycle(moto.id, { status });
      const nextList = inventory.map((item) =>
        item.id === moto.id ? { ...item, status, updatedAtMs: Date.now() } : item,
      );
      setInventory(nextList);
      onCatalogChanged(nextList);
      setFeedbackMessage(
        `${moto.brand} ${moto.model} marcada como ${STATUS_LABELS[status].toLowerCase()}.`,
      );
    } catch (error) {
      setListError(
        isQuotaExceededError(error)
          ? 'Cuota diaria de Firebase alcanzada. No pudimos actualizar el estado.'
          : 'No pudimos actualizar el estado de la unidad.',
      );
    }
  };

  const handleDelete = async (moto: Motorcycle) => {
    setFeedbackMessage(null);
    try {
      await deleteMotorcycle(moto.id);
      const nextList = inventory.filter((item) => item.id !== moto.id);
      setInventory(nextList);
      onCatalogChanged(nextList);
      if (editingId === moto.id) {
        setEditingId(null);
        setFormValues(createEmptyFormValues());
      }
      setConfirmDeleteId(null);
      setFeedbackMessage(`Eliminamos ${moto.brand} ${moto.model} del catálogo.`);
    } catch (error) {
      setListError(
        isQuotaExceededError(error)
          ? 'Cuota diaria de Firebase alcanzada. No pudimos eliminar la unidad.'
          : 'No pudimos eliminar la unidad.',
      );
    }
  };

  const handleImportSamples = async () => {
    if (!user) return;
    setSeeding(true);
    setListError(null);
    setFeedbackMessage(null);
    try {
      const createdList: Motorcycle[] = [];
      for (const sample of SEED_MOTORCYCLES) {
        const created = await createMotorcycle(
          {
            brand: sample.brand,
            model: sample.model,
            year: String(sample.year),
            km: String(sample.km),
            engineCc: String(sample.engineCc),
            category: sample.category,
            condition: sample.condition,
            transmission: sample.transmission,
            fuel: sample.fuel,
            color: sample.color,
            description: sample.description,
            photos: sample.photos,
            status: sample.status,
            featured: sample.featured,
            published: true,
          },
          user.uid,
        );
        createdList.push(created);
      }
      const nextList = [...createdList, ...inventory];
      setInventory(nextList);
      onCatalogChanged(nextList);
      setFeedbackMessage(
        'Importamos las 5 motos de muestra para que puedas editarlas o reemplazarlas.',
      );
    } catch (error) {
      setListError(
        isQuotaExceededError(error)
          ? 'Cuota diaria de Firebase alcanzada.'
          : 'No pudimos importar las unidades de muestra.',
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleMigratePhotosToCloudinary = async () => {
    if (!cloudinaryConfig || motosToMigrate.length === 0 || migrating) return;
    setListError(null);
    setFeedbackMessage(null);

    let currentList = [...inventory];
    let migratedMotos = 0;
    let migratedPhotos = 0;
    const total = motosToMigrate.length;

    try {
      for (let index = 0; index < motosToMigrate.length; index += 1) {
        const moto = motosToMigrate[index];
        setMigrating({ current: index + 1, total });

        const result = await migrateMotorcyclePhotosToCloudinary(moto.photos, cloudinaryConfig);
        if (result.migratedCount > 0) {
          await quickUpdateMotorcycle(moto.id, { photos: result.photos });
          currentList = currentList.map((item) =>
            item.id === moto.id
              ? { ...item, photos: result.photos, updatedAtMs: Date.now() }
              : item,
          );
          setInventory(currentList);
          onCatalogChanged(currentList);
          if (editingId === moto.id) {
            setFormValues((prev) => ({ ...prev, photos: result.photos }));
          }
          migratedMotos += 1;
          migratedPhotos += result.migratedCount;
        }
      }

      setFeedbackMessage(
        `Listo: pasamos ${migratedPhotos} ${migratedPhotos === 1 ? 'foto' : 'fotos'} de ${migratedMotos} ${migratedMotos === 1 ? 'moto' : 'motos'} a Cloudinary.`,
      );
    } catch (error) {
      if (isQuotaExceededError(error)) {
        setQuotaReached(true);
        setListError(
          'Se alcanzó el límite diario de Firebase durante la migración. Las motos ya migradas quedaron guardadas.',
        );
      } else {
        setListError(
          error instanceof Error
            ? error.message
            : 'No pudimos completar la migración de fotos a Cloudinary.',
        );
      }
    } finally {
      setMigrating(null);
    }
  };

  return (
    <section className="min-h-[75vh] py-10 sm:py-14 bg-[#F8F8F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top utility bar inside Admin */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 pb-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52555C] hover:text-[#141517] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver al catálogo público</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141517]">
              Panel de gestión — {DEALERSHIP_NAME}
            </h1>
          </div>

          {user && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-[#52555C] truncate max-w-[240px]">{user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141517] bg-white border border-black/15 hover:bg-black/5 rounded-md whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
        </div>

        {/* Auth states */}
        {!authReady || checkingAdmin ? (
          <div className="bg-white border border-black/10 rounded-lg p-10 text-center text-sm text-[#52555C]">
            Verificando sesión...
          </div>
        ) : !user ? (
          <div className="max-w-lg mx-auto bg-white border border-black/10 rounded-lg p-8 sm:p-10 space-y-6">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-md bg-[#F3F3EF] flex items-center justify-center text-[#141517]">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl font-bold text-[#141517]">
                Acceso para titulares de la agencia
              </h2>
              <p className="text-sm text-[#52555C] leading-relaxed">
                Iniciá sesión con tu cuenta de Google autorizada para subir motos nuevas con fotos, editar características (año, kilómetros, cilindrada) o cambiar su estado en tiempo real.
              </p>
            </div>

            {authError && (
              <p
                role="alert"
                className="text-sm text-[#C8231C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3"
              >
                {authError}
              </p>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-[#141517] hover:bg-[#2A2C30] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{signingIn ? 'Abriendo Google...' : 'Iniciar sesión con Google'}</span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-lg mx-auto bg-white border border-black/10 rounded-lg p-8 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#141517]">
              Cuenta sin permisos de publicación
            </h2>
            <p className="text-sm text-[#52555C] leading-relaxed">
              Ingresaste como <strong className="text-[#141517]">{user.email}</strong>, pero solo la cuenta titular autorizada puede subir o modificar unidades en el catálogo de {DEALERSHIP_NAME}.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-[#141517] hover:bg-[#2A2C30] rounded-md cursor-pointer"
              >
                Cambiar de cuenta
              </button>
              <button
                type="button"
                onClick={onBackToStorefront}
                className="px-4 py-2.5 text-sm font-medium text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] rounded-md cursor-pointer"
              >
                Volver al catálogo
              </button>
            </div>
          </div>
        ) : (
          /* Authenticated Dealership Owner Workspace */
          <div className="space-y-6">
            {feedbackMessage && (
              <div
                role="status"
                className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-sm font-medium rounded-md px-4 py-3"
              >
                {feedbackMessage}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Upload / Edit Form */}
              <div className="lg:col-span-7">
                <MotorcycleForm
                  values={formValues}
                  editingId={editingId}
                  submitting={submitting}
                  submitError={submitError}
                  onChange={setFormValues}
                  onSubmit={handleFormSubmit}
                  onCancelEdit={() => {
                    setEditingId(null);
                    setFormValues(createEmptyFormValues());
                    setSubmitError(null);
                  }}
                />
              </div>

              {/* Right: Live Inventory Management */}
              <div className="lg:col-span-5 bg-white border border-black/10 rounded-lg p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 border-b border-black/8 pb-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#141517]">
                      Unidades guardadas
                    </h2>
                    <p className="text-xs text-[#52555C] mt-0.5 font-mono-tabular">
                      {inventory.length} {inventory.length === 1 ? 'unidad' : 'unidades'} en base de datos
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loadingList}
                    onClick={() => void loadInventory()}
                    aria-label="Sincronizar inventario desde Firebase"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Actualizar</span>
                  </button>
                </div>

                {cloudinaryConfig && motosToMigrate.length > 0 && (
                  <div className="bg-[#F8F8F6] border border-black/12 rounded-md p-3.5 space-y-2.5">
                    <p className="text-xs text-[#141517] leading-relaxed">
                      <strong>
                        {motosToMigrate.length}{' '}
                        {motosToMigrate.length === 1 ? 'moto tiene' : 'motos tienen'}
                      </strong>{' '}
                      fotos guardadas en Firebase. Pasalas a Cloudinary en un clic para ahorrar lecturas sin borrar ni volver a cargar nada.
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(migrating) || loadingList}
                      onClick={() => void handleMigratePhotosToCloudinary()}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#141517] hover:bg-[#2A2C30] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                    >
                      <CloudUpload className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {migrating
                          ? `Migrando moto ${migrating.current} de ${migrating.total}...`
                          : 'Migrar fotos a Cloudinary'}
                      </span>
                    </button>
                  </div>
                )}

                {listError && (
                  <div
                    role="alert"
                    className="text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md p-3 space-y-1.5"
                  >
                    <p>{listError}</p>
                    {quotaReached && (
                      <a
                        href={FIREBASE_UPGRADE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block underline font-semibold text-[#C8231C]"
                      >
                        Ver opciones de cuota en Firebase Console
                      </a>
                    )}
                  </div>
                )}

                {loadingList && inventory.length === 0 ? (
                  <p className="text-sm text-[#52555C] py-6 text-center">
                    Cargando inventario...
                  </p>
                ) : inventory.length === 0 ? (
                  <div className="py-6 space-y-4 text-center">
                    <p className="text-sm text-[#52555C] leading-relaxed">
                      Todavía no cargaste motos propias en tu base de datos. Mientras tanto, la web muestra unidades de muestra para que el salón se vea completo. Apenas publiques tu primera moto, tu catálogo real pasa a estar en vivo.
                    </p>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={handleImportSamples}
                      className="px-4 py-2.5 text-xs font-semibold text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                    >
                      {seeding ? 'Importando...' : 'Cargar 5 motos de muestra para editar'}
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-black/8">
                    {inventory.map((moto) => {
                      const title = `${moto.brand} ${moto.model}`;
                      return (
                        <li key={moto.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                          <div className="flex items-start gap-3.5">
                            <div className="w-20 aspect-[4/3] rounded bg-[#ECECE7] overflow-hidden shrink-0">
                              <SafeImage
                                src={moto.photos[0] || ''}
                                alt={title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#141517] truncate">
                                {title}
                              </p>
                              <p className="text-xs font-mono-tabular text-[#52555C] mt-0.5">
                                {moto.year} · {formatKilometers(moto.km, moto.condition)} ·{' '}
                                {formatEngineCc(moto.engineCc)}
                              </p>
                              <p className="text-xs text-[#6B6F76] mt-0.5">
                                {moto.published ? 'Visible en catálogo' : 'Oculta (borrador)'}
                                {countInlinePhotos(moto.photos) > 0
                                  ? ' · Fotos en Firebase'
                                  : moto.photos.length > 0 && moto.photos.every(isCloudinaryUrl)
                                    ? ' · Fotos en Cloudinary'
                                    : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <select
                              aria-label={`Cambiar estado de ${title}`}
                              value={moto.status}
                              onChange={(e) =>
                                handleStatusChange(moto, e.target.value as MotorcycleStatus)
                              }
                              className="h-8 px-2.5 text-xs font-medium bg-[#F8F8F6] border border-black/12 rounded text-[#141517] cursor-pointer"
                            >
                              <option value="disponible">Disponible</option>
                              <option value="reservada">Reservada</option>
                              <option value="vendida">Vendida</option>
                            </select>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditStart(moto)}
                                aria-label={`Editar ${title}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] rounded cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Editar</span>
                              </button>

                              {confirmDeleteId === moto.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(moto)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#C8231C] hover:bg-[#A81B15] rounded cursor-pointer"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 text-xs text-[#52555C] hover:text-[#141517] cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(moto.id)}
                                  aria-label={`Eliminar ${title}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#C8231C] hover:bg-[#FEF2F2] rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Eliminar</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
