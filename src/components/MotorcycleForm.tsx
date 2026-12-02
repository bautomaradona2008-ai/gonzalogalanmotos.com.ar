import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Star, Trash2, Upload } from 'lucide-react';
import type {
  MotorcycleCategory,
  MotorcycleCondition,
  MotorcycleFormValues,
  MotorcycleStatus,
} from '../types/motorcycle';
import {
  BLUEPRINT_LIMITS,
  CATEGORY_OPTIONS,
  STATUS_LABELS,
  validateMotorcycleForm,
  WHATSAPP_DISPLAY,
} from '../utils/motorcycles';
import { processOrUploadPhoto } from '../utils/imageCompression';
import { getCloudinaryConfig, isCloudinaryUrl } from '../utils/cloudinary';
import { SafeImage } from './SafeImage';

interface MotorcycleFormProps {
  values: MotorcycleFormValues;
  editingId: string | null;
  submitting: boolean;
  submitError: string | null;
  onChange: (next: MotorcycleFormValues) => void;
  onSubmit: (values: MotorcycleFormValues) => Promise<void>;
  onCancelEdit: () => void;
}

export function MotorcycleForm({
  values,
  editingId,
  submitting,
  submitError,
  onChange,
  onSubmit,
  onCancelEdit,
}: MotorcycleFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const hasCloudinary = Boolean(getCloudinaryConfig());
  const allPhotosInCloudinary =
    values.photos.length > 0 && values.photos.every((photo) => isCloudinaryUrl(photo));

  const updateField = <K extends keyof MotorcycleFormValues>(
    field: K,
    value: MotorcycleFormValues[K],
  ) => {
    const next = { ...values, [field]: value };
    if (field === 'condition' && value === '0km') {
      next.km = '0';
    }
    onChange(next);
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    setPhotoError(null);
    const remainingSlots = BLUEPRINT_LIMITS.photosMax - values.photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`Ya alcanzaste el máximo de ${BLUEPRINT_LIMITS.photosMax} fotos por moto.`);
      event.target.value = '';
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    setProcessingPhotos(true);
    try {
      const uploaded: string[] = [];
      for (const file of toProcess) {
        const photoUrl = await processOrUploadPhoto(file);
        uploaded.push(photoUrl);
      }
      updateField('photos', [...values.photos, ...uploaded]);
      if (files.length > remainingSlots) {
        setPhotoError(
          `Se agregaron ${remainingSlots} fotos (límite de ${BLUEPRINT_LIMITS.photosMax} fotos por unidad).`,
        );
      }
    } catch (error) {
      setPhotoError(
        error instanceof Error
          ? error.message
          : 'No pudimos procesar la imagen seleccionada.',
      );
    } finally {
      setProcessingPhotos(false);
      event.target.value = '';
    }
  };

  const removePhoto = (index: number) => {
    const next = values.photos.filter((_, i) => i !== index);
    updateField('photos', next);
  };

  const setCoverPhoto = (index: number) => {
    if (index === 0) return;
    const target = values.photos[index];
    const rest = values.photos.filter((_, i) => i !== index);
    updateField('photos', [target, ...rest]);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateMotorcycleForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }
    await onSubmit(values);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-black/10 rounded-lg p-6 sm:p-7 space-y-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-black/8 pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141517]">
            {editingId ? 'Editar moto publicada' : 'Cargar nueva moto'}
          </h2>
          <p className="text-xs sm:text-sm text-[#52555C] mt-1">
            Subí fotos y completá la ficha técnica. Los precios no se muestran: el botón «Consultar precio» deriva directo a {WHATSAPP_DISPLAY}.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-3 py-1.5 text-xs font-semibold text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancelar edición
          </button>
        )}
      </div>

      {/* Photo Upload Zone */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-[#141517]">
            Fotos de la moto ({values.photos.length}/{BLUEPRINT_LIMITS.photosMax})
          </label>
          <span className="text-xs text-[#6B6F76]">
            La primera foto será la portada
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="sr-only"
          id="moto-photo-upload"
        />

        <button
          type="button"
          disabled={processingPhotos || values.photos.length >= BLUEPRINT_LIMITS.photosMax}
          onClick={() => fileInputRef.current?.click()}
          className="w-full border border-dashed border-black/25 hover:border-[#141517] bg-[#F8F8F6] hover:bg-[#F1F1EE] disabled:opacity-50 rounded-lg p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
        >
          {processingPhotos ? (
            <>
              <Upload className="w-5 h-5 text-[#C8231C] animate-bounce" aria-hidden="true" />
              <span className="text-sm font-medium text-[#141517]">
                {hasCloudinary ? 'Subiendo fotos a Cloudinary...' : 'Optimizando fotos...'}
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="w-6 h-6 text-[#52555C]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#141517]">
                Elegir fotos desde el celular o la computadora
              </span>
              <span className="text-xs text-[#6B6F76]">
                JPG, PNG o WebP · Hasta {BLUEPRINT_LIMITS.photosMax} fotos por unidad
              </span>
            </>
          )}
        </button>

        {allPhotosInCloudinary && (
          <p className="text-xs font-medium text-[#065F46]">
            {values.photos.length === 1
              ? 'Foto guardada en Cloudinary.'
              : 'Fotos guardadas en Cloudinary.'}
          </p>
        )}

        {photoError && (
          <p role="alert" className="text-xs font-medium text-[#C8231C]">
            {photoError}
          </p>
        )}
        {errors.photos && (
          <p role="alert" className="text-xs font-medium text-[#C8231C]">
            {errors.photos}
          </p>
        )}

        {values.photos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {values.photos.map((photo, index) => (
              <div
                key={`upload-preview-${index}`}
                className="relative group rounded-md overflow-hidden border border-black/10 bg-[#ECECE7]"
              >
                <div className="aspect-[4/3]">
                  <SafeImage
                    src={photo}
                    alt={`Vista previa foto ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-1.5 bg-white border-t border-black/8 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setCoverPhoto(index)}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded cursor-pointer ${
                      index === 0
                        ? 'text-[#C8231C] font-semibold'
                        : 'text-[#52555C] hover:text-[#141517]'
                    }`}
                  >
                    <Star className="w-3 h-3" aria-hidden="true" />
                    <span>{index === 0 ? 'Portada' : 'Hacer portada'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label={`Quitar foto ${index + 1}`}
                    className="p-1 text-[#52555C] hover:text-[#C8231C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Identity Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="field-brand" className="block text-sm font-medium text-[#141517]">
            Marca *
          </label>
          <input
            id="field-brand"
            type="text"
            value={values.brand}
            maxLength={BLUEPRINT_LIMITS.brandMax}
            onChange={(e) => updateField('brand', e.target.value)}
            placeholder="Ej. Honda, Yamaha, Benelli"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.brand && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.brand}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-model" className="block text-sm font-medium text-[#141517]">
            Modelo *
          </label>
          <input
            id="field-model"
            type="text"
            value={values.model}
            maxLength={BLUEPRINT_LIMITS.modelMax}
            onChange={(e) => updateField('model', e.target.value)}
            placeholder="Ej. XR 250 Tornado, MT-03 ABS"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.model && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.model}
            </p>
          )}
        </div>
      </div>

      {/* Numeric Technical Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="field-year" className="block text-sm font-medium text-[#141517]">
            Año *
          </label>
          <input
            id="field-year"
            type="number"
            min={BLUEPRINT_LIMITS.yearMin}
            max={BLUEPRINT_LIMITS.yearMax}
            value={values.year}
            onChange={(e) => updateField('year', e.target.value)}
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm font-mono-tabular text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.year && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.year}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-km" className="block text-sm font-medium text-[#141517]">
            Kilómetros *
          </label>
          <input
            id="field-km"
            type="number"
            min={0}
            max={BLUEPRINT_LIMITS.kmMax}
            value={values.km}
            onChange={(e) => updateField('km', e.target.value)}
            placeholder="Ej. 4500"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm font-mono-tabular text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.km && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.km}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-cc" className="block text-sm font-medium text-[#141517]">
            Cilindrada (cc) *
          </label>
          <input
            id="field-cc"
            type="number"
            min={BLUEPRINT_LIMITS.ccMin}
            max={BLUEPRINT_LIMITS.ccMax}
            value={values.engineCc}
            onChange={(e) => updateField('engineCc', e.target.value)}
            placeholder="Ej. 250"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm font-mono-tabular text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.engineCc && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.engineCc}
            </p>
          )}
        </div>
      </div>

      {/* Classification & Condition */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="field-category" className="block text-sm font-medium text-[#141517]">
            Categoría
          </label>
          <select
            id="field-category"
            value={values.category}
            onChange={(e) => updateField('category', e.target.value as MotorcycleCategory)}
            className="w-full h-11 px-3 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-condition" className="block text-sm font-medium text-[#141517]">
            Condición
          </label>
          <select
            id="field-condition"
            value={values.condition}
            onChange={(e) => updateField('condition', e.target.value as MotorcycleCondition)}
            className="w-full h-11 px-3 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          >
            <option value="usada">Usada seleccionada</option>
            <option value="0km">0 km</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-status" className="block text-sm font-medium text-[#141517]">
            Estado en salón
          </label>
          <select
            id="field-status"
            value={values.status}
            onChange={(e) => updateField('status', e.target.value as MotorcycleStatus)}
            className="w-full h-11 px-3 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          >
            {(['disponible', 'reservada', 'vendida'] as const).map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mechanical Details */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="field-transmission" className="block text-sm font-medium text-[#141517]">
            Transmisión *
          </label>
          <input
            id="field-transmission"
            type="text"
            value={values.transmission}
            maxLength={BLUEPRINT_LIMITS.transmissionMax}
            onChange={(e) => updateField('transmission', e.target.value)}
            placeholder="Manual 6 velocidades"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.transmission && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.transmission}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-fuel" className="block text-sm font-medium text-[#141517]">
            Combustible *
          </label>
          <input
            id="field-fuel"
            type="text"
            value={values.fuel}
            maxLength={BLUEPRINT_LIMITS.fuelMax}
            onChange={(e) => updateField('fuel', e.target.value)}
            placeholder="Nafta"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.fuel && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.fuel}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="field-color" className="block text-sm font-medium text-[#141517]">
            Color *
          </label>
          <input
            id="field-color"
            type="text"
            value={values.color}
            maxLength={BLUEPRINT_LIMITS.colorMax}
            onChange={(e) => updateField('color', e.target.value)}
            placeholder="Ej. Rojo / Blanco"
            className="w-full h-11 px-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517]"
          />
          {errors.color && (
            <p role="alert" className="text-xs font-medium text-[#C8231C]">
              {errors.color}
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="field-description" className="block text-sm font-medium text-[#141517]">
            Descripción y equipamiento
          </label>
          <span className="text-xs font-mono-tabular text-[#6B6F76]">
            {values.description.length}/{BLUEPRINT_LIMITS.descriptionMax}
          </span>
        </div>
        <textarea
          id="field-description"
          rows={4}
          value={values.description}
          maxLength={BLUEPRINT_LIMITS.descriptionMax}
          onChange={(e) => updateField('description', e.target.value)}
          placeholder="Contá estado de cubiertas, service, accesorios incluidos, documentación, si es única mano..."
          className="w-full p-3.5 bg-white border border-black/15 rounded-md text-sm text-[#141517] focus:outline-none focus:border-[#141517] resize-y"
        />
        {errors.description && (
          <p role="alert" className="text-xs font-medium text-[#C8231C]">
            {errors.description}
          </p>
        )}
      </div>

      {/* Visibility toggles */}
      <div className="flex flex-col sm:flex-row gap-4 pt-1">
        <label className="inline-flex items-center gap-2.5 text-sm text-[#141517] cursor-pointer">
          <input
            type="checkbox"
            checked={values.published}
            onChange={(e) => updateField('published', e.target.checked)}
            className="w-4 h-4 accent-[#141517]"
          />
          <span>Publicada y visible en el catálogo</span>
        </label>

        <label className="inline-flex items-center gap-2.5 text-sm text-[#141517] cursor-pointer">
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(e) => updateField('featured', e.target.checked)}
            className="w-4 h-4 accent-[#C8231C]"
          />
          <span>Destacar al principio</span>
        </label>
      </div>

      {submitError && (
        <p role="alert" className="text-sm font-medium text-[#C8231C] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-4 py-3">
          {submitError}
        </p>
      )}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting || processingPhotos}
          className="px-6 py-3 text-sm font-semibold text-white bg-[#C8231C] hover:bg-[#A81B15] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
        >
          {submitting
            ? 'Guardando...'
            : editingId
              ? 'Guardar cambios'
              : 'Publicar moto en catálogo'}
        </button>

        {editingId && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-3 text-sm font-medium text-[#141517] bg-[#F1F1EE] hover:bg-[#E4E4DE] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
