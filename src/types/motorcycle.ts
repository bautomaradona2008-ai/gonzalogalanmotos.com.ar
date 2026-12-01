export type MotorcycleCategory =
  | 'enduro'
  | 'naked'
  | 'touring'
  | 'deportiva'
  | 'scooter'
  | 'cub'
  | 'custom';

export type MotorcycleCondition = '0km' | 'usada';

export type MotorcycleStatus = 'disponible' | 'reservada' | 'vendida';

export interface Motorcycle {
  id: string;
  brand: string;
  model: string;
  year: number;
  km: number;
  engineCc: number;
  category: MotorcycleCategory;
  condition: MotorcycleCondition;
  transmission: string;
  fuel: string;
  color: string;
  description: string;
  photos: string[];
  status: MotorcycleStatus;
  featured: boolean;
  published: boolean;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
  isSeed?: boolean;
}

export interface MotorcycleFormValues {
  brand: string;
  model: string;
  year: string;
  km: string;
  engineCc: string;
  category: MotorcycleCategory;
  condition: MotorcycleCondition;
  transmission: string;
  fuel: string;
  color: string;
  description: string;
  photos: string[];
  status: MotorcycleStatus;
  featured: boolean;
  published: boolean;
}

export type SortOption = 'newest' | 'year_desc' | 'km_asc';

export interface MotorcycleFilterState {
  category: MotorcycleCategory | 'todas';
  condition: MotorcycleCondition | 'todas';
  search: string;
  sortBy: SortOption;
}
