import type { BookingStatus, Paginated, Slot } from '../../types/common'

/** `GET /api/technician/profile` — the technician's own dashboard profile. */
export interface TechnicianProfile {
  user_id: number
  full_name: string
  email: string
  phone: string | null
  area_id: number | null
  area_name: string | null
  bio: string | null
  visit_charge: string | null
  approval_status: string
  approved_at: string | null
  average_rating: string | null
  review_count: number
  categories: TechnicianCategory[]
  services: OfferedService[]
  schedule: ScheduleEntry[]
}

/** The response of `PATCH /api/technician/profile`. */
export interface TechnicianProfileUpdate {
  technician_id: number
  bio: string | null
  visit_charge: string | null
  approval_status: string
}

export interface TechnicianCategory {
  category_id: number
  category_name: string
}

/** One offered service (`GET /api/technician/services`). */
export interface OfferedService {
  technician_service_id: number
  service_id: number
  service_name: string
  category_id: number
  category_name: string
  price: string
  is_active: boolean
}

export interface ScheduleEntry {
  schedule_id: number
  day_of_week: number
  slot: Slot
  is_available: boolean
}

/** The payload of `PUT /api/technician/schedule` — the whole grid is replaced. */
export interface SchedulePayloadEntry {
  day_of_week: number
  slot: Slot
  is_available: boolean
}

/** `GET /api/technician/bookings` — one row per job. */
export interface TechnicianBookingItem {
  booking_id: number
  status: BookingStatus
  booking_date: string
  slot: Slot
  service_price_snapshot: string
  visit_charge_snapshot: string
  estimated_total: string
  customer_note: string | null
  created_at: string
  expires_at: string
  responded_at: string | null
  started_at: string | null
  completed_at: string | null
  cancelled_at: string | null
  cancelled_by: string | null
  cancellation_reason: string | null
  customer_id: number
  customer_name: string
  /** `null` until the job is accepted — the gate is in the SQL query. */
  customer_phone: string | null
  customer_landmark: string | null
  service_name: string
  category_name: string
  review_id: number | null
}

/** `GET /api/technician/stats`. */
export interface TechnicianStats {
  pending_requests: number
  active_jobs: number
  completed_jobs: number
  review_count: number
  average_rating: string | null
}

export interface TechnicianBookingListParams {
  status?: BookingStatus
  page?: number
  limit?: number
}

export type { Paginated }
