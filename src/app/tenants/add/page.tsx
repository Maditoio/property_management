'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface Unit {
  id: string
  name: string
  monthlyRent: number
  tenants: any[]
  property: {
    id: string
    name: string
  }
}

interface Property {
  id: string
  name: string
  address: string
}

interface MatchingTenant {
  id: string
  fullName: string
  email: string | null
  phone: string
  idNumber: string | null
  status: string
  unit: {
    name: string
    property: {
      name: string
    }
  }
}

export default function AddTenantPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [properties, setProperties] = useState<Property[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [filteredUnits, setFilteredUnits] = useState<Unit[]>([])
  const [matchingTenants, setMatchingTenants] = useState<MatchingTenant[]>([])
  const [searching, setSearching] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    idNumber: '',
    documentType: '',
    propertyId: '',
    unitId: '',
    leaseStart: '',
    leaseEnd: '',
    rentDueDay: '1',
    depositAmount: '',
    paymentFrequency: 'MONTHLY',
    advancePaymentMonths: '1',
    whatsappEnabled: false,
  })

  useEffect(() => {
    fetchProperties()
    fetchUnits()
  }, [])

  const searchExistingTenants = useCallback(async () => {
    // Only search if at least one field has enough characters
    const hasEmail = formData.email && formData.email.length >= 3
    const hasIdNumber = formData.idNumber && formData.idNumber.length >= 3

    if (!hasEmail && !hasIdNumber) {
      setMatchingTenants([])
      return
    }

    setSearching(true)
    try {
      const params = new URLSearchParams()
      if (formData.email) params.append('email', formData.email)
      if (formData.idNumber) params.append('idNumber', formData.idNumber)
      const res = await fetch(`/api/tenants/search?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setMatchingTenants(data.tenants || [])
      }
    } catch (err) {
      console.error('Failed to search tenants:', err)
    } finally {
      setSearching(false)
    }
  }, [formData.email, formData.idNumber])

  useEffect(() => {
    if (formData.propertyId) {
      // Filter units by selected property and show only vacant units
      const vacantUnits = units.filter(
        (unit) => 
          unit.property.id === formData.propertyId && 
          unit.tenants.length === 0
      )
      setFilteredUnits(vacantUnits)
    } else {
      setFilteredUnits([])
    }
  }, [formData.propertyId, units])

  // Debounce search for existing tenants
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchExistingTenants()
    }, 500) // Wait 500ms after user stops typing

    return () => clearTimeout(timeoutId)
  }, [formData.email, formData.idNumber, searchExistingTenants])

  const fetchProperties = async () => {
    try {
      const res = await fetch('/api/properties', {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        setProperties(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Failed to fetch properties:', err)
      setProperties([])
    }
  }

  const fetchUnits = async () => {
    try {
      const res = await fetch('/api/units', {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        setUnits(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Failed to fetch units:', err)
      setUnits([])
    }
  }

  const handleUseExistingTenant = (tenant: MatchingTenant) => {
    setFormData({
      ...formData,
      fullName: tenant.fullName,
      email: tenant.email || '',
      phone: tenant.phone,
      idNumber: tenant.idNumber || '',
    })
    setMatchingTenants([])
  }

  const proceedWithSubmission = async () => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      console.log('Submitting tenant data:', formData)
      
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      console.log('Response status:', res.status)
      
      if (res.ok) {
        const data = await res.json()
        console.log('Tenant created successfully:', data)
        toast.success('Tenant added successfully!')
        router.push('/tenants')
      } else {
        const data = await res.json()
        console.error('Failed to create tenant:', data)
        const errorMsg = data.error || 'Failed to create tenant'
        setError(errorMsg)
        toast.error(errorMsg)
      }
    } catch (err) {
      console.error('Submit error:', err)
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // If there are matching tenants and dialog not yet shown, show confirmation dialog
    if (matchingTenants.length > 0 && !showConfirmDialog) {
      setShowConfirmDialog(true)
      return
    }

    // If confirmation dialog is shown, this means user clicked confirm button
    // Otherwise, proceed normally
    await proceedWithSubmission()
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">Add New Tenant</h1>
          <p className="text-gray-700 mt-2">Register a new tenant for a unit</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-xl text-red-700 text-sm font-medium">
                {error}
              </div>
            )}
            {success && (
              <div className="p-4 bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-300 rounded-xl text-green-700 text-sm font-medium">
                {success}
              </div>
            )}

            {/* Matching Tenants Panel */}
            {(matchingTenants.length > 0 || searching) && (
              <div className="rounded-2xl border border-amber-200 bg-white shadow-sm overflow-hidden">
                <div className="px-5 py-4 bg-linear-to-r from-amber-50 to-orange-50 border-b border-amber-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.721-1.36 3.486 0l6.518 11.596c.75 1.335-.213 3.005-1.742 3.005H3.48c-1.53 0-2.492-1.67-1.743-3.005L8.257 3.1zM11 14a1 1 0 10-2 0 1 1 0 002 0zm-1-2a1 1 0 01-1-1V7a1 1 0 112 0v4a1 1 0 01-1 1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-amber-900">Possible duplicate tenants</h3>
                        <p className="text-sm text-amber-800">We check by email and ID number to reduce multiple profiles.</p>
                      </div>
                    </div>
                    {matchingTenants.length > 0 && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                        {matchingTenants.length} match{matchingTenants.length > 1 ? 'es' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5">
                  {searching && (
                    <div className="flex items-center gap-3 text-sm text-amber-700 mb-4">
                      <div className="h-5 w-5 rounded-full border-2 border-amber-300 border-t-transparent animate-spin" />
                      <span>Searching for existing tenants…</span>
                    </div>
                  )}

                  {matchingTenants.length > 0 && (
                    <div className="grid gap-3">
                      {matchingTenants.map((tenant) => (
                        <div key={tenant.id} className="rounded-xl border border-gray-200 bg-white p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start gap-4">
                            <div className="h-12 w-12 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center text-sm font-semibold">
                              {tenant.fullName
                                .split(' ')
                                .slice(0, 2)
                                .map((n) => n[0])
                                .join('')
                                .toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-semibold text-gray-900">{tenant.fullName}</h4>
                                <span className={`text-[11px] px-2 py-0.5 rounded-full ${
                                  tenant.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
                                }`}>
                                  {tenant.status}
                                </span>
                              </div>
                              <p className="text-xs text-gray-600 mt-0.5">{tenant.unit.property.name} • {tenant.unit.name}</p>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
                                <div className="text-xs text-gray-500 min-w-0">
                                  <span className="block text-[11px] uppercase tracking-wide text-gray-400">Email</span>
                                  <span
                                    className="block text-gray-700 truncate"
                                    title={tenant.email || '—'}
                                  >
                                    {tenant.email || '—'}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 min-w-0">
                                  <span className="block text-[11px] uppercase tracking-wide text-gray-400">Phone</span>
                                  <span
                                    className="block text-gray-700 truncate"
                                    title={tenant.phone || '—'}
                                  >
                                    {tenant.phone || '—'}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 min-w-0">
                                  <span className="block text-[11px] uppercase tracking-wide text-gray-400">ID Number</span>
                                  <span
                                    className="block text-gray-700 truncate"
                                    title={tenant.idNumber || '—'}
                                  >
                                    {tenant.idNumber || '—'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0">
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => handleUseExistingTenant(tenant)}
                                className="text-xs whitespace-nowrap"
                              >
                                Use Info
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Confirmation Modal */}
            {showConfirmDialog && matchingTenants.length > 0 && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-gray-200">
                  <div className="p-5 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M18 10A8 8 0 11 2 10a8 8 0 0116 0zm-8-4a1 1 0 00-1 1v3a1 1 0 102 0V7a1 1 0 00-1-1zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">Confirm duplicate creation</h3>
                        <p className="text-sm text-gray-600">This tenant appears to already exist.</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 text-sm text-gray-700">
                    Creating a duplicate profile can cause billing and communication issues. Continue only if you are sure this is a different person.
                  </div>
                  <div className="p-5 pt-0 flex flex-col sm:flex-row gap-2">
                    <Button
                      type="button"
                      onClick={async () => {
                        setShowConfirmDialog(false)
                        setMatchingTenants([])
                        await proceedWithSubmission()
                      }}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Create New Profile
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setShowConfirmDialog(false)}
                    >
                      Review Matches
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <Input
              label="Full Name"
              placeholder="John Doe"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />

            <Input
              label="Phone Number"
              type="tel"
              placeholder="+1234567890"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />

            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
              <input
                type="checkbox"
                id="whatsappEnabled"
                checked={formData.whatsappEnabled}
                onChange={(e) => setFormData({ ...formData, whatsappEnabled: e.target.checked })}
                className="w-5 h-5 text-green-600 border-green-300 rounded focus:ring-green-500"
              />
              <label htmlFor="whatsappEnabled" className="flex-1 cursor-pointer">
                <div className="text-sm font-semibold text-green-900 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                  </svg>
                  Enable WhatsApp Notifications
                </div>
                <p className="text-xs text-green-700 mt-1">
                  Send payment reminders and late payment alerts via WhatsApp
                </p>
              </label>
            </div>

            <Input
              label="Email (Optional)"
              type="email"
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Document Type (Optional)
              </label>
              <select
                value={formData.documentType}
                onChange={(e) => setFormData({ ...formData, documentType: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
              >
                <option value="">Select document type...</option>
                <option value="passport">Passport</option>
                <option value="national_id">National ID</option>
                <option value="carte_electeur">Carte d'Électeur</option>
                <option value="drivers_license">Driver's License</option>
                <option value="residence_permit">Residence Permit</option>
                <option value="other">Other</option>
              </select>
            </div>

            <Input
              label="ID/Document Number (Optional)"
              placeholder="ID or Passport Number"
              value={formData.idNumber}
              onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
            />

            <div className="border-t border-gray-200 pt-6 mt-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Unit Assignment</h3>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Property *
                </label>
                <select
                  value={formData.propertyId}
                  onChange={(e) => setFormData({ ...formData, propertyId: e.target.value, unitId: '' })}
                  className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  required
                >
                  <option value="">Choose a property...</option>
                  {properties.map((property) => (
                    <option key={property.id} value={property.id}>
                      {property.name} - {property.address}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {formData.propertyId && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Vacant Unit *
                </label>
                <select
                  value={formData.unitId}
                  onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  required
                >
                  <option value="">Choose a unit...</option>
                  {filteredUnits.length === 0 ? (
                    <option value="" disabled>No vacant units available</option>
                  ) : (
                    filteredUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name} - ${unit.monthlyRent.toLocaleString()}/month
                      </option>
                    ))
                  )}
                </select>
                {filteredUnits.length === 0 && (
                  <p className="mt-2 text-sm text-amber-600">⚠️ All units in this property are currently occupied</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Lease Start Date"
                type="date"
                value={formData.leaseStart}
                onChange={(e) => setFormData({ ...formData, leaseStart: e.target.value })}
                required
              />

              <Input
                label="Lease End Date"
                type="date"
                value={formData.leaseEnd}
                onChange={(e) => setFormData({ ...formData, leaseEnd: e.target.value })}
                required
              />
            </div>

            <Input
              label="Rent Due Day"
              type="number"
              min="1"
              max="31"
              placeholder="1"
              value={formData.rentDueDay}
              onChange={(e) => setFormData({ ...formData, rentDueDay: e.target.value })}
              required
            />

            <Input
              label="Deposit Amount (Optional)"
              type="number"
              min="0"
              step="0.01"
              placeholder="Enter deposit amount"
              value={formData.depositAmount}
              onChange={(e) => setFormData({ ...formData, depositAmount: e.target.value })}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Frequency
              </label>
              <select
                value={formData.paymentFrequency}
                onChange={(e) => setFormData({ ...formData, paymentFrequency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              >
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly (Every 3 months)</option>
                <option value="SEMI_ANNUALLY">Semi-Annually (Every 6 months)</option>
                <option value="ANNUALLY">Annually (Yearly)</option>
                <option value="BIANNUALLY">Bi-Annually (Every 2 years)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">How often rent is due</p>
            </div>

            <Input
              label="Advance Payment Coverage"
              type="number"
              min="1"
              max="24"
              placeholder="1"
              value={formData.advancePaymentMonths}
              onChange={(e) => setFormData({ ...formData, advancePaymentMonths: e.target.value })}
              required
            />
            <p className="text-xs text-gray-500 -mt-2">Number of months covered per payment (e.g., pay 3 months at once)</p>

            <div className="flex gap-4 pt-2">
              <Button 
                type="submit" 
                disabled={loading || !formData.propertyId || !formData.unitId} 
                className="flex-1"
              >
                {loading ? 'Creating...' : 'Create Tenant'}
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
            
            {!formData.propertyId && (
              <p className="text-sm text-gray-500 text-center">Please select a property first</p>
            )}
            {formData.propertyId && !formData.unitId && filteredUnits.length > 0 && (
              <p className="text-sm text-gray-500 text-center">Please select a unit</p>
            )}
          </form>
        </Card>
      </div>
    </div>
  )
}
