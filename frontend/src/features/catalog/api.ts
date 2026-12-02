import { api } from '../../lib/api'
import type { Paginated } from '../../types/common'
import type {
  CatalogCategory,
  CatalogService,
  TechnicianProfile,
  TechnicianSearchItem,
  TechnicianSearchParams,
} from './types'

/** The public catalog endpoints (`/api/catalog/*`). */
export const catalogApi = {
  areas: () => api.get<{ areas: { area_id: number; area_name: string }[] }>('/catalog/areas'),

  categories: () => api.get<{ categories: CatalogCategory[] }>('/catalog/categories'),

  servicesByCategory: (categoryId: number) =>
    api.get<{ services: CatalogService[] }>(`/catalog/categories/${categoryId}/services`),

  /** Ranked search — `q` is fuzzy (exact → alias → keyword → phonetic → typo). */
  technicians: (params: TechnicianSearchParams) =>
    api.get<Paginated<TechnicianSearchItem>>('/catalog/technicians', {
      ...params,
    }),

  technician: (technicianId: number) =>
    api.get<{ technician: TechnicianProfile }>(`/catalog/technicians/${technicianId}`),
}
