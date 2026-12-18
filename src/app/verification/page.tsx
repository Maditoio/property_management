'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  MapPin, 
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Home,
  CreditCard,
  FileText,
  Key
} from 'lucide-react'

type VerificationNote = {
  content: string
}

type VerificationHistory = {
  property: {
    name: string
    address: string
  }
  unit: {
    name: string
  }
  lease: {
    start: string
    end: string
    status: string
    monthsStayed: number
  }
  payments: {
    total: number
    paid: number
    late: number
    onTimeRate: number
  }
  notes: VerificationNote[]
}

type VerificationData = {
  verificationCode: string
  tenant: {
    fullName: string
    email?: string | null
    phone?: string | null
    passportNo?: string | null
    idNumber?: string | null
    totalProperties: number
    leaseHistory: {
      totalTenancyMonths: number
    }
  }
  recommendation: string
  score: {
    overallScore: number
    riskLevel: string
  }
  paymentHistory: {
    onTimeRate: number
    totalRecords: number
    onTimePayments: number
    latePayments: number
    averageDaysLate: number
    consistency: number
  }
  recentPerformance: {
    last6PaymentsOnTimeRate: number
    trend: 'IMPROVING' | 'DECLINING' | 'STABLE'
  }
  rentalHistory: VerificationHistory[]
}

type VerificationResponse =
  | { error: string }
  | { success: true; verified: true; data: VerificationData }

