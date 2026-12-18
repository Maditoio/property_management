'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { StatCard, Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { format } from 'date-fns'

interface DashboardData {
  stats: {
    totalProperties: number
    totalUnits: number
    activeTenants: number
    totalDue: number
    totalCollected: number
    totalOutstanding: number
    latePaymentsCount: number
  }
  latePayments: any[]
  upcomingPayments: any[]
  recentPayments: any[]
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchDashboard()
    }
  }, [status, router])

  const generateMissingPayments = async () => {
    try {
      await fetch('/api/payments/cleanup', { method: 'POST' })
      await fetch('/api/payments/generate', { method: 'POST' })
    } catch (error) {
      console.error('Failed to generate payments:', error)
    }
  }

  const fetchDashboard = async () => {
    // First, generate any missing payments for this month
    await generateMissingPayments()

    try {
      const res = await fetch('/api/dashboard', {
        cache: 'no-store',
      })
      if (res.ok) {
        const responseData = await res.json()
        console.log('[Dashboard Page] Received data:', responseData)
        console.log('[Dashboard Page] Stats:', responseData.stats)
        setData(responseData)
      } else {
        console.error('[Dashboard Page] API error:', res.status, await res.text())
      }
    } catch (error) {
      console.error('Failed to fetch dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-800'
      case 'LATE':
        return 'bg-red-100 text-red-800'
      case 'UNPAID':
        return 'bg-yellow-100 text-yellow-800'
      case 'PARTIALLY_PAID':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPaymentTypeLabel = (type?: string) => {
    switch (type) {
      case 'RENT':
        return 'Rent'
      case 'DEPOSIT':
        return 'Deposit'
      case 'OTHER':
        return 'Other'
      default:
        return 'Rent'
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p className="text-red-600">No dashboard data available. Please check console for errors.</p>
          <button 
            onClick={fetchDashboard}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {session?.user?.name}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Properties"
            value={data?.stats.totalProperties || 0}
            subtitle={`${data?.stats.totalUnits || 0} units`}
            onClick={() => router.push('/properties')}
          />
          <StatCard
            title="Active Tenants"
            value={data?.stats.activeTenants || 0}
            subtitle="Current tenants"
          />
          <StatCard
            title="Total Due This Month"
            value={formatCurrency(data?.stats.totalDue || 0)}
            subtitle={`Collected: ${formatCurrency(data?.stats.totalCollected || 0)}`}
            trend={data?.stats.totalCollected === data?.stats.totalDue ? 'up' : 'neutral'}
          />
          <StatCard
            title="Outstanding"
            value={formatCurrency(data?.stats.totalOutstanding || 0)}
            subtitle={`${data?.stats.latePaymentsCount || 0} late payments`}
            trend={(data?.stats.latePaymentsCount || 0) > 0 ? 'down' : 'up'}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Late Payments */}
          <Card>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Late Payments</h2>
              <Button variant="ghost" size="sm" onClick={() => router.push('/payments')}>
                View All
              </Button>
            </div>
            
            {data?.latePayments && data.latePayments.length > 0 ? (
              <div className="space-y-3">
                {data.latePayments.slice(0, 5).map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">{payment.tenant.fullName}</p>
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded font-medium">
                          {getPaymentTypeLabel(payment.type)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{payment.unit.property.name} - {payment.unit.name}</p>
                      <p className="text-xs text-gray-500">
                        Due: {format(new Date(payment.dueDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">{formatCurrency(payment.amountDue - payment.amountPaid)}</p>
                      <p className="text-xs text-red-500">{payment.daysLate} days late</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No late payments</p>
            )}
          </Card>

          {/* Upcoming Payments */}
          <Card>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Upcoming Payments</h2>
              <Button variant="ghost" size="sm" onClick={() => router.push('/payments')}>
                View All
              </Button>
            </div>
            
            {data?.upcomingPayments && data.upcomingPayments.length > 0 ? (
              <div className="space-y-3">
                {data.upcomingPayments.slice(0, 5).map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">{payment.tenant.fullName}</p>
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-medium">
                          {getPaymentTypeLabel(payment.type)}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded font-medium ${getStatusColor(payment.status)}`}>
                          {payment.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{payment.unit.property.name} - {payment.unit.name}</p>
                      <p className="text-xs text-gray-500">
                        Due: {format(new Date(payment.dueDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${payment.status === 'PAID' ? 'text-green-600' : 'text-blue-600'}`}>
                        {formatCurrency(payment.amountDue)}
                      </p>
                      {payment.status === 'PAID' && (
                        <p className="text-xs text-green-700">Paid in advance</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No upcoming payments</p>
            )}
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button onClick={() => router.push('/properties')}>Add Property</Button>
              <Button onClick={() => router.push('/tenants')}>Add Tenant</Button>
              <Button onClick={() => router.push('/payments')}>Record Payment</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
