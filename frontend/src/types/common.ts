export type UserRole = 'customer' | 'technician' | 'admin'

export type AccountStatus = 'active' | 'suspended' | 'deactivated'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended'

export type BookingStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'expired'

export type Slot = 'morning' | 'noon' | 'evening' | 'night'

/** Locality from `GET /api/catalog/areas`. */
export interface Area {
  area_id: number
  area_name: string
}

/** Every paginated endpoint returns exactly this shape. */
export interface Paginated<T> {
  items: T[]
  page: number
  limit: number
  total: number
}

/** Where each role lands after logging in. */
export const ROLE_HOME: Record<UserRole, string> = {
  customer: '/dashboard',
  technician: '/technician',
  admin: '/admin',
}
