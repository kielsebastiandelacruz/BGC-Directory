import { useEffect, useState } from 'react'
import { friendlyError } from '../lib/helpers'

// Loads data for a page: const { data, error, loading } = useData(loadCompany, id)
// It loads again when the second value changes. While it loads again, the old
// data stays on screen so the page does not blink.
export function useData(loader, value = '') {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const data = await loader(value)
        if (!ignore) setResult({ value, data, error: '' })
      } catch (error) {
        if (!ignore) setResult({ value, data: undefined, error: friendlyError(error) })
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [loader, value])

  return {
    data: result?.data,
    error: result?.error ?? '',
    loading: result?.value !== value,
  }
}
