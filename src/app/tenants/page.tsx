'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Users } from 'lucide-react'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface Tenant {
  id: string
  fullName: string
  phone: string
  email?: string
  status: string
  idNumber?: string
  documentType?: string
  unit: {
    name: string
    property: {
      name: string
    }
  }
}

export default function TenantsPage() {
  const { status } = useSession()
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterProperty, setFilterProperty] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10
  const [sortBy, setSortBy] = useState<string>('name-asc')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchTenants()
    }
  }, [status])

  const fetchTenants = async () => {
    try {
      const res = await fetch('/api/tenants')
      if (res.ok) {
        const data = await res.json()
        setTenants(Array.isArray(data.tenants) ? data.tenants : [])
      } else {
        setTenants([])
      }
    } catch (error) {
      console.error('Failed to fetch tenants:', error)
      setTenants([])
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

  // Extract unique properties for filters
  const propertyOptions = Array.from(new Set(tenants.map(t => t.unit.property.name)))
  const statusOptions = Array.from(new Set(tenants.map(t => t.status)))

  // Filter and search tenants
  const filtered = tenants.filter(t => {
    const matchesSearch =
      t.fullName.toLowerCase().includes(search.toLowerCase()) ||
      t.phone.toLowerCase().includes(search.toLowerCase()) ||
      (t.email && t.email.toLowerCase().includes(search.toLowerCase()))
    const matchesProperty = filterProperty ? t.unit.property.name === filterProperty : true
    const matchesStatus = filterStatus ? t.status === filterStatus : true
    return matchesSearch && matchesProperty && matchesStatus
  })

  // Sorting
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return a.fullName.localeCompare(b.fullName)
      case 'name-desc':
        return b.fullName.localeCompare(a.fullName)
      case 'status-asc':
        return a.status.localeCompare(b.status)
      case 'status-desc':
        return b.status.localeCompare(a.status)
      case 'property-asc':
        return a.unit.property.name.localeCompare(b.unit.property.name)
      case 'property-desc':
        return b.unit.property.name.localeCompare(a.unit.property.name)
      default:
        return 0
    }
  })

  // Pagination
  const totalPages = Math.ceil(sorted.length / pageSize)
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Tenants</h1>
          <Button onClick={() => router.push('/tenants/add')}>+ Add Tenant</Button>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-wrap gap-4 mb-6 items-start bg-white rounded-2xl shadow-sm px-4 py-4 border border-gray-200">
          <div className="min-w-[200px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Search</label>
            <Input
              placeholder="Name, phone, email..."
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1) }}
              className="w-64 min-w-[200px] h-10 bg-white border-gray-200 focus:ring-red-500 focus:border-red-500 rounded-lg text-sm"
            />
          </div>
          <div className="min-w-[150px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Property</label>
            <select
              value={filterProperty}
              onChange={e => { setFilterProperty(e.target.value); setCurrentPage(1) }}
              className="w-full h-10 px-3 py-2 border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
            >
              <option value="">All</option>
              {propertyOptions.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[120px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1) }}
              className="w-full h-10 px-3 py-2 border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
            >
              <option value="">All</option>
              {statusOptions.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="min-w-[150px] flex flex-col">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="w-full h-10 px-3 py-2 border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
            >
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="property-asc">Property (A-Z)</option>
              <option value="property-desc">Property (Z-A)</option>
              <option value="status-asc">Status (A-Z)</option>
              <option value="status-desc">Status (Z-A)</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card>
            <div className="p-12 text-center">
              <Users size={40} className="mx-auto text-gray-400 mb-3" />
              <p className="text-gray-500 text-lg">No tenants found</p>
              <p className="text-gray-400 text-sm mt-2">Try adjusting your filters or add a new tenant</p>
            </div>
          </Card>
        ) : (
          <>
            {/* Tenants Table */}
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Property</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Unit</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Phone</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Email</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">ID Number</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((tenant) => (
                      <tr
                        key={tenant.id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => router.push(`/tenants/${tenant.id}`)}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-xs font-semibold">
                              {tenant.fullName
                                .split(' ')
                                .slice(0, 2)
                                .map((n) => n[0])
                                .join('')
                                .toUpperCase()}
                            </div>
                            <span className="font-medium text-gray-900 text-sm">{tenant.fullName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-gray-700 text-sm">{tenant.unit.property.name}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-gray-700 text-sm">{tenant.unit.name}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-gray-700 text-sm">{tenant.phone}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-gray-700 text-sm truncate max-w-37.5" title={tenant.email}>
                            {tenant.email || '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-gray-700 text-sm">{tenant.idNumber || '—'}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full ${
                              tenant.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-800'
                                : tenant.status === 'INACTIVE'
                                ? 'bg-gray-100 text-gray-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {tenant.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </Card>

            {/* Pagination */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-6">
              <div className="text-sm text-gray-600">
                Showing {paginated.length === 0 ? '0' : ((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, sorted.length)} of {sorted.length} records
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
          </>
        )}
      </div>
    </div>
  )
}
