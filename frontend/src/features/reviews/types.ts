import type { Paginated } from '../../types/common'

export interface Review {
  review_id: number
  rating: number
  comment: string | null
  created_at: string
  customer_name: string
  service_name: string
}

/** The reviews endpoint adds two metadata keys next to the pagination keys. */
export interface ReviewsPage extends Paginated<Review> {
  average_rating: string
  review_count: number
}
