import type { BookingStatus, Paginated, Slot } from '../../types/common'

export interface BookingHistoryEntry {
  old_status: string | null
  new_status: string
  reason: string | null
  changed_at: string
}

/** One row of `GET /api/bookings` (the list is a smaller shape than the detail). */
export interface BookingListItem {
  booking_id: number
  status: BookingStatus
  /** A calendar day, always `YYYY-MM-DD` (the API renders the DATE column). */
  booking_date: string
  slot: Slot
  service_price_snapshot: string
  visit_charge_snapshot: string
  estimated_total: string
  created_at: string
  expires_at: string
  cancelled_at: string | null
  cancelled_by: string | null
  cancellation_reason: string | null
  technician_id: number
  technician_name: string
  /** `null` until the booking is accepted — the gate lives in the SQL query. */
  technician_phone: string | null
  technician_landmark: string | null
  service_name: string
  category_name: string
  review_id: number | null
}

/** `GET /api/bookings/:bookingId` — the list fields plus the notes and history. */
export interface BookingDetail extends BookingListItem {
  customer_note: string | null
  responded_at: string | null
  started_at: string | null
  completed_at: string | null
  area_name: string | null
  history: BookingHistoryEntry[]
}

export interface CreateBookingPayload {
  technician_service_id: number
  booking_date: string
  slot: Slot
  customer_note?: string
}

export interface CancelBookingResult {
  booking_id: number
  status: string
  cancelled_at: string
  cancellation_reason: string
  cancelled_by: string
}

export interface CreatedReview {
  review_id: number
  booking_id: number
  rating: number
  comment: string | null
  created_at: string
}

export interface BookingListParams {
  status?: BookingStatus
  page?: number
  limit?: number
}

export type { Paginated }
