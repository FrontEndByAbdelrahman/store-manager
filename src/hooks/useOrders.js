import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { parsePrice } from '../lib/format'

const TABLE = 'users'
const NOTIFICATIONS_LIMIT = 30

const SOUND_FILES = [
  '/sounds/new-order.mp3',
  '/sounds/new-order.ogg',
  '/sounds/new-order.wav',
]
const BEEP_MELODY = [660, 880]

let audioCtx = null
let notificationAudio = null
let lastSoundSrc = null

function getNotificationAudio() {
  notificationAudio ??= new Audio()
  notificationAudio.preload = 'auto'
  return notificationAudio
}

async function playCustomSound() {
  const audio = getNotificationAudio()
  for (const src of SOUND_FILES) {
    try {
      if (lastSoundSrc !== src) {
        audio.src = src
        audio.load()
        lastSoundSrc = src
      }
      audio.volume = 0.6
      audio.currentTime = 0
      await audio.play()
      return true
    } catch {
      // الملف مش موجود — جرب اللي بعده
    }
  }
  return false
}

function playBeep() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    audioCtx ??= new AudioContextClass()
    if (audioCtx.state === 'suspended') void audioCtx.resume()

    const now = audioCtx.currentTime
    BEEP_MELODY.forEach((freq, i) => {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = now + i * 0.12
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25)
      osc.start(start)
      osc.stop(start + 0.3)
    })
  } catch {
    // صوت التنبيه غير متاح — نتجاهل بهدوء
  }
}

function playNewOrderSound() {
  try {
    navigator.vibrate?.([120, 60, 120])
  } catch {
    // الاهتزاز غير مدعوم
  }
  void (async () => {
    if (!(await playCustomSound())) {
      playBeep()
    }
  })()
}

function notifyBrowser(order) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return
  }
  try {
    const notification = new Notification('طلب جديد', {
      body: `${order?.['full-name'] ?? 'عميل جديد'} — ${order?.['total-price'] ?? ''}`,
      icon: '/favicon.svg',
      tag: order?.id,
    })
    notification.onclick = () => window.focus()
  } catch {
    // إشعارات المتصفح غير متاحة
  }
}

export function useOrders(enabled = true) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [notifications, setNotifications] = useState([])
  const toastTimer = useRef(null)

  useEffect(() => {
    try {
      const audio = getNotificationAudio()
      audio.src = SOUND_FILES[0]
      audio.load()
      lastSoundSrc = SOUND_FILES[0]
    } catch {
      // التجهيز المسبق اختياري
    }

    const unlockMedia = () => {
      void audioCtx?.resume()
      try {
        const audio = getNotificationAudio()
        audio.volume = 0
        void audio
          .play()
          .then(() => {
            audio.pause()
            audio.currentTime = 0
            audio.volume = 0.6
          })
          .catch(() => {})
      } catch {
        // تجاهل
      }
    }
    window.addEventListener('pointerdown', unlockMedia)
    window.addEventListener('touchstart', unlockMedia)
    window.addEventListener('keydown', unlockMedia)
    return () => {
      window.removeEventListener('pointerdown', unlockMedia)
      window.removeEventListener('touchstart', unlockMedia)
      window.removeEventListener('keydown', unlockMedia)
    }
  }, [])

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
          setNotifications((prev) =>
            [
              {
                key: `${order.id}-${Date.now()}`,
                order,
                read: false,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ].slice(0, NOTIFICATIONS_LIMIT),
          )
          showToast(order)
          playNewOrderSound()
          notifyBrowser(order)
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

  const markNotificationRead = useCallback((key) => {
    setNotifications((prev) =>
      prev.map((n) => (n.key === key ? { ...n, read: true } : n)),
    )
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const unreadCount = notifications.filter((n) => !n.read).length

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
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    toggleStatus,
    reload,
  }
}
