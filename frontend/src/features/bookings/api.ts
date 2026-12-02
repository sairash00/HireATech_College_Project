import { api } from '../../lib/api'
import type { Paginated } from '../../types/common'
import type {
  BookingDetail,
  BookingListItem,
  BookingListParams,
  CancelBookingResult,
  CreatedReview,
  CreateBookingPayload,
} from './types'

/** The customer booking endpoints (`/api/bookings/*`). */
export const bookingsApi = {
  create: (payload: CreateBookingPayload) =>
    api.post<{ booking: BookingDetail }>('/bookings', payload),

  list: (params: BookingListParams) =>
    api.get<Paginated<BookingListItem>>('/bookings', { ...params }),

  detail: (bookingId: number) =>
    api.get<{ booking: BookingDetail }>(`/bookings/${bookingId}`),

  /** Only a `pending` or `accepted` booking can be cancelled by the customer. */
  cancel: (bookingId: number, reason?: string) =>
    api.patch<{ booking: CancelBookingResult }>(`/bookings/${bookingId}/cancel`, {
      reason: reason?.trim() || undefined,
    }),

  /** Only a `completed` booking can be reviewed, and only once. */
  review: (bookingId: number, payload: { rating: number; comment?: string }) =>
    api.post<{ review: CreatedReview }>(`/bookings/${bookingId}/review`, {
      rating: payload.rating,
      comment: payload.comment?.trim() || undefined,
    }),
}
