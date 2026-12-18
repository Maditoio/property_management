'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { useState, useEffect, useRef } from 'react'
import {
  Menu,
  X,
  Bell,
  BarChart3,
  Target,
  TrendingUp,
  CheckCircle,
  Key,
  Settings,
  Home,
  Building,
  Users,
  CreditCard,
  DollarSign,
  FileText,
  LogOut,
} from 'lucide-react'

interface Notification {
  id: string
  type: string
  message: string
  createdAt: string
}

export default function Navigation() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session } = useSession()
  const [signingOut, setSigningOut] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [isMounted, setIsMounted] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)

  const userRole = (session?.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' } | undefined)?.role
  const isAdmin = userRole === 'SUPER_ADMIN'
  const isLandlord = userRole === 'LANDLORD'

  // Load sidebar state from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sidebarOpen')
    if (saved !== null) {
      setSidebarOpen(saved === 'true')
    }
    setIsMounted(true)
  }, [])

  // Save sidebar state to localStorage
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('sidebarOpen', sidebarOpen.toString())
    }
  }, [sidebarOpen, isMounted])

  // Apply body class when sidebar state changes
  useEffect(() => {
    if (sidebarOpen) {
      document.body.classList.add('sidebar-open')
    } else {
      document.body.classList.remove('sidebar-open')
    }
  }, [sidebarOpen])

  const iconMap = {
    'admin-dashboard': <BarChart3 size={20} />,
    'tenant-scores': <Target size={20} />,
    'analytics': <TrendingUp size={20} />,
    'verification': <CheckCircle size={20} />,
    'api-keys': <Key size={20} />,
    'settings': <Settings size={20} />,
    'dashboard': <Home size={20} />,
    'properties': <Building size={20} />,
    'tenants': <Users size={20} />,
    'payments': <CreditCard size={20} />,
    'invoices': <FileText size={20} />,
    'expenses': <DollarSign size={20} />,
    'reports': <FileText size={20} />,
  }

  const getIcon = (label: string) => {
    const key = label.toLowerCase().replace(/\s+/g, '-')
    return iconMap[key as keyof typeof iconMap] || null
  }

  const navItems = isAdmin
    ? [
        { href: '/admin/dashboard', label: 'Admin Dashboard' },
        { href: '/admin/tenant-scores', label: 'Tenant Scores' },
        { href: '/admin/analytics', label: 'Analytics' },
        { href: '/verification', label: 'Verification' },
        { href: '/admin/api-keys', label: 'API Keys' },
        { href: '/admin/settings', label: 'Settings' },
      ]
    : [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/properties', label: 'Properties' },
        { href: '/tenants', label: 'Tenants' },
        { href: '/payments', label: 'Payments' },
        { href: '/invoices', label: 'Invoices' },
        { href: '/expenses', label: 'Expenses' },
        { href: '/reports', label: 'Reports' },
        ...(isLandlord
          ? [
              { href: '/verification', label: 'Verification' },
              { href: '/admin/tenant-scores', label: 'Tenant Scores' },
              { href: '/admin/analytics', label: 'Analytics' },
            ]
          : []),
      ]

  useEffect(() => {
    if (session?.user) {
      fetchNotifications()
    }
  }, [session])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
    }

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showNotifications])

  const fetchNotifications = async () => {
    setLoadingNotifications(true)
    try {
      const res = await fetch('/api/notifications?type=late_payment')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data)
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoadingNotifications(false)
    }
  }

  const deleteNotification = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications?id=${id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setNotifications(notifications.filter(n => n.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }

  const latePaymentNotifications = notifications.filter(n => n.type === 'late_payment')

  if (!session) return null

  return (
    <>
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 h-16 gradient-primary shadow-lg z-50">
        <div className="h-full px-4 flex items-center justify-between">
          {/* Left: Logo + Sidebar Toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-white hover:bg-white/10 rounded-lg transition-all"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <Link 
              href={isAdmin ? '/admin/dashboard' : '/dashboard'} 
              className="text-2xl font-bold text-white tracking-tight hover:scale-105 transition-transform"
            >
              KinQuest
            </Link>
          </div>

          {/* Right: Notifications + Profile + Sign Out */}
          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              >
                <Bell size={20} />
                {latePaymentNotifications.length > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {latePaymentNotifications.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="fixed right-4 top-20 w-96 bg-white rounded-lg shadow-2xl z-[9999] max-h-96 overflow-y-auto">
                  <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-red-50 to-pink-50">
                    <h3 className="font-bold text-gray-900">Late Payment Alerts</h3>
                    <p className="text-sm text-gray-600">{latePaymentNotifications.length} notification{latePaymentNotifications.length !== 1 ? 's' : ''}</p>
                  </div>
                  
                  {loadingNotifications ? (
                    <div className="p-8 text-center text-gray-500">Loading...</div>
                  ) : latePaymentNotifications.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>All caught up!</p>
                      <p className="text-sm">No late payments</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {latePaymentNotifications.map((notification) => {
                        const data = JSON.parse(notification.message)
                        return (
                          <div key={notification.id} className="p-4 hover:bg-gray-50 transition-colors">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-red-600 font-semibold">🚨</span>
                                  <span className="font-semibold text-gray-900">{data.tenantName}</span>
                                  <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-bold rounded-full">
                                    {data.daysLate} days late
                                  </span>
                                </div>
                                <p className="text-sm text-gray-600">{data.propertyName} - {data.unitName}</p>
                                <p className="text-sm font-semibold text-gray-900 mt-1">
                                  ${data.amountDue.toLocaleString()} overdue
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Due: {new Date(data.dueDate).toLocaleDateString()}
                                </p>
                              </div>
                              <button
                                onClick={() => deleteNotification(notification.id)}
                                className="text-gray-400 hover:text-red-600 transition-colors"
                              >
                                <X size={18} />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-lg">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white font-bold">
                {session.user?.name?.charAt(0).toUpperCase() || session.user?.email?.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-white font-medium">
                {session.user?.name || session.user?.email?.split('@')[0]}
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar */}
      <aside 
        className={`fixed left-0 top-16 bottom-0 bg-white shadow-xl transform transition-all duration-300 ease-in-out z-40 ${
          sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full w-0'
        }`}
      >
        <div className="h-full flex flex-col py-4">
          {/* Navigation Items */}
          <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-red-50 to-pink-50 text-red-600 shadow-sm'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {getIcon(item.label)}
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
          
          {/* Sign Out Button at Bottom */}
          <div className="px-3 pt-4 border-t border-gray-200">
            <button
              onClick={async () => {
                if (signingOut) return
                setSigningOut(true)
                await signOut({ callbackUrl: '/login', redirect: true })
                router.refresh()
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 transition-all duration-200 disabled:opacity-60"
              disabled={signingOut}
            >
              <LogOut size={20} />
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay when sidebar is open on mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-30 lg:hidden top-16"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </>
  )
}
