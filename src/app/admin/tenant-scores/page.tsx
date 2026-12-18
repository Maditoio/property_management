'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { AlertTriangle, ShieldCheck, ShieldAlert, TrendingDown, TrendingUp, Users } from 'lucide-react'

interface TenantScore {
  id: string
  onTimePaymentRate: number
  latePaymentCount: number
  averageDaysLate: number
  totalPayments: number
  consistencyScore: number
  riskScore: number
  improving: boolean
  recentLateCount: number
  tenant: {
    fullName: string
    phone: string
    unit: {
      name: string
      property: {
        name: string
      }
    }
  }
}

export default function TenantScoresPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [scores, setScores] = useState<TenantScore[]>([])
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
    if (status === 'authenticated') {
      fetchScores()
    }
  }, [status])

  const fetchScores = async () => {
    try {
      const res = await fetch('/api/admin/tenant-scores')
      if (res.ok) {
        const data = await res.json()
        const scoreList = Array.isArray(data) ? data : data.scores || []
        setScores(scoreList)
      }
    } catch (error) {
      console.error('Failed to fetch tenant scores:', error)
    } finally {
      setLoading(false)
    }
  }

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

  const totalTenants = scores.length
  const averageOnTime = totalTenants > 0
    ? scores.reduce((sum, s) => sum + s.onTimePaymentRate, 0) / totalTenants
    : 0
  const averageRisk = totalTenants > 0
    ? scores.reduce((sum, s) => sum + s.riskScore, 0) / totalTenants
    : 0
  const improvingCount = scores.filter(s => s.improving).length

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Tenant Scores</h1>
          <p className="text-base text-gray-600 mt-2">
            Monitor tenant payment behavior and risk indicators
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <Users size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Tenants Scored</p>
                <p className="text-2xl font-semibold text-gray-900">{totalTenants}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50 text-green-700">
                <ShieldCheck size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg On-Time Rate</p>
                <p className="text-2xl font-semibold text-gray-900">{averageOnTime.toFixed(0)}%</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <ShieldAlert size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg Risk Score</p>
                <p className="text-2xl font-semibold text-gray-900">{averageRisk.toFixed(0)}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-700">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-600">Improving Tenants</p>
                <p className="text-2xl font-semibold text-gray-900">{improvingCount}</p>
              </div>
            </div>
          </Card>
        </div>

        {scores.length === 0 ? (
          <Card>
            <div className="text-center py-8">
              <AlertTriangle className="mx-auto mb-2 text-gray-400" size={28} />
              <p className="text-gray-600 text-base">No tenant scores available yet.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {scores.map((score) => (
              <Card key={score.id}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {score.tenant.fullName}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {score.tenant.unit.property.name} - {score.tenant.unit.name}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {score.tenant.phone}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-4 ml-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-gray-900">
                        {score.onTimePaymentRate.toFixed(0)}%
                      </p>
                      <p className="text-sm text-gray-500">On-Time Rate</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-gray-900">
                        {score.consistencyScore.toFixed(0)}
                      </p>
                      <p className="text-sm text-gray-500">Consistency</p>
                    </div>
                    <div className="text-center">
                      <p className={`text-2xl font-bold ${getRiskColor(score.riskScore)}`}>
                        {score.riskScore.toFixed(0)}
                      </p>
                      <p className="text-sm text-gray-500">{getRiskLabel(score.riskScore)}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Total Payments</p>
                    <p className="font-semibold">{score.totalPayments}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Late Payments</p>
                    <p className="font-semibold">{score.latePaymentCount}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Avg Days Late</p>
                    <p className="font-semibold">{score.averageDaysLate.toFixed(1)}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Trend</p>
                    <p className={`font-semibold flex items-center gap-1 ${score.improving ? 'text-green-600' : 'text-red-600'}`}>
                      {score.improving ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {score.improving ? 'Improving' : 'Declining'}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
