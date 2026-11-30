import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

webpush.setVapidDetails(
  'mailto:admin@store-manager.local',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY,
)

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  let payload: { table?: string; type?: string; record?: Record<string, unknown> }
  try {
    payload = await req.json()
  } catch {
    return new Response('Bad request', { status: 400 })
  }

  if (payload.table !== 'users' || payload.type !== 'INSERT' || !payload.record) {
    return new Response('Ignored', { status: 200 })
  }

  const order = payload.record
  const customerName = (order['full-name'] as string) || 'عميل جديد'
  const totalPrice = (order['total-price'] as string) || ''

  const { data: subscriptions, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')

  if (error || !subscriptions?.length) {
    return new Response('No subscriptions', { status: 200 })
  }

  const pushPayload = JSON.stringify({
    title: 'طلب جديد',
    body: `${customerName}${totalPrice ? ` — ${totalPrice}` : ''}`,
    tag: `order-${order.id}`,
  })

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          pushPayload,
        )
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', sub.id)
        }
      }
    }),
  )

  return new Response('OK', { status: 200 })
})
