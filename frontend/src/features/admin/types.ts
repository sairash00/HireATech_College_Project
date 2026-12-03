import type {
  AccountStatus,
  ApprovalStatus,
  BookingStatus,
  Paginated,
  Slot,
  UserRole,
} from '../../types/common'

/** One row of `GET /api/admin/users`. */
export interface AdminUser {
  user_id: number
  full_name: string
  email: string
  phone: string | null
  landmark: string | null
  role: UserRole
  area_id: number | null
  area_name: string | null
  account_status: AccountStatus
  email_verified_at: string | null
  created_at: string
  /** Only present for technicians. */
  approval_status: ApprovalStatus | null
}

/** One row of `GET /api/admin/technicians`. */
export interface AdminTechnician {
  technician_id: number
  full_name: string
  email: string
  phone: string | null
  area_id: number | null
  area_name: string | null
  account_status: AccountStatus
  bio: string | null
  visit_charge: string | null
  approval_status: ApprovalStatus
  approved_by: number | null
  approved_at: string | null
  created_at: string
  service_count: number
  completed_jobs: number
}

/** One row of `GET /api/admin/categories`. */
export interface AdminCategory {
  category_id: number
  category_name: string
  description: string | null
  is_active: boolean
  created_at: string
  service_count: number
  active_service_count: number
}

/** One row of `GET /api/admin/services`. */
export interface AdminService {
  service_id: number
  category_id: number
  category_name: string
  service_name: string
  description: string | null
  is_active: boolean
  created_at: string
}

/** One row of `GET /api/admin/bookings`. */
export interface AdminBooking {
  booking_id: number
  status: BookingStatus
  booking_date: string
  slot: Slot
  estimated_total: string
  created_at: string
  expires_at: string
  cancellation_reason: string | null
  cancelled_by: string | null
  cancelled_at: string | null
  customer_id: number
  customer_name: string
  technician_id: number
  technician_name: string
  service_name: string
  category_name: string
}

/** `GET /api/admin/stats`. */
export interface AdminStats {
  users_by_role: Partial<Record<UserRole, number>>
  technicians_by_status: Partial<Record<ApprovalStatus, number>>
  bookings_by_status: Partial<Record<BookingStatus, number>>
  reviews: { review_count: number; average_rating: string }
  completed: { completed_jobs: number; completed_value: string }
}

export interface UserListParams {
  role?: UserRole
  status?: AccountStatus
  q?: string
  page?: number
  limit?: number
}

export interface TechnicianListParams {
  approval_status?: ApprovalStatus
  q?: string
  page?: number
  limit?: number
}

export interface AdminBookingListParams {
  status?: BookingStatus
  technician_id?: number
  customer_id?: number
  from?: string
  to?: string
  page?: number
  limit?: number
}

export type { Paginated }
