import { api } from '../../lib/api'
import type { Paginated } from '../../types/common'
import type {
  OfferedService,
  ScheduleEntry,
  SchedulePayloadEntry,
  TechnicianBookingItem,
  TechnicianBookingListParams,
  TechnicianCategory,
  TechnicianProfile,
  TechnicianProfileUpdate,
  TechnicianStats,
} from './types'

/** The technician endpoints (`/api/technician/*`). */
export const technicianApi = {
  profile: () => api.get<{ profile: TechnicianProfile }>('/technician/profile'),

  updateProfile: (payload: { bio?: string; visit_charge?: number }) =>
    api.patch<{ profile: TechnicianProfileUpdate }>('/technician/profile', payload),

  /** Replaces the whole category selection (at most 3 categories). */
  setCategories: (categoryIds: number[]) =>
    api.put<{ categories: TechnicianCategory[] }>('/technician/categories', {
      category_ids: categoryIds,
    }),

  services: () => api.get<{ services: OfferedService[] }>('/technician/services'),

  /** Adds (or re-enables) an offering. The service must be in a chosen category. */
  addService: (serviceId: number, price: number) =>
    api.post<{
      service: Pick<OfferedService, 'technician_service_id' | 'service_id' | 'price' | 'is_active'>
    }>('/technician/services', { service_id: serviceId, price }),

  updateService: (
    technicianServiceId: number,
    payload: { price?: number; is_active?: boolean },
  ) =>
    api.patch<{
      service: Pick<OfferedService, 'technician_service_id' | 'service_id' | 'price' | 'is_active'>
    }>(`/technician/services/${technicianServiceId}`, payload),

  /** Deactivates an offering (it is kept for the historical bookings). */
  removeService: (technicianServiceId: number) =>
    api.delete<{ technician_service_id: number; is_active: boolean }>(
      `/technician/services/${technicianServiceId}`,
    ),

  schedule: () => api.get<{ schedule: ScheduleEntry[] }>('/technician/schedule'),

  /** Replaces the whole weekly grid. */
  setSchedule: (schedule: SchedulePayloadEntry[]) =>
    api.put<{ schedule: ScheduleEntry[] }>('/technician/schedule', { schedule }),

  bookings: (params: TechnicianBookingListParams) =>
    api.get<Paginated<TechnicianBookingItem>>('/technician/bookings', { ...params }),

  /** Answer a pending request: `accept` or `reject`. */
  respond: (bookingId: number, action: 'accept' | 'reject') =>
    api.patch<{ booking: { booking_id: number; status: string; responded_at: string } }>(
      `/technician/bookings/${bookingId}/respond`,
      { action },
    ),

  /** Move an accepted job on: `start` or `complete`. */
  updateStatus: (bookingId: number, action: 'start' | 'complete') =>
    api.patch<{ booking: { booking_id: number; status: string } }>(
      `/technician/bookings/${bookingId}/status`,
      { action },
    ),

  /** Cancel an accepted job. */
  cancel: (bookingId: number, reason?: string) =>
    api.patch<{
      booking: {
        booking_id: number
        status: string
        cancelled_at: string
        cancellation_reason: string
        cancelled_by: string
      }
    }>(`/technician/bookings/${bookingId}/cancel`, {
      reason: reason?.trim() || undefined,
    }),

  stats: () => api.get<{ stats: TechnicianStats }>('/technician/stats'),
}
