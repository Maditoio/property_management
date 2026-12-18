'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface TenantLease {
  leaseStart: string
  leaseEnd: string
}

export default function RenewLeasePage() {
  const router = useRouter()
  const params = useParams()
  const [leaseStart, setLeaseStart] = useState('')
  const [leaseEnd, setLeaseEnd] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    const fetchTenant = async () => {
      try {
        const res = await fetch(`/api/tenants/${params.id}`)
        if (res.ok) {
          const data = await res.json()
          const tenant = data.tenant as TenantLease
          setLeaseStart(new Date(tenant.leaseEnd).toISOString().split('T')[0])
          setLeaseEnd(
            new Date(new Date(tenant.leaseEnd).getTime() + 365 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split('T')[0]
          )
        }
      } catch (err) {
        setError('Failed to load tenant data')
      } finally {
        setFetching(false)
      }
    }

    fetchTenant()
  }, [params.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leaseStart || !leaseEnd) {
      setError('Both dates are required')
      return
    }

    if (new Date(leaseEnd) <= new Date(leaseStart)) {
      setError('End date must be after start date')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/tenants/${params.id}/renew-lease`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leaseStart: new Date(leaseStart).toISOString(),
          leaseEnd: new Date(leaseEnd).toISOString(),
          notes,
        }),
      })

      if (res.ok) {
        router.push(`/tenants/${params.id}`)
      } else {
        const data = await res.json()
        setError(data.error || 'Failed to renew lease')
      }
    } catch (err) {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-2xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()}>
            ← Back
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 mt-4">Renew Lease</h1>
          <p className="text-gray-600 mt-2">Set new lease start and end dates</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                New Lease Start Date *
              </label>
              <Input
                type="date"
                value={leaseStart}
                onChange={(e) => setLeaseStart(e.target.value)}
                required
              />
              <p className="text-xs text-gray-600 mt-1">Typically starts from the current lease end date</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                New Lease End Date *
              </label>
              <Input
                type="date"
                value={leaseEnd}
                onChange={(e) => setLeaseEnd(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Notes (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about the lease renewal..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                rows={4}
              />
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={loading}>
                {loading ? 'Processing...' : 'Renew Lease'}
              </Button>
              <Button variant="ghost" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
