'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface FinancialReport {
  period: { year: number; month: number | null }
  summary: {
    totalIncome: number
    totalExpenses: number
    netIncome: number
    profitMargin: string
  }
  income: {
    total: number
    byType: Record<string, number>
    payments: any[]
  }
  expenses: {
    total: number
    byCategory: Record<string, number>
    items: any[]
  }
  monthlyData?: Array<{
    month: number
    monthName: string
    income: number
    expenses: number
    profit: number
  }>
  propertyBreakdown: Array<{
    id: string
    name: string
    income: number
    expenses: number
    profit: number
    occupancyRate: number
  }>
}

export default function ReportsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [report, setReport] = useState<FinancialReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState<number | null>(null)
  const [propertyId, setPropertyId] = useState<string>('')
  const [properties, setProperties] = useState<any[]>([])
  const [showExpenseModal, setShowExpenseModal] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchProperties()
      fetchReport()
    }
  }, [status, year, month, propertyId])

  const fetchProperties = async () => {
    try {
      const res = await fetch('/api/properties')
      if (res.ok) {
        const data = await res.json()
        setProperties(data)
      }
    } catch (error) {
      console.error('Failed to fetch properties:', error)
    }
  }

  const fetchReport = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ year: year.toString() })
      if (month) params.append('month', month.toString())
      if (propertyId) params.append('propertyId', propertyId)

      const res = await fetch(`/api/reports/financial?${params}`)
      if (res.ok) {
        const data = await res.json()
        setReport(data)
      }
    } catch (error) {
      console.error('Failed to fetch report:', error)
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || loading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-pink-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </>
    )
  }

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-pink-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              📊 Financial Reports
            </h1>
            <p className="text-gray-600 mt-1">Income, expenses, and profitability analysis</p>
          </div>
          <Button onClick={() => setShowExpenseModal(true)}>+ Add Expense</Button>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
              <select
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              >
                {[2024, 2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
              <select
                value={month || ''}
                onChange={(e) => setMonth(e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              >
                <option value="">All Year</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2024, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Property</label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              >
                <option value="">All Properties</option>
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={() => window.print()} variant="ghost" className="w-full">
                🖨️ Print
              </Button>
            </div>
          </div>
        </Card>

        {report && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                <h3 className="text-sm text-green-700 font-semibold mb-2">💰 Total Income</h3>
                <p className="text-3xl font-bold text-green-900">
                  ${report.summary.totalIncome.toLocaleString()}
                </p>
              </Card>
              <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
                <h3 className="text-sm text-red-700 font-semibold mb-2">📉 Total Expenses</h3>
                <p className="text-3xl font-bold text-red-900">
                  ${report.summary.totalExpenses.toLocaleString()}
                </p>
              </Card>
              <Card className={`bg-gradient-to-br ${report.summary.netIncome >= 0 ? 'from-blue-50 to-blue-100 border-blue-200' : 'from-orange-50 to-orange-100 border-orange-200'}`}>
                <h3 className={`text-sm font-semibold mb-2 ${report.summary.netIncome >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
                  📈 Net Income
                </h3>
                <p className={`text-3xl font-bold ${report.summary.netIncome >= 0 ? 'text-blue-900' : 'text-orange-900'}`}>
                  ${report.summary.netIncome.toLocaleString()}
                </p>
              </Card>
              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                <h3 className="text-sm text-purple-700 font-semibold mb-2">📊 Profit Margin</h3>
                <p className="text-3xl font-bold text-purple-900">
                  {report.summary.profitMargin}%
                </p>
              </Card>
            </div>

            {/* Monthly Trend Chart */}
            {report.monthlyData && (
              <Card className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4">📈 Monthly Trend</h3>
                <div className="overflow-x-auto">
                  <div className="min-w-[600px] h-64 flex items-end justify-between gap-2">
                    {report.monthlyData.map((m) => {
                      const maxValue = Math.max(...report.monthlyData!.map(d => Math.max(d.income, d.expenses)))
                      const incomeHeight = maxValue > 0 ? (m.income / maxValue) * 100 : 0
                      const expenseHeight = maxValue > 0 ? (m.expenses / maxValue) * 100 : 0
                      
                      return (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                          <div className="w-full flex gap-1 items-end" style={{ height: '200px' }}>
                            <div 
                              className="flex-1 bg-green-500 rounded-t hover:bg-green-600 transition-colors relative group"
                              style={{ height: `${incomeHeight}%` }}
                            >
                              <span className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-semibold text-green-700 opacity-0 group-hover:opacity-100 whitespace-nowrap">
                                ${m.income.toLocaleString()}
                              </span>
                            </div>
                            <div 
                              className="flex-1 bg-red-500 rounded-t hover:bg-red-600 transition-colors relative group"
                              style={{ height: `${expenseHeight}%` }}
                            >
                              <span className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-semibold text-red-700 opacity-0 group-hover:opacity-100 whitespace-nowrap">
                                ${m.expenses.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-gray-600">{m.monthName}</span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex justify-center gap-6 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-green-500 rounded"></div>
                      <span className="text-sm text-gray-600">Income</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-red-500 rounded"></div>
                      <span className="text-sm text-gray-600">Expenses</span>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Property Breakdown */}
            {report.propertyBreakdown.length > 0 && (
              <Card className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4">🏢 Performance by Property</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Property</th>
                        <th className="text-right py-3 px-4 font-semibold text-gray-700">Income</th>
                        <th className="text-right py-3 px-4 font-semibold text-gray-700">Expenses</th>
                        <th className="text-right py-3 px-4 font-semibold text-gray-700">Profit</th>
                        <th className="text-right py-3 px-4 font-semibold text-gray-700">Occupancy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.propertyBreakdown.map((prop) => (
                        <tr key={prop.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium text-gray-900">{prop.name}</td>
                          <td className="text-right py-3 px-4 text-green-600 font-semibold">
                            ${prop.income.toLocaleString()}
                          </td>
                          <td className="text-right py-3 px-4 text-red-600 font-semibold">
                            ${prop.expenses.toLocaleString()}
                          </td>
                          <td className={`text-right py-3 px-4 font-bold ${prop.profit >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                            ${prop.profit.toLocaleString()}
                          </td>
                          <td className="text-right py-3 px-4 text-gray-700">
                            {prop.occupancyRate.toFixed(0)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Breakdown by Category */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <Card>
                <h3 className="text-xl font-bold text-gray-900 mb-4">💵 Income by Type</h3>
                {Object.keys(report.income.byType).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(report.income.byType).map(([type, amount]) => (
                      <div key={type} className="flex justify-between items-center">
                        <span className="text-gray-700 capitalize">{type.toLowerCase().replace('_', ' ')}</span>
                        <span className="font-semibold text-green-600">
                          ${(amount as number).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No income recorded for this period</p>
                )}
              </Card>

              <Card>
                <h3 className="text-xl font-bold text-gray-900 mb-4">💸 Expenses by Category</h3>
                {Object.keys(report.expenses.byCategory).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(report.expenses.byCategory).map(([category, amount]) => (
                      <div key={category} className="flex justify-between items-center">
                        <span className="text-gray-700 capitalize">{category.toLowerCase().replace('_', ' ')}</span>
                        <span className="font-semibold text-red-600">
                          ${(amount as number).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No expenses recorded for this period</p>
                )}
              </Card>
            </div>

            {/* Recent Expenses */}
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">📋 Recent Expenses</h3>
              </div>
              {report.expenses.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Description</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Category</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Property</th>
                        <th className="text-right py-3 px-4 font-semibold text-gray-700">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.expenses.items.slice(0, 10).map((expense) => (
                        <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-700 text-sm">
                            {new Date(expense.date).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 font-medium text-gray-900">{expense.description}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs capitalize">
                              {expense.category.toLowerCase().replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-700 text-sm">{expense.property || '-'}</td>
                          <td className="text-right py-3 px-4 font-semibold text-red-600">
                            ${expense.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No expenses recorded for this period</p>
              )}
            </Card>
          </>
        )}

        {/* Add Expense Modal */}
        {showExpenseModal && (
          <ExpenseModal
            onClose={() => setShowExpenseModal(false)}
            onSuccess={() => {
              setShowExpenseModal(false)
              fetchReport()
            }}
            properties={properties}
          />
        )}
      </div>
    </div>
    </>
  )
}

// Expense Modal Component
function ExpenseModal({ onClose, onSuccess, properties }: any) {
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: 'MAINTENANCE',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    notes: '',
    propertyId: '',
    unitId: ''
  })
  const [units, setUnits] = useState<any[]>([])

  useEffect(() => {
    if (formData.propertyId) {
      const property = properties.find((p: any) => p.id === formData.propertyId)
      if (property?.units) {
        setUnits(property.units)
      }
    } else {
      setUnits([])
    }
  }, [formData.propertyId, properties])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        onSuccess()
      } else {
        alert('Failed to add expense')
      }
    } catch (error) {
      console.error('Failed to add expense:', error)
      alert('Failed to add expense')
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Add Expense</h2>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., Plumbing repair"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Amount *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="MAINTENANCE">Maintenance</option>
                <option value="REPAIRS">Repairs</option>
                <option value="UTILITIES">Utilities</option>
                <option value="INSURANCE">Insurance</option>
                <option value="PROPERTY_TAX">Property Tax</option>
                <option value="MORTGAGE">Mortgage</option>
                <option value="MANAGEMENT_FEE">Management Fee</option>
                <option value="CLEANING">Cleaning</option>
                <option value="LANDSCAPING">Landscaping</option>
                <option value="LEGAL">Legal</option>
                <option value="MARKETING">Marketing</option>
                <option value="SUPPLIES">Supplies</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Vendor</label>
              <input
                type="text"
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Company name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Property (Optional)</label>
              <select
                value={formData.propertyId}
                onChange={(e) => setFormData({ ...formData, propertyId: e.target.value, unitId: '' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="">Select property...</option>
                {properties.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {formData.propertyId && units.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Unit (Optional)</label>
                <select
                  value={formData.unitId}
                  onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="">Select unit...</option>
                  {units.map((u: any) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Additional details..."
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">Add Expense</Button>
            <Button type="button" variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
