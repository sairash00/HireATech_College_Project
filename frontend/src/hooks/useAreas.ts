import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Area } from '../types/common'

let cache: Area[] | null = null

/**
 * The active Birtamod localities. The list never changes while the app runs,
 * so it is fetched once and cached.
 */
export function useAreas() {
  const [areas, setAreas] = useState<Area[]>(cache ?? [])
  const [loading, setLoading] = useState(cache === null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (cache) return
    let active = true

    api
      .get<{ areas: Area[] }>('/catalog/areas')
      .then(({ data }) => {
        if (!active || !data) return
        cache = data.areas
        setAreas(data.areas)
      })
      .catch(() => {
        if (active) setError('Could not load the area list. Please refresh the page.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return { areas, loading, error }
}
