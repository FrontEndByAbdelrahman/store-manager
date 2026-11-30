import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TABLE = 'products'

export function useProducts(enabled = true) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadProducts = useCallback(async () => {
    if (!supabase || !enabled) return
    const { data, error: fetchError } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setProducts(data ?? [])
    }
    setLoading(false)
  }, [enabled])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    void loadProducts()
  }, [loadProducts])

  useEffect(() => {
    if (!enabled) return
    void Promise.resolve().then(loadProducts)
  }, [loadProducts, enabled])

  const addProduct = useCallback(async (payload) => {
    const { data, error: insertError } = await supabase
      .from(TABLE)
      .insert(payload)
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      return null
    }
    setProducts((prev) => [data, ...prev])
    return data
  }, [])

  const updateProduct = useCallback(async (id, payload) => {
    const { data, error: updateError } = await supabase
      .from(TABLE)
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      setError(updateError.message)
      return null
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? data : p)))
    return data
  }, [])

  const deleteProduct = useCallback(async (id) => {
    const { error: deleteError } = await supabase
      .from(TABLE)
      .delete()
      .eq('id', id)

    if (deleteError) {
      setError(deleteError.message)
      return false
    }
    setProducts((prev) => prev.filter((p) => p.id !== id))
    return true
  }, [])

  return { products, loading, error, addProduct, updateProduct, deleteProduct, reload }
}
