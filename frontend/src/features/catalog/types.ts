import type { Area, Paginated, Slot } from '../../types/common'

export interface CatalogCategory {
  category_id: number
  category_name: string
  description: string | null
  /** The public endpoint returns this as a string (PostgreSQL COUNT without a cast). */
  service_count: string | number
}

export interface CatalogService {
  service_id: number
  category_id: number
  service_name: string
  description: string | null
}

export type MatchVia = 'technician' | 'service' | 'category' | 'alias'

/** One row of `GET /api/catalog/technicians`. */
export interface TechnicianSearchItem {
  technician_id: number
  full_name: string
  area_id: number | null
  area_name: string | null
  bio: string | null
  visit_charge: string | null
  average_rating: string | null
  review_count: string | number
  match_rank: number | null
  /** The SQL returns a float here, so it arrives as a number. */
  match_score: string | number | null
  matched_via: MatchVia | null
  matched_label: string | null
  matched_service: string | null
}

export interface TechnicianCategory {
  category_id: number
  category_name: string
}

export interface TechnicianService {
  technician_service_id: number
  service_id: number
  service_name: string
  category_id: number
  category_name: string
  price: string
}

export interface ScheduleEntry {
  schedule_id: number
  day_of_week: number
  slot: Slot
  is_available: boolean
}

/** `GET /api/catalog/technicians/:technicianId`. */
export interface TechnicianProfile {
  technician_id: number
  full_name: string
  area_id: number | null
  area_name: string | null
  bio: string | null
  visit_charge: string | null
  approval_status: string
  average_rating: string | null
  review_count: string | number
  categories: TechnicianCategory[]
  services: TechnicianService[]
  schedule: ScheduleEntry[]
}

export interface TechnicianSearchParams {
  q?: string
  category_id?: number
  service_id?: number
  area_id?: number
  min_price?: number
  max_price?: number
  page?: number
  limit?: number
}

export type { Area, Paginated }
