import { api } from '../../lib/api'
import type { ReviewsPage } from './types'

/** The public review list (`/api/reviews/*`). */
export const reviewsApi = {
  forTechnician: (technicianId: number, page = 1, limit = 10) =>
    api.get<ReviewsPage>(`/reviews/technician/${technicianId}`, { page, limit }),
}