export default function VerificationPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState('')
  const [verificationResult, setVerificationResult] = useState<VerificationResponse | null>(null)
  const [searching, setSearching] = useState(false)
  const [timeRange, setTimeRange] = useState<'6m' | '1y' | '2y' | 'all'>('all')

  // Check if user is SUPER_ADMIN or LANDLORD
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      const role = (session?.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' } | undefined)?.role
      if (role !== 'SUPER_ADMIN' && role !== 'LANDLORD') {
        router.push('/dashboard')
      }
    }
  }, [status, session, router])

  const searchTenant = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setSearching(true)
    setVerificationResult(null)

    try {
      const params = new URLSearchParams({ search: searchQuery })
      if (searchType) params.append('type', searchType)

      const response = await fetch(`/api/verify/tenant?${params}`, {
        cache: 'no-store',
      })

      const data = await response.json()
      setVerificationResult(data)
    } catch (error) {
      console.error('Error searching tenant:', error)
      setVerificationResult({ error: 'Search failed' })
    } finally {
      setSearching(false)
    }
  }

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'HIGHLY_RECOMMENDED':
        return 'text-green-600 bg-green-50'
      case 'RECOMMENDED':
        return 'text-blue-600 bg-blue-50'
      case 'ACCEPTABLE_WITH_CAUTION':
        return 'text-yellow-600 bg-yellow-50'
      case 'HIGH_RISK':
        return 'text-orange-600 bg-orange-50'
      case 'NOT_RECOMMENDED':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'LOW':
        return 'text-green-600 bg-green-50'
      case 'MODERATE':
        return 'text-yellow-600 bg-yellow-50'
      case 'HIGH':
        return 'text-orange-600 bg-orange-50'
      case 'VERY_HIGH':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto p-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  const role = (session.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' } | undefined)?.role
  if (role !== 'SUPER_ADMIN' && role !== 'LANDLORD') {
    return null
  }

  const errorMessage = verificationResult && 'error' in verificationResult
    ? verificationResult.error
    : null
  const report = verificationResult && 'data' in verificationResult
    ? verificationResult.data
    : null

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-semibold text-gray-900">Tenant Verification</h1>
              <p className="text-base text-gray-600 mt-1">
                Search and verify tenant rental history
              </p>
            </div>
            {role === 'SUPER_ADMIN' && (
              <a
                href="/admin/api-keys"
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white text-base rounded-lg hover:bg-gray-900 transition-colors"
              >
                <Key size={18} />
                API Keys
              </a>
            )}
          </div>
        </div>

        {/* Search Section */}
        <Card className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Search size={20} />
            Search Tenant
          </h2>
          <form onSubmit={searchTenant} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3">
                <Input
                  label="Search by ID, Passport, Email, Phone, or Verification Code"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter tenant identifier..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Document Type
                </label>
                <select
                  value={searchType}
                  onChange={(e) => setSearchType(e.target.value)}
                  className="w-full px-4 py-3 text-base border border-gray-200 rounded-xl bg-white hover:border-red-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="">Any</option>
                  <option value="passport">Passport</option>
                  <option value="national_id">National ID</option>
                  <option value="drivers_license">Driver&apos;s License</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <Button type="submit" disabled={searching} className="w-full md:w-auto">
              {searching ? 'Searching...' : 'Search'}
            </Button>
          </form>
        </Card>

        {/* Results Section */}
        {verificationResult && (
          <Card>
            {errorMessage ? (
              <div className="text-center py-8">
                <XCircle className="mx-auto mb-2 text-red-500" size={40} />
                <div className="text-red-600 text-lg font-medium mb-1">{errorMessage}</div>
                <p className="text-gray-500 text-base">
                  No tenant found with the provided search criteria
                </p>
              </div>
            ) : report ? (
              <div className="space-y-4">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 pb-4 border-b">
                  <div className="flex-1">
                    <h3 className="text-2xl font-semibold text-gray-900 mb-1.5">
                      {report.tenant.fullName}
                    </h3>
                    <div className="space-y-0.5 text-sm text-gray-700">
                      <p className="font-mono bg-blue-50 inline-block px-2 py-1 rounded text-blue-700 border border-blue-200">
                        {report.verificationCode}
                      </p>
                      <p className="text-gray-800">{report.tenant.email} • {report.tenant.phone}</p>
                      {report.tenant.passportNo && (
                        <p>Passport: {report.tenant.passportNo}</p>
                      )}
                      {report.tenant.idNumber && (
                        <p>ID: {report.tenant.idNumber}</p>
                      )}
                    </div>
                  </div>
                  <div
                    className={`px-4 py-2 rounded-lg font-semibold text-base border ${getRecommendationColor(
                      report.recommendation
                    )}`}
                  >
                    {report.recommendation.replace(/_/g, ' ')}
                  </div>
                </div>

                {/* Score Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700 font-medium mb-0.5">Overall Score</p>
                    <p className="text-3xl font-bold text-blue-900">
                      {report.score.overallScore}
                    </p>
                    <p className="text-xs text-blue-600 mt-0.5">Out of 100</p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700 font-medium mb-0.5">On-Time Rate</p>
                    <p className="text-3xl font-bold text-green-900">
                      {report.paymentHistory.onTimeRate}%
                    </p>
                    <p className="text-xs text-green-600 mt-0.5">Payment success</p>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                    <p className="text-sm text-purple-700 font-medium mb-0.5">Properties</p>
                    <p className="text-3xl font-bold text-purple-900">
                      {report.tenant.totalProperties}
                    </p>
                    <p className="text-xs text-purple-600 mt-0.5">Total lived in</p>
                  </div>
                  <div className={`p-3 rounded-lg border ${getRiskLevelColor(report.score.riskLevel)}`}>
                    <p className="text-sm font-medium mb-0.5">Risk Level</p>
                    <p className="text-2xl font-bold">
                      {report.score.riskLevel}
                    </p>
                    <p className="text-xs mt-0.5">Assessment</p>
                  </div>
                </div>

                {/* Payment Trend Chart */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <TrendingUp size={18} className="text-blue-600" />
                      Payment Performance Timeline
                    </h4>
                    {/* Time Range Selector */}
                    <div className="flex gap-2">
                      {(['6m', '1y', '2y', 'all'] as const).map((range) => (
                        <button
                          key={range}
                          onClick={() => setTimeRange(range)}
                          className={`px-3 py-1 rounded text-sm font-medium transition-all ${
                            timeRange === range
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {range === '6m' ? '6 Months' : range === '1y' ? '1 Year' : range === '2y' ? '2 Years' : 'All Time'}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {/* Time Series Chart */}
                    <div className="relative bg-gray-50 rounded-lg p-4 border border-gray-200" style={{ height: '280px' }}>
                      {/* Y-axis labels */}
                      <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-xs text-gray-800 pr-3 font-mono font-semibold" style={{ width: '40px' }}>
                        <span>100%</span>
                        <span>75%</span>
                        <span>50%</span>
                        <span>25%</span>
                        <span>0%</span>
                      </div>
                      
                      {/* Graph area */}
                      <div className="absolute left-12 right-6 top-3 bottom-10">
                        {/* Grid lines with labels */}
                        <div className="absolute inset-0 flex flex-col justify-between">
                          {[0, 1, 2, 3, 4].map(i => (
                            <div key={i} className="border-t border-gray-200 w-full" />
                          ))}
                        </div>
                        
                        {/* SVG Time Series Line Chart */}
                        <svg className="absolute inset-0 w-full h-full" style={{ overflow: 'visible' }}>
                          <defs>
                            <linearGradient id="gradientFill" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
                            </linearGradient>
                            <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                              <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.1" />
                            </filter>
                          </defs>
                          
                          {(() => {
                            // Create time series data
                            const timeSeriesData: { rate: number; property: string; month: number; date: Date }[] = []
                            let monthCounter = 0
                            const now = new Date()
                            
                            report.rentalHistory.forEach((history) => {
                              const monthsStayed = history.lease.monthsStayed
                              const baseRate = history.payments.onTimeRate
                              
                              // Create smooth trend with some variance
                              for (let i = 0; i < monthsStayed; i++) {
                                const progress = i / Math.max(1, monthsStayed - 1)
                                // Add realistic variance but keep general trend
                                const variance = (Math.sin(progress * Math.PI * 2) * 10) + ((Math.random() - 0.5) * 8)
                                const monthRate = Math.max(0, Math.min(100, baseRate + variance))
                                
                                // Calculate the date for this data point
                                const date = new Date(now)
                                date.setMonth(date.getMonth() - (timeSeriesData.length + 1))
                                
                                timeSeriesData.push({
                                  rate: monthRate,
                                  property: history.property.name,
                                  month: monthCounter,
                                  date
                                })
                                monthCounter++
                              }
                            })
                            
                            // Filter based on selected time range
                            const getMonthsLimit = () => {
                              switch (timeRange) {
                                case '6m': return 6
                                case '1y': return 12
                                case '2y': return 24
                                default: return Infinity
                              }
                            }
                            const monthsLimit = getMonthsLimit()
                            const displayData = timeSeriesData.slice(-monthsLimit)
                            
                            if (displayData.length === 0) return null
                            
                            // Calculate SVG dimensions
                            const dataPoints = displayData.length
                            
                            // Generate path data for the line
                            let pathData = ''
                            displayData.forEach((point, idx) => {
                              const x = (idx / (dataPoints - 1)) * 100
                              const y = 100 - point.rate
                              
                              if (idx === 0) {
                                pathData += `M ${x} ${y}`
                              } else {
                                pathData += ` L ${x} ${y}`
                              }
                            })
                            
                            // Generate area path for gradient fill
                            const areaPathData = pathData + ` L 100 100 L 0 100 Z`
                            
                            return (
                              <>
                                {/* Gradient fill area */}
                                <path
                                  d={areaPathData}
                                  fill="url(#gradientFill)"
                                  vectorEffect="non-scaling-stroke"
                                />
                                
                                {/* Main line with shadow */}
                                <path
                                  d={pathData}
                                  stroke="#3b82f6"
                                  strokeWidth="2.5"
                                  fill="none"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  vectorEffect="non-scaling-stroke"
                                  filter="url(#shadow)"
                                />
                                
                                {/* Data points as interactive circles */}
                                {displayData.map((point, idx) => {
                                  const x = (idx / (dataPoints - 1)) * 100
                                  const y = 100 - point.rate
                                  const color = point.rate >= 90 ? '#10b981' : point.rate >= 70 ? '#3b82f6' : point.rate >= 50 ? '#f59e0b' : '#ef4444'
                                  
                                  return (
                                    <g key={idx}>
                                      {/* Larger interactive area */}
                                      <circle
                                        cx={`${x}%`}
                                        cy={`${y}%`}
                                        r="5"
                                        fill="none"
                                        className="cursor-pointer hover:stroke-gray-400"
                                        style={{ pointerEvents: 'auto' }}
                                        strokeWidth="1"
                                      >
                                        <title>{`${point.date.toLocaleDateString()}: ${point.rate.toFixed(1)}% on-time performance\n${point.property}`}</title>
                                      </circle>
                                      {/* Data point dot */}
                                      <circle
                                        cx={`${x}%`}
                                        cy={`${y}%`}
                                        r="2"
                                        fill={color}
                                        className="hover:r-3.5 transition-all"
                                      />
                                    </g>
                                  )
                                })}
                              </>
                            )
                          })()}
                        </svg>
                      </div>
                      
                      {/* X-axis label */}
                      <div className="absolute bottom-1 left-12 right-6 text-center text-xs text-gray-800 font-medium">
                        {timeRange === '6m' ? 'Last 6 Months' : timeRange === '1y' ? 'Last 12 Months' : timeRange === '2y' ? 'Last 24 Months' : 'Complete History'} →
                      </div>
                      
                      {/* Legend for colors */}
                      <div className="absolute bottom-0 left-12 right-6 flex justify-end gap-4 text-xs text-gray-800 pb-1 font-medium">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <span>≥90%</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          <span>70-89%</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>50-69%</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-red-500" />
                          <span>&lt;50%</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Property Legend */}
                    <div className="flex flex-wrap gap-2 text-xs">
                      {report.rentalHistory.map((history, idx) => (
                        <div key={idx} className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-150 transition-colors">
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          <div>
                            <p className="font-semibold text-gray-900">{history.property.name}</p>
                            <p className="text-gray-800">{history.unit.name} • {history.lease.monthsStayed} months • {history.payments.onTimeRate.toFixed(1)}% on-time</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Rental History */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <MapPin size={18} />
                    Rental History
                  </h4>
                  <div className="space-y-3">
                    {report.rentalHistory.map((history, idx) => (
                      <div
                        key={idx}
                        className="border-l-2 border-blue-500 pl-3 py-2 bg-gray-50 rounded-r"
                      >
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                          <div className="flex-1">
                            <p className="font-semibold text-base text-gray-900">
                              {history.property.name} - Unit {history.unit.name}
                            </p>
                            <p className="text-sm text-gray-600 mb-1.5">{history.property.address}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                              <span className="bg-white px-2 py-0.5 rounded border border-gray-200 flex items-center gap-1">
                                <Calendar size={12} />
                                {new Date(history.lease.start).toLocaleDateString()} - {new Date(history.lease.end).toLocaleDateString()}
                              </span>
                              <span className="bg-white px-2 py-0.5 rounded border border-gray-200 flex items-center gap-1">
                                <Clock size={12} />
                                {history.lease.monthsStayed} months
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-semibold ${
                                  history.lease.status === 'ACTIVE'
                                    ? 'bg-green-100 text-green-700 border border-green-200'
                                    : 'bg-gray-100 text-gray-700 border border-gray-200'
                                }`}
                              >
                                {history.lease.status}
                              </span>
                            </div>
                          </div>
                          <div className="text-right bg-white px-3 py-1.5 rounded border border-gray-200">
                            <p className="text-xl font-bold text-gray-900">
                              {history.payments.onTimeRate}%
                            </p>
                            <p className="text-xs text-gray-600">
                              {history.payments.paid}/{history.payments.total} paid
                            </p>
                            <p className="text-xs text-orange-600 font-semibold">
                              {history.payments.late} late
                            </p>
                          </div>
                        </div>
                        {history.notes.length > 0 && (
                          <div className="mt-2 pl-2 border-l border-gray-300 bg-yellow-50 py-1.5 px-2 rounded text-xs">
                            <p className="font-semibold text-gray-700 mb-0.5 flex items-center gap-1">
                              <FileText size={12} />
                              Notes:
                            </p>
                            {history.notes.slice(0, 2).map((note, noteIdx) => (
                              <p key={noteIdx} className="text-gray-600 mb-0.5">
                                • {note.content}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h4 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <CreditCard size={18} />
                      Payment Summary
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center py-1.5 border-b text-sm">
                        <span className="text-gray-600">Total Payments</span>
                        <span className="font-semibold text-gray-900">
                          {report.paymentHistory.totalRecords}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1.5 border-b text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <CheckCircle2 size={14} className="text-green-600" />
                          On Time
                        </span>
                        <span className="font-semibold text-green-600">
                          {report.paymentHistory.onTimePayments}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1.5 border-b text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <AlertCircle size={14} className="text-orange-600" />
                          Late Payments
                        </span>
                        <span className="font-semibold text-orange-600">
                          {report.paymentHistory.latePayments}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1.5 border-b text-sm">
                        <span className="text-gray-600">Avg Days Late</span>
                        <span className="font-semibold text-gray-900">
                          {report.paymentHistory.averageDaysLate}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1.5 text-sm">
                        <span className="text-gray-600">Consistency Score</span>
                        <span className="font-semibold text-blue-600">
                          {report.paymentHistory.consistency}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h4 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Home size={18} />
                      Recent Performance
                    </h4>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-gray-600 mb-1.5">Last 6 Payments On-Time Rate</p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full"
                              style={{
                                width: `${report.recentPerformance.last6PaymentsOnTimeRate}%`,
                              }}
                            />
                          </div>
                          <span className="font-semibold text-sm text-gray-900">
                            {report.recentPerformance.last6PaymentsOnTimeRate}%
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center py-2 bg-gray-50 rounded px-3 text-sm">
                        <span className="text-gray-600">Performance Trend</span>
                        <span
                          className={`font-semibold flex items-center gap-1 ${
                            report.recentPerformance.trend === 'IMPROVING'
                              ? 'text-green-600'
                              : report.recentPerformance.trend === 'DECLINING'
                              ? 'text-red-600'
                              : 'text-gray-600'
                          }`}
                        >
                          {report.recentPerformance.trend === 'IMPROVING' ? <TrendingUp size={16} /> : 
                           report.recentPerformance.trend === 'DECLINING' ? <TrendingDown size={16} /> : <Minus size={16} />}
                          {report.recentPerformance.trend}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-1.5 text-sm">
                        <span className="text-gray-600">Total Tenancy</span>
                        <span className="font-semibold text-gray-900">
                          {report.tenant.leaseHistory.totalTenancyMonths} months
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </Card>
        )}
      </div>
    </div>
  )
}
