'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { BarChart3, Building2, CreditCard, TrendingUp, Users } from 'lucide-react'

interface AnalyticsSummary {
  totalTenants: number
  activeTenants: number
  totalProperties: number
  totalUnits: number
  totalPayments: number
  paidPayments: number
  latePayments: number
  unpaidPayments: number
  onTimeRate: number
  collectedAmount: number
}

interface MonthlyRevenuePoint {
  label: string
  revenue: number
  paid: number
  late: number
  unpaid: number
  total: number
}

interface AnalyticsResponse {
  summary: AnalyticsSummary
  charts: {
    monthlyRevenue: MonthlyRevenuePoint[]
  }
}

export default function AnalyticsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [data, setData] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      const userRole = (session?.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' } | undefined)?.role
      if (userRole !== 'SUPER_ADMIN' && userRole !== 'LANDLORD') {
        router.push('/dashboard')
      }
    }
  }, [status, session, router])

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch('/api/admin/analytics', { cache: 'no-store' })
        if (res.ok) {
          const payload = await res.json()
          setData(payload)
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchAnalytics()
    }
  }, [status])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  const monthlyRevenue = data?.charts?.monthlyRevenue ?? []
  const maxRevenue = monthlyRevenue.reduce((max, m) => Math.max(max, m.revenue), 1)
  const chartHeight = 180
  const tickStep = Math.max(1, Math.ceil(maxRevenue / 4))
  const yTicks = [4, 3, 2, 1, 0].map((multiplier) => tickStep * multiplier)

  const paidShare = data?.summary?.totalPayments
    ? (data.summary.paidPayments / data.summary.totalPayments) * 100
    : 0
  const lateShare = data?.summary?.totalPayments
    ? (data.summary.latePayments / data.summary.totalPayments) * 100
    : 0
  const unpaidShare = data?.summary?.totalPayments
    ? (data.summary.unpaidPayments / data.summary.totalPayments) * 100
    : 0

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-base text-gray-600 mt-2">
            Track rent collection trends and tenant activity
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <Users size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Tenants</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.summary.totalTenants ?? 0}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50 text-green-700">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">On-Time Rate</p>
                <p className="text-2xl font-semibold text-gray-900">{(data?.summary.onTimeRate ?? 0).toFixed(0)}%</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-700">
                <Building2 size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Properties</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.summary.totalProperties ?? 0}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <CreditCard size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Collected (6 mo)</p>
                <p className="text-2xl font-semibold text-gray-900">{(data?.summary.collectedAmount ?? 0).toLocaleString()}</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-8">
              <BarChart3 size={18} className="text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-900">Monthly Revenue</h2>
            </div>
            <div className="flex gap-4 mt-15">
              <div className="w-12 flex flex-col justify-between text-xs text-gray-500" style={{ height: chartHeight }}>
                {yTicks.map((tick) => (
                  <div key={tick} className="flex items-center gap-1">
                    <span className="w-10 text-right">{tick.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="flex-1">
                <div className="relative" style={{ height: chartHeight }}>
                  <div className="absolute inset-0 flex flex-col justify-between">
                    {yTicks.map((tick) => (
                      <div key={tick} className="h-px bg-gray-100" />
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-end gap-3">
                    {monthlyRevenue.map((m) => {
                      const height = (m.revenue / maxRevenue) * chartHeight
                      return (
                        <div key={m.label} className="flex-1 flex flex-col items-center justify-end gap-2">
                          <div className="text-xs text-gray-600 font-medium">
                            {m.revenue ? m.revenue.toLocaleString() : '0'}
                          </div>
                          <div className="w-full bg-blue-100 rounded-lg relative" style={{ height: chartHeight }}>
                            <div
                              className="absolute bottom-0 left-0 right-0 bg-blue-500 rounded-lg"
                              style={{ height: `${height}px` }}
                              title={`${m.label}: ${m.revenue.toLocaleString()}`}
                            />
                          </div>
                          <div className="text-xs text-gray-600">{m.label}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} className="text-green-600" />
              <h2 className="text-lg font-semibold text-gray-900">Payment Status</h2>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Paid</span>
                  <span>{(paidShare || 0).toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 bg-green-500 rounded-full" style={{ width: `${paidShare}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Late</span>
                  <span>{(lateShare || 0).toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 bg-orange-500 rounded-full" style={{ width: `${lateShare}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Unpaid</span>
                  <span>{(unpaidShare || 0).toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full">
                  <div className="h-2 bg-red-500 rounded-full" style={{ width: `${unpaidShare}%` }} />
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
