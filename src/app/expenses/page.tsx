'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Trash2, Filter, DollarSign, MoreVertical, ChevronLeft, ChevronRight, Calendar, TrendingDown, TrendingUp } from 'lucide-react'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: string
  vendor: string | null
  notes: string | null
  property: {
    id: string
    name: string
  } | null
  unit: {
    id: string
    name: string
  } | null
  createdAt: string
}

export default function ExpensesPage() {
  const { status } = useSession()
  const router = useRouter()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState<string>('ALL')
  const [filterProperty, setFilterProperty] = useState<string>('ALL')
  const [dateRange, setDateRange] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<string>('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchExpenses()
    }
  }, [status])

  const fetchExpenses = async () => {
    try {
      const res = await fetch('/api/expenses')
      if (res.ok) {
        const data = await res.json()
        setExpenses(data)
      }
    } catch (error) {
      console.error('Failed to fetch expenses:', error)
      toast.error('Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return

    try {
      const res = await fetch(`/api/expenses/${expenseId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        await fetchExpenses()
        toast.success('Expense deleted successfully!')
      } else {
        toast.error('Failed to delete expense')
      }
    } catch (error) {
      console.error('Failed to delete expense:', error)
      toast.error('Failed to delete expense')
    }
  }

  const getDateRangeFilter = () => {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1)
    const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1)

    return {
      'THIS_MONTH': { start: startOfMonth, end: now },
      'LAST_MONTH': { start: startOfLastMonth, end: endOfLastMonth },
      'LAST_3_MONTHS': { start: threeMonthsAgo, end: now },
      'LAST_YEAR': { start: oneYearAgo, end: now },
    }
  }

  const filteredExpenses = expenses.filter((expense) => {
    if (filterCategory !== 'ALL' && expense.category !== filterCategory) return false
    if (filterProperty !== 'ALL' && expense.property?.id !== filterProperty) return false
    
    if (dateRange !== 'ALL') {
      const ranges = getDateRangeFilter()
      const range = ranges[dateRange as keyof typeof ranges]
      const expenseDate = new Date(expense.date)
      if (expenseDate < range.start || expenseDate > range.end) return false
    }
    
    return true
  })

  const sortedExpenses = [...filteredExpenses].sort((a, b) => {
    switch (sortBy) {
      case 'date-desc':
        return new Date(b.date).getTime() - new Date(a.date).getTime()
      case 'date-asc':
        return new Date(a.date).getTime() - new Date(b.date).getTime()
      case 'amount-desc':
        return b.amount - a.amount
      case 'amount-asc':
        return a.amount - b.amount
      default:
        return 0
    }
  })

  const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  
  // Pagination
  const totalPages = Math.ceil(sortedExpenses.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedExpenses = sortedExpenses.slice(startIndex, endIndex)

  // Calculate month over month change
  const thisMonthExpenses = expenses.filter(e => {
    const date = new Date(e.date)
    const now = new Date()
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  }).reduce((sum, exp) => sum + exp.amount, 0)

  const lastMonthExpenses = expenses.filter(e => {
    const date = new Date(e.date)
    const now = new Date()
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    return date.getMonth() === lastMonth.getMonth() && date.getFullYear() === lastMonth.getFullYear()
  }).reduce((sum, exp) => sum + exp.amount, 0)

  const monthChange = lastMonthExpenses > 0 ? ((thisMonthExpenses - lastMonthExpenses) / lastMonthExpenses) * 100 : 0

  const uniqueProperties = Array.from(
    new Map(
      expenses
        .filter((e) => e.property)
        .map((e) => [e.property!.id, e.property!])
    ).values()
  )

  const categories = [
    'MAINTENANCE',
    'REPAIRS',
    'UTILITIES',
    'INSURANCE',
    'PROPERTY_TAX',
    'MORTGAGE',
    'MANAGEMENT_FEE',
    'CLEANING',
    'LANDSCAPING',
    'LEGAL',
    'MARKETING',
    'SUPPLIES',
    'OTHER',
  ]

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
          <p className="text-gray-600 mt-1">Track and manage all property expenses</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ${totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-2 bg-red-100 rounded-lg">
                  <DollarSign className="text-red-600" size={20} />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    ${thisMonthExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Calendar className="text-blue-600" size={20} />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600">Total Items</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{filteredExpenses.length}</p>
                </div>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Filter className="text-purple-600" size={20} />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-600">Month Change</p>
                  <p className={`text-2xl font-bold mt-1 ${monthChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {monthChange > 0 ? '+' : ''}{monthChange.toFixed(1)}%
                  </p>
                </div>
                <div className={`p-2 rounded-lg ${monthChange > 0 ? 'bg-red-100' : 'bg-green-100'}`}>
                  {monthChange > 0 ? (
                    <TrendingUp className="text-red-600" size={20} />
                  ) : (
                    <TrendingDown className="text-green-600" size={20} />
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Compact Filters */}
        <Card className="mb-6">
          <div className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Date Range</label>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="ALL">All Time</option>
                  <option value="THIS_MONTH">This Month</option>
                  <option value="LAST_MONTH">Last Month</option>
                  <option value="LAST_3_MONTHS">Last 3 Months</option>
                  <option value="LAST_YEAR">Last Year</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Property</label>
                <select
                  value={filterProperty}
                  onChange={(e) => setFilterProperty(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="ALL">All Properties</option>
                  {uniqueProperties.map((prop) => (
                    <option key={prop.id} value={prop.id}>
                      {prop.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="date-desc">Date (Newest)</option>
                  <option value="date-asc">Date (Oldest)</option>
                  <option value="amount-desc">Amount (High to Low)</option>
                  <option value="amount-asc">Amount (Low to High)</option>
                </select>
              </div>
            </div>
          </div>
        </Card>

        {/* Expenses Table */}
        <Card>
          <div className="overflow-x-auto">
            {paginatedExpenses.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-lg">No expenses found</p>
                <p className="text-gray-400 text-sm mt-2">Add expenses from the property page</p>
              </div>
            ) : (
              <>
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Date</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Description</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Property</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Unit</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Category</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Vendor</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700 text-sm">Amount</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700 text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedExpenses.map((expense) => (
                      <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 text-sm text-gray-700 whitespace-nowrap">
                          {new Date(expense.date).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-700">
                          <div className="group relative">
                            <p className="font-medium truncate max-w-50">{expense.description}</p>
                            {(expense.notes || expense.description.length > 30) && (
                              <div className="invisible group-hover:visible absolute z-10 bg-gray-900 text-white text-xs rounded-lg py-2 px-3 left-0 top-full mt-1 max-w-xs shadow-lg">
                                <p className="font-semibold mb-1">{expense.description}</p>
                                {expense.notes && <p className="text-gray-300">{expense.notes}</p>}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-700 whitespace-nowrap">
                          {expense.property ? expense.property.name : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-700 whitespace-nowrap">
                          {expense.unit ? expense.unit.name : <span className="text-gray-400 italic">Property-wide</span>}
                        </td>
                        <td className="py-3 px-4 text-sm whitespace-nowrap">
                          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            {expense.category.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-700 whitespace-nowrap">{expense.vendor || '—'}</td>
                        <td className="py-3 px-4 text-sm text-right font-semibold text-gray-900 whitespace-nowrap">
                          ${parseFloat(expense.amount.toString()).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="relative inline-block">
                            <button
                              onClick={() => setOpenMenuId(openMenuId === expense.id ? null : expense.id)}
                              className="p-1 hover:bg-gray-100 rounded transition-colors"
                            >
                              <MoreVertical size={18} className="text-gray-600" />
                            </button>
                            {openMenuId === expense.id && (
                              <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                                <button
                                  onClick={() => {
                                    handleDeleteExpense(expense.id)
                                    setOpenMenuId(null)
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-red-600 flex items-center gap-2"
                                >
                                  <Trash2 size={16} /> Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      Showing {startIndex + 1} to {Math.min(endIndex, sortedExpenses.length)} of {sortedExpenses.length} expenses
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 text-sm"
                      >
                        <ChevronLeft size={16} /> Previous
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                          let page
                          if (totalPages <= 5) {
                            page = i + 1
                          } else if (currentPage <= 3) {
                            page = i + 1
                          } else if (currentPage >= totalPages - 2) {
                            page = totalPages - 4 + i
                          } else {
                            page = currentPage - 2 + i
                          }
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1 border rounded-lg text-sm ${
                                currentPage === page
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          )
                        })}
                      </div>
                      <button
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 text-sm"
                      >
                        Next <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
