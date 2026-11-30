import { useEffect, useState } from 'react'
import { isSupabaseConfigured } from './lib/supabase'
import { useAuth } from './hooks/useAuth'
import { playNewOrderSound, useOrders } from './hooks/useOrders'
import { useProducts } from './hooks/useProducts'
import Sidebar from './components/Sidebar'
import DashboardPage from './components/DashboardPage'
import OrdersPage from './components/OrdersPage'
import ProductsPage from './components/ProductsPage'
import OrderDetailsModal from './components/OrderDetailsModal'
import LoginPage from './components/LoginPage'
import NotificationBell from './components/NotificationBell'
import Toast from './components/Toast'
import { subscribeToPush } from './lib/push'
import './App.css'

const pageTitles = {
  dashboard: 'لوحة التحكم',
  products: 'المنتجات',
  orders: 'الطلبات',
}

function ConfigNotice() {
  return (
    <div className="config-notice">
      <div className="config-card">
        <h1>إعداد الاتصال بقاعدة البيانات</h1>
        <p>
          لم يتم العثور على إعدادات Supabase. أنشئ ملف <code>.env</code> في جذر
          المشروع وأضف القيم التالية من لوحة Supabase (Project Settings ← API):
        </p>
        <pre dir="ltr">
          VITE_SUPABASE_URL=...
          {'\n'}VITE_SUPABASE_PUBLISHABLE_KEY=...
        </pre>
        <p className="config-hint">
          يمكنك نسخ الملف من <code>.env.example</code> ثم إعادة تشغيل الخادم.
        </p>
      </div>
    </div>
  )
}

function AuthLoading() {
  return (
    <div className="config-notice">
      <div className="spinner" />
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState(null)

  const { session, loading: authLoading, signIn, signOut } = useAuth()
  const isAuthed = Boolean(session)
  const {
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
  } = useOrders(isAuthed)

  const {
    products,
    loading: productsLoading,
    addProduct,
    updateProduct,
    deleteProduct,
    reload: reloadProducts,
  } = useProducts(isAuthed)

  useEffect(() => {
    if (isAuthed) {
      subscribeToPush().catch(() => {})
    }
  }, [isAuthed])

  if (!isSupabaseConfigured) {
    return <ConfigNotice />
  }

  if (authLoading) {
    return <AuthLoading />
  }

  if (!isAuthed) {
    return <LoginPage onLogin={signIn} />
  }

  const reloadAll = () => {
    reload()
    reloadProducts()
  }

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) ?? null
    : null

  const handleNavigate = (nextPage) => {
    setPage(nextPage)
    setSidebarOpen(false)
  }

  const handleViewOrder = (order) => {
    setSelectedOrderId(order.id)
    setSidebarOpen(false)
  }

  return (
    <div className="app">
      <Sidebar
        page={page}
        onNavigate={handleNavigate}
        pendingCount={stats.pending}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userEmail={session.user?.email}
        onSignOut={signOut}
      />

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="فتح القائمة"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="topbar-title">{pageTitles[page]}</h1>
          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={playNewOrderSound}
              aria-label="تجربة صوت الإشعار"
              title="تجربة صوت الإشعار"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            </button>
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              onOpenOrder={handleViewOrder}
              onMarkRead={markNotificationRead}
              onMarkAllRead={markAllNotificationsRead}
            />
          </div>
        </header>

        <main className="content">
          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
              <button type="button" className="alert-retry" onClick={reloadAll}>
                إعادة المحاولة
              </button>
            </div>
          )}

          {page === 'dashboard' && (
            <DashboardPage
              orders={orders}
              stats={stats}
              loading={loading}
              onNavigate={handleNavigate}
              onViewOrder={handleViewOrder}
            />
          )}
          {page === 'products' && (
            <ProductsPage
              products={products}
              loading={productsLoading}
              addProduct={addProduct}
              updateProduct={updateProduct}
              deleteProduct={deleteProduct}
            />
          )}
          {page === 'orders' && (
            <OrdersPage
              orders={orders}
              loading={loading}
              onViewOrder={handleViewOrder}
            />
          )}
        </main>
      </div>

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onToggleStatus={toggleStatus}
        />
      )}

      <Toast
        toast={toast}
        onView={(order) => {
          dismissToast()
          handleViewOrder(order)
        }}
        onClose={dismissToast}
      />
    </div>
  )
}
