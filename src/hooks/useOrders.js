import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { parsePrice } from '../lib/format'

const TABLE = 'users'

export function useOrders(enabled = true) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const showToast = useCallback((order) => {
    setToast({ key: Date.now(), order })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 6000)
  }, [])

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const loadOrders = useCallback(async () => {
    if (!supabase || !enabled) return
    const { data, error: fetchError } = await supabase
      .from(TABLE)
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setOrders(data ?? [])
    }
    setLoading(false)
  }, [enabled])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    void loadOrders()
  }, [loadOrders])

  useEffect(() => {
    if (!enabled) return
    void Promise.resolve().then(loadOrders)
  }, [loadOrders, enabled])

  useEffect(() => {
    if (!supabase || !enabled) return undefined

    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: TABLE },
        (payload) => {
          const order = payload.new
          setOrders((prev) =>
            prev.some((o) => o.id === order.id) ? prev : [order, ...prev],
          )
          showToast(order)
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: TABLE },
        (payload) => {
          const updated = payload.new
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)),
          )
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [showToast, enabled])

  const toggleStatus = useCallback(async (order) => {
    const nextStatus = order.status === 'completed' ? 'pending' : 'completed'
    const previousStatus = order.status

    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o)),
    )

    const { error: updateError } = await supabase
      .from(TABLE)
      .update({ status: nextStatus })
      .eq('id', order.id)

    if (updateError) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status: previousStatus } : o,
        ),
      )
      setError(updateError.message)
      return false
    }
    return true
  }, [])

  const stats = useMemo(() => {
    const completed = orders.filter((o) => o.status === 'completed')
    const pending = orders.filter((o) => o.status === 'pending')
    return {
      total: orders.length,
      completed: completed.length,
      pending: pending.length,
      completedValue: completed.reduce(
        (sum, o) => sum + parsePrice(o['total-price']),
        0,
      ),
    }
  }, [orders])

  return {
    orders,
    stats,
    loading,
    error,
    toast,
    dismissToast,
    toggleStatus,
    reload,
  }
}
