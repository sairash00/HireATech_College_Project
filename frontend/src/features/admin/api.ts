import { api } from '../../lib/api'
import type { AccountStatus, ApprovalStatus, Paginated } from '../../types/common'
import type {
  AdminBooking,
  AdminBookingListParams,
  AdminCategory,
  AdminService,
  AdminStats,
  AdminTechnician,
  AdminUser,
  TechnicianListParams,
  UserListParams,
} from './types'

/** The admin endpoints (`/api/admin/*`). */
export const adminApi = {
  stats: () => api.get<{ stats: AdminStats }>('/admin/stats'),

  // Users -------------------------------------------------------------------
  users: (params: UserListParams) =>
    api.get<Paginated<AdminUser>>('/admin/users', { ...params }),

  updateUserStatus: (userId: number, status: AccountStatus) =>
    api.patch<{
      user: Pick<AdminUser, 'user_id' | 'full_name' | 'email' | 'role' | 'account_status'>
    }>(`/admin/users/${userId}/status`, { status }),

  // Technicians -------------------------------------------------------------
  technicians: (params: TechnicianListParams) =>
    api.get<Paginated<AdminTechnician>>('/admin/technicians', { ...params }),

  setApproval: (technicianId: number, status: Exclude<ApprovalStatus, 'pending'>) =>
    api.patch<{
      technician: Pick<
        AdminTechnician,
        'technician_id' | 'approval_status' | 'approved_by' | 'approved_at'
      >
    }>(`/admin/technicians/${technicianId}/approval`, { status }),

  // Categories --------------------------------------------------------------
  categories: () => api.get<{ categories: AdminCategory[] }>('/admin/categories'),

  createCategory: (payload: { category_name: string; description?: string }) =>
    api.post<{ category: AdminCategory }>('/admin/categories', payload),

  updateCategory: (
    categoryId: number,
    payload: { category_name?: string; description?: string; is_active?: boolean },
  ) => api.patch<{ category: AdminCategory }>(`/admin/categories/${categoryId}`, payload),

  /** Soft delete — also deactivates the services inside the category. */
  deleteCategory: (categoryId: number) =>
    api.delete<{ category_id: number; is_active: boolean }>(`/admin/categories/${categoryId}`),

  // Services ----------------------------------------------------------------
  services: (params: { category_id?: number } = {}) =>
    api.get<{ services: AdminService[] }>('/admin/services', { ...params }),

  createService: (payload: {
    category_id: number
    service_name: string
    description?: string
  }) => api.post<{ service: AdminService }>('/admin/services', payload),

  updateService: (
    serviceId: number,
    payload: {
      category_id?: number
      service_name?: string
      description?: string
      is_active?: boolean
    },
  ) => api.patch<{ service: AdminService }>(`/admin/services/${serviceId}`, payload),

  deleteService: (serviceId: number) =>
    api.delete<{ service_id: number; is_active: boolean }>(`/admin/services/${serviceId}`),

  // Bookings ----------------------------------------------------------------
  bookings: (params: AdminBookingListParams) =>
    api.get<Paginated<AdminBooking>>('/admin/bookings', { ...params }),

  /** Admin cancellation always requires a reason (3–500 characters). */
  cancelBooking: (bookingId: number, reason: string) =>
    api.patch<{
      booking: {
        booking_id: number
        status: string
        cancelled_at: string
        cancellation_reason: string
        cancelled_by: string
      }
    }>(`/admin/bookings/${bookingId}/cancel`, { reason }),
}
