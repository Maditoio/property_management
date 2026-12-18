'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface Property {
  id: string
  name: string
}
interface Unit {
  id: string
  name: string
  monthlyRent: number
}
interface Tenant {
  id: string
  fullName: string
  unit?: {
    name: string
    property: {
      name: string
    }
  }
}

export default function AddPaymentPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [properties, setProperties] = useState<Property[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [unpaidBalance, setUnpaidBalance] = useState<number | null>(null)
  const [autoDueDate, setAutoDueDate] = useState('')
  const [autoAmountDue, setAutoAmountDue] = useState('')
  const [formData, setFormData] = useState({
    propertyId: '',
    unitId: '',
    tenantId: '',
    dueDate: '',
    paidDate: '',
    amountDue: '',
    amountPaid: '',
    notes: '',
  })

  useEffect(() => {
    fetchProperties()
  }, [])

  const fetchProperties = async () => {
    try {
      const res = await fetch('/api/properties')
      if (res.ok) {
        const data = await res.json()
        setProperties(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      setProperties([])
    }
  }

  const fetchUnits = async (propertyId: string) => {
    setUnits([])
    setTenants([])
    setFormData(f => ({ ...f, unitId: '', tenantId: '' }))
    try {
      const res = await fetch(`/api/units?propertyId=${propertyId}`)
      if (res.ok) {
        const data = await res.json()
        setUnits(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      setUnits([])
    }
  }

  const fetchTenants = async (unitId: string) => {
    setTenants([])
    setFormData(f => ({ ...f, tenantId: '' }))
    try {
      const res = await fetch(`/api/tenants?unitId=${unitId}`)
      if (res.ok) {
        const data = await res.json()
        setTenants(Array.isArray(data.tenants) ? data.tenants : [])
      }
    } catch (err) {
      setTenants([])
    }
  }

  const fetchUnpaidBalance = async (tenantId: string, unitId: string) => {
    setUnpaidBalance(null)
    setAutoDueDate('')
    setAutoAmountDue('')
    try {
      const res = await fetch(`/api/payments?tenantId=${tenantId}&unitId=${unitId}&status=UNPAID`)
      if (res.ok) {
        const data = await res.json()
        const unpaid = Array.isArray(data.payments) ? data.payments : []
        const sum = unpaid.reduce((acc: number, p: any) => acc + (p.amountDue - (p.amountPaid || 0)), 0)
        setUnpaidBalance(sum)
        // Use next due date or today
        let nextDue = unpaid.length > 0 ? unpaid[0].dueDate : new Date().toISOString().slice(0, 10)
        setAutoDueDate(nextDue)
        setAutoAmountDue(sum.toString())
        setFormData(f => ({ ...f, dueDate: nextDue, amountDue: sum.toString() }))
      }
    } catch (err) {
      setUnpaidBalance(null)
    }
  }

  // Handlers for selection
  const handlePropertyChange = (propertyId: string) => {
    setFormData(f => ({ ...f, propertyId, unitId: '', tenantId: '' }))
    setUnpaidBalance(null)
    setAutoDueDate('')
    setAutoAmountDue('')
    fetchUnits(propertyId)
  }
  const handleUnitChange = (unitId: string) => {
    setFormData(f => ({ ...f, unitId, tenantId: '' }))
    setUnpaidBalance(null)
    setAutoDueDate('')
    setAutoAmountDue('')
    fetchTenants(unitId)
  }
  const handleTenantChange = (tenantId: string) => {
    setFormData(f => ({ ...f, tenantId }))
    if (tenantId && formData.unitId) {
      fetchUnpaidBalance(tenantId, formData.unitId)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        toast.success('Payment recorded successfully!')
        router.push('/payments')
      } else {
        const data = await res.json()
        const errorMsg = data.error || 'Failed to record payment'
        setError(errorMsg)
        toast.error(errorMsg)
      }
    } catch (err) {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">Record Payment</h1>
          <p className="text-gray-700 mt-2">Record a new rent payment</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-xl text-red-700 text-sm font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Tenant *
              </label>
              <select
                value={formData.tenantId}
                onChange={(e) => handleTenantChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                required
              >
                <option value="">Choose a tenant...</option>
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.fullName}{tenant.unit ? ` - ${tenant.unit.property.name} (${tenant.unit.name})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Due Date"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              required
            />

            <Input
              label="Payment Date (Optional)"
              type="date"
              value={formData.paidDate}
              onChange={(e) => setFormData({ ...formData, paidDate: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Amount Due"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={formData.amountDue}
                onChange={(e) => setFormData({ ...formData, amountDue: e.target.value })}
                required
              />

              <Input
                label="Amount Paid"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={formData.amountPaid}
                onChange={(e) => setFormData({ ...formData, amountPaid: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                placeholder="Additional notes..."
              />
            </div>

            <div className="flex gap-4 pt-2">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Recording...' : 'Record Payment'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.back()}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
