'use client'


import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { MoreVertical } from 'lucide-react'
import { Input } from '@/components/ui/Input'

interface Payment {
  id: string
  type?: string
  dueDate: string
  paidDate?: string
  amountDue: number
  amountPaid: number
  status: string
  tenant: {
    fullName: string
  }
  unit: {
    name: string
    property: {
      name: string
    }
  }
}

export default function PaymentsPage() {
    // Revert payment to UNPAID
    const handleRevertPaid = async (ids: string[]) => {
      await fetch(`/api/payments/mark-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentIds: ids, revert: true }),
      })
      setSelectedPayments([])
      fetchPayments()
    }

    // Menu open state for dropdown
    const [menuOpen, setMenuOpen] = useState<string | null>(null)

    // Close menu on outside click
    useEffect(() => {
      const handleClick = (e: MouseEvent) => {
        if ((e.target as HTMLElement).closest('.relative.inline-block.text-left') === null) {
          setMenuOpen(null)
        }
      }
      if (menuOpen) {
        window.addEventListener('mousedown', handleClick)
      }
      return () => {
        window.removeEventListener('mousedown', handleClick)
      }
    }, [menuOpen])
  const { data: session, status } = useSession()
  const router = useRouter()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterProperty, setFilterProperty] = useState('')
  const [filterUnit, setFilterUnit] = useState('')
  const [selectedPayments, setSelectedPayments] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchPayments()
    }
  }, [status])

  const fetchPayments = async () => {
    try {
      const res = await fetch('/api/payments')
      if (res.ok) {
        const data = await res.json()
        setPayments(Array.isArray(data.payments) ? data.payments : [])
      } else {
        setPayments([])
      }
    } catch (error) {
      setPayments([])
    } finally {
      setLoading(false)
    }
  }

  const handleSelectPayment = (id: string) => {
    setSelectedPayments((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    )
  }

  const handleSelectAll = () => {
    if (selectedPayments.length === paginated.length) {
      setSelectedPayments([])
    } else {
      setSelectedPayments(paginated.map((p) => p.id))
    }
  }

  const handleMarkPaid = async (ids: string[]) => {
    await fetch(`/api/payments/mark-paid`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentIds: ids }),
    })
    setSelectedPayments([])
    fetchPayments()
  }

  // Filter/search
  const filtered = payments.filter((p) => {
    const matchesSearch =
      p.unit.name.toLowerCase().includes(search.toLowerCase()) ||
      p.unit.property.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.tenant?.fullName?.toLowerCase().includes(search.toLowerCase()) ?? false)
    const matchesProperty = filterProperty ? p.unit.property.name === filterProperty : true
    const matchesUnit = filterUnit ? p.unit.name === filterUnit : true
    return matchesSearch && matchesProperty && matchesUnit
  })

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize)
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  // Unique properties and units for filters
  const propertyOptions = Array.from(new Set(payments.map((p) => p.unit.property.name)))
  const unitOptions = Array.from(new Set(payments.map((p) => p.unit.name)))

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-green-100 text-green-800'
      case 'PARTIALLY_PAID':
        return 'bg-yellow-100 text-yellow-800'
      case 'LATE':
        return 'bg-red-100 text-red-800'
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
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <Button onClick={() => router.push('/payments/add')}>+ Record Payment</Button>
        </div>
        {/* Filters/Search */}
        <div className="flex flex-wrap gap-4 mb-6 items-start bg-white/70 rounded-2xl shadow-glow px-4 py-4">
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Search</label>
            <Input
              placeholder="Property, unit, or tenant..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="w-64 min-w-[200px] h-12 bg-white/80 border-gray-200 focus:ring-red-500 focus:border-red-500 rounded-xl"
            />
          </div>
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Property</label>
            <select
              value={filterProperty}
              onChange={(e) => {
                setFilterProperty(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full h-12 px-3 py-2 border border-gray-200 bg-white/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
            >
              <option value="">All</option>
              {propertyOptions.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
            <select
              value={filterUnit}
              onChange={(e) => {
                setFilterUnit(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full h-12 px-3 py-2 border border-gray-200 bg-white/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
            >
              <option value="">All</option>
              {unitOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div className="min-w-50 flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Records Per Page</label>
            <select
              value={pageSize.toString()}
              onChange={(e) => {
                setPageSize(parseInt(e.target.value, 10))
                setCurrentPage(1)
              }}
              className="w-full h-12 px-3 py-2 border border-gray-200 bg-white/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="250">250</option>
              <option value="500">500</option>
            </select>
          </div>
        </div>
        {/* Table */}
        <Card>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-red-50 to-pink-50">
                  <th className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selectedPayments.length === paginated.length && paginated.length > 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Property</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Unit</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Tenant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Type</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Due Date</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Amount Due</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Amount Paid</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Current</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center text-gray-500 py-8">No payments found.</td>
                  </tr>
                ) : (
                  paginated.map((p) => {
                    const due = new Date(p.dueDate)
                    const now = new Date()
                    let currentStatus = ''
                    if (p.status === 'PAID') {
                      currentStatus = 'Paid'
                    } else if (due < now) {
                      currentStatus = 'Late'
                    } else {
                      currentStatus = 'Current'
                    }
                    return (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={selectedPayments.includes(p.id)}
                            onChange={() => handleSelectPayment(p.id)}
                          />
                        </td>
                        <td className="px-3 py-2 text-gray-900">{p.unit.property.name}</td>
                        <td className="px-3 py-2 text-gray-900">{p.unit.name}</td>
                        <td className="px-3 py-2 text-gray-900">{p.tenant?.fullName || '-'}</td>
                        <td className="px-3 py-2"><span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-medium">{getPaymentTypeLabel(p.type)}</span></td>
                        <td className="px-3 py-2 text-gray-900">{new Date(p.dueDate).toLocaleDateString()}</td>
                        <td className="px-3 py-2 text-gray-900">${p.amountDue.toLocaleString()}</td>
                        <td className="px-3 py-2 text-gray-900">${p.amountPaid.toLocaleString()}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(p.status)}`}>{p.status.replace('_', ' ')}</span>
                        </td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${currentStatus === 'Paid' ? 'bg-green-100 text-green-700' : currentStatus === 'Late' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{currentStatus}</span>
                        </td>
                        <td className="px-3 py-2">
                          <div className="relative inline-block text-left">
                            <span
                              className="p-2 rounded-full hover:bg-gray-100 cursor-pointer"
                              aria-label="Actions"
                              onClick={() => setMenuOpen(p.id)}
                              tabIndex={0}
                              role="button"
                            >
                              <MoreVertical size={18} className="text-gray-500" />
                            </span>
                            {menuOpen === p.id && (
                              <div className="absolute right-0 mt-2 w-44 bg-white border border-gray-200 rounded-xl shadow-lg z-50">
                                <ul className="py-1">
                                  {p.status !== 'PAID' && (
                                    <li>
                                      <span
                                        className="w-full block text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
                                        onClick={() => { handleMarkPaid([p.id]); setMenuOpen(null); }}
                                        tabIndex={0}
                                        role="menuitem"
                                      >
                                        Mark Paid
                                      </span>
                                    </li>
                                  )}
                                  {p.status === 'PAID' && (
                                    <li>
                                      <span
                                        className="w-full block text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                                        onClick={() => { handleRevertPaid([p.id]); setMenuOpen(null); }}
                                        tabIndex={0}
                                        role="menuitem"
                                      >
                                        Revert to Unpaid
                                      </span>
                                    </li>
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>
                            {/* The handleRevertPaid function is now defined at the top level of PaymentsPage */}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
        {/* Bulk Actions & Pagination */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-6">
          <div>
            {selectedPayments.length > 0 && (
              <Button onClick={() => handleMarkPaid(selectedPayments)}>
                Mark Selected as Paid
              </Button>
            )}
          </div>
          <div className="flex flex-col md:flex-row md:items-center md:justify-end gap-4">
            <div className="text-sm text-gray-600">
              Showing {paginated.length === 0 ? '0' : ((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} records
            </div>
            <div className="flex justify-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="px-3 py-2 text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
