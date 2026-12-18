'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { StatCard, Card } from '@/components/ui/Card'

interface AdminDashboardData {
  stats: {
    totalUsers: number
    totalProperties: number
    totalUnits: number
    totalTenants: number
    totalPayments: number
    paidPayments: number
    latePayments: number
    unpaidPayments: number
    totalRevenue: number
    lowRiskTenants: number
    mediumRiskTenants: number
    highRiskTenants: number
    avgOnTimeRate: number
    avgRiskScore: number
  }
  topTenants: any[]
  highRiskTenants: any[]
  recentUsers: any[]
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && (session?.user as any)?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  useEffect(() => {
    if ((session?.user as any)?.role === 'SUPER_ADMIN') {
      fetchAdminDashboard()
    }
  }, [session])

  const fetchAdminDashboard = async () => {
    try {
      const res = await fetch('/api/admin/dashboard')
      if (res.ok) {
        const data = await res.json()
        setData(data)
      }
    } catch (error) {
      console.error('Failed to fetch admin dashboard:', error)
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

  const getRiskColor = (score: number) => {
    if (score <= 30) return 'text-green-600'
    if (score <= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getRiskLabel = (score: number) => {
    if (score <= 30) return 'Low Risk'
    if (score <= 60) return 'Medium Risk'
    return 'High Risk'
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Platform-wide analytics and insights</p>
        </div>

        {/* Platform Stats */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Platform Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Users"
              value={data?.stats.totalUsers || 0}
              subtitle="Landlords registered"
            />
            <StatCard
              title="Properties"
              value={data?.stats.totalProperties || 0}
              subtitle={`${data?.stats.totalUnits || 0} total units`}
            />
            <StatCard
              title="Active Tenants"
              value={data?.stats.totalTenants || 0}
              subtitle="Across all properties"
            />
            <StatCard
              title="Total Revenue"
              value={formatCurrency(data?.stats.totalRevenue || 0)}
              subtitle="Rent collected"
            />
          </div>
        </div>

        {/* Payment Analytics */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment Analytics</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Payments"
              value={data?.stats.totalPayments || 0}
              subtitle="All time"
            />
            <StatCard
              title="Paid"
              value={data?.stats.paidPayments || 0}
              subtitle="Completed payments"
              trend="up"
            />
            <StatCard
              title="Late"
              value={data?.stats.latePayments || 0}
              subtitle="Overdue payments"
              trend="down"
            />
            <StatCard
              title="Unpaid"
              value={data?.stats.unpaidPayments || 0}
              subtitle="Pending payments"
              trend="neutral"
            />
          </div>
        </div>

        {/* Risk Analytics */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Tenant Risk Distribution</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Low Risk"
              value={data?.stats.lowRiskTenants || 0}
              subtitle="Score ≤ 30"
              trend="up"
            />
            <StatCard
              title="Medium Risk"
              value={data?.stats.mediumRiskTenants || 0}
              subtitle="Score 31-60"
              trend="neutral"
            />
            <StatCard
              title="High Risk"
              value={data?.stats.highRiskTenants || 0}
              subtitle="Score > 60"
              trend="down"
            />
            <StatCard
              title="Avg Risk Score"
              value={data?.stats.avgRiskScore?.toFixed(1) || '0'}
              subtitle={`${data?.stats.avgOnTimeRate?.toFixed(1) || '0'}% on-time rate`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Performing Tenants */}
          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Top Performing Tenants</h2>
            
            {data?.topTenants && data.topTenants.length > 0 ? (
              <div className="space-y-3">
                {data.topTenants.map((score) => (
                  <div key={score.id} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{score.tenant.fullName}</p>
                      <p className="text-sm text-gray-600">
                        {score.tenant.unit.property.name} - {score.tenant.unit.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {score.totalPayments} payments • {score.onTimePaymentRate.toFixed(1)}% on-time
                      </p>
                    </div>
                    <div className="text-right ml-4">
                      <p className={`font-bold ${getRiskColor(score.riskScore)}`}>
                        {score.riskScore.toFixed(0)}
                      </p>
                      <p className="text-xs text-gray-500">{getRiskLabel(score.riskScore)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No data available</p>
            )}
          </Card>

          {/* High Risk Tenants */}
          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4">High Risk Tenants</h2>
            
            {data?.highRiskTenants && data.highRiskTenants.length > 0 ? (
              <div className="space-y-3">
                {data.highRiskTenants.map((score) => (
                  <div key={score.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{score.tenant.fullName}</p>
                      <p className="text-sm text-gray-600">
                        {score.tenant.unit.property.name} - {score.tenant.unit.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {score.latePaymentCount} late • Avg {score.averageDaysLate.toFixed(1)} days late
                      </p>
                    </div>
                    <div className="text-right ml-4">
                      <p className={`font-bold ${getRiskColor(score.riskScore)}`}>
                        {score.riskScore.toFixed(0)}
                      </p>
                      <p className="text-xs text-gray-500">{getRiskLabel(score.riskScore)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No high-risk tenants</p>
            )}
          </Card>
        </div>

        {/* Recent Users */}
        <div className="mt-6">
          <Card>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Registrations</h2>
            
            {data?.recentUsers && data.recentUsers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-4 text-sm font-medium text-gray-700">Name</th>
                      <th className="text-left py-2 px-4 text-sm font-medium text-gray-700">Email</th>
                      <th className="text-left py-2 px-4 text-sm font-medium text-gray-700">Role</th>
                      <th className="text-left py-2 px-4 text-sm font-medium text-gray-700">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentUsers.map((user) => (
                      <tr key={user.id} className="border-b">
                        <td className="py-2 px-4 text-sm text-gray-900">{user.name}</td>
                        <td className="py-2 px-4 text-sm text-gray-600">{user.email}</td>
                        <td className="py-2 px-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            user.role === 'SUPER_ADMIN' 
                              ? 'bg-purple-100 text-purple-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-sm text-gray-600">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No recent users</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
