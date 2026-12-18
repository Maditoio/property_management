'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'
import { MoreVertical, Plus, Edit2, Trash2, Upload, DollarSign, AlertCircle, CheckCircle, FileText, MapPin, Zap, Eye } from 'lucide-react'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface Unit {
  id: string
  name: string
  monthlyRent: number
  size: number | null
  bedrooms: number | null
  bathrooms: number | null
  status: string
  floor: string | null
  blockSection: string | null
  tenants: Array<{
    id: string
    fullName: string
    status: string
  }>
}

interface Property {
  id: string
  name: string
  address: string
  type: string
  description: string | null
  imageData: string | null
  imageType: string | null
  createdAt: string
  units: Unit[]
}

interface UnitFormData {
  name: string
  monthlyRent: string
  size: string
  bedrooms: string
  bathrooms: string
}

export default function PropertyDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [showUnitModal, setShowUnitModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [showBulkPaymentModal, setShowBulkPaymentModal] = useState(false)
  const [showUnitsMenu, setShowUnitsMenu] = useState(false)
  const [unitMenuOpen, setUnitMenuOpen] = useState<string | null>(null)
  const [bulkPaymentLoading, setBulkPaymentLoading] = useState(false)
  const [bulkPaymentError, setBulkPaymentError] = useState('')
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [unitFormData, setUnitFormData] = useState({
    name: '',
    monthlyRent: '',
    deposit: '',
    size: '',
    bedrooms: '',
    bathrooms: '',
    floor: '',
  })
  const [bulkFormData, setBulkFormData] = useState({
    namingConvention: 'Unit',
    startNumber: '1',
    count: '5',
    monthlyRent: '',
    deposit: '',
    size: '',
    bedrooms: '',
    bathrooms: '',
    floor: '',
  })
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    type: '',
    description: '',
  })
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [expenseFormData, setExpenseFormData] = useState({
    description: '',
    amount: '',
    category: 'MAINTENANCE',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    notes: '',
    unitId: '',
    isPropertyWide: false,
  })
  const [expenseLoading, setExpenseLoading] = useState(false)
  const [expenseError, setExpenseError] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated' && params.id) {
      fetchProperty()
    }
  }, [status, params.id])

  const fetchProperty = async () => {
    try {
      const res = await fetch(`/api/properties/${params.id}`)
      if (res.ok) {
        const data = await res.json()
        setProperty(data)
        setFormData({
          name: data.name,
          address: data.address,
          type: data.type,
          description: data.description || '',
        })
      } else {
        router.push('/properties')
      }
    } catch (error) {
      console.error('Failed to fetch property:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await uploadImage(file)
  }

  const uploadImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      const error = 'Please select a valid image file'
      setUploadError(error)
      toast.error(error)
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      const error = 'Image must be smaller than 5MB'
      setUploadError(error)
      toast.error(error)
      return
    }

    setUploadingImage(true)
    setUploadError('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch(`/api/properties/${params.id}/image`, {
        method: 'POST',
        body: formData,
      })

      if (res.ok) {
        await fetchProperty()
        toast.success('Property image uploaded successfully!')
      } else {
        const data = await res.json()
        const error = data.error || 'Failed to upload image'
        setUploadError(error)
        toast.error(error)
      }
    } catch (error) {
      console.error('Failed to upload image:', error)
      const errorMsg = 'Failed to upload image. Please try again.'
      setUploadError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      uploadImage(file)
    }
  }

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/properties/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        await fetchProperty()
        setIsEditing(false)
        toast.success('Property updated successfully!')
      } else {
        toast.error('Failed to update property')
      }
    } catch (error) {
      console.error('Failed to update property:', error)
      toast.error('Failed to update property')
    }
  }

  const openAddUnitModal = () => {
    setEditingUnit(null)
    setUnitFormData({
      name: '',
      monthlyRent: '',
      deposit: '',
      size: '',
      bedrooms: '',
      bathrooms: '',
      floor: '',
    })
    setShowUnitModal(true)
  }

  const openEditUnitModal = (unit: Unit) => {
    setEditingUnit(unit)
    setUnitFormData({
      name: unit.name,
      monthlyRent: unit.monthlyRent.toString(),
      deposit: (unit as any).deposit?.toString() || '',
      size: unit.size?.toString() || '',
      bedrooms: unit.bedrooms?.toString() || '',
      bathrooms: unit.bathrooms?.toString() || '',
      floor: unit.floor || '',
    })
    setShowUnitModal(true)
  }

  const handleUnitSubmit = async () => {
    try {
      if (editingUnit) {
        // Update existing unit
        const res = await fetch(`/api/units/${editingUnit.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(unitFormData),
        })

        if (res.ok) {
          await fetchProperty()
          setShowUnitModal(false)
          toast.success('Unit updated successfully!')
        } else {
          toast.error('Failed to update unit')
        }
      } else {
        // Create new unit
        const res = await fetch('/api/units', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...unitFormData,
            propertyId: params.id,
          }),
        })

        if (res.ok) {
          await fetchProperty()
          setShowUnitModal(false)
          toast.success('Unit created successfully!')
        } else {
          toast.error('Failed to create unit')
        }
      }
    } catch (error) {
      console.error('Failed to save unit:', error)
      toast.error('Failed to save unit')
    }
  }

  const handleDeleteUnit = async (unitId: string) => {
    if (!confirm('Are you sure you want to delete this unit?')) return

    try {
      const res = await fetch(`/api/units/${unitId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        await fetchProperty()
        toast.success('Unit deleted successfully!')
      } else {
        toast.error('Failed to delete unit')
      }
    } catch (error) {
      console.error('Failed to delete unit:', error)
      toast.error('Failed to delete unit')
    }
  }

  const handleBulkCreate = async () => {
    const { namingConvention, startNumber, count, monthlyRent, deposit, size, bedrooms, bathrooms, floor } = bulkFormData
    
    if (!monthlyRent || !count) {
      toast.error('Please fill in required fields (Monthly Rent and Unit Count)')
      return
    }

    const startNum = parseInt(startNumber) || 1
    const unitCount = parseInt(count) || 1

    try {
      // Create units sequentially
      for (let i = 0; i < unitCount; i++) {
        const unitNumber = startNum + i
        const unitName = `${namingConvention} ${unitNumber}`

        await fetch('/api/units', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            propertyId: params.id,
            name: unitName,
            monthlyRent,
            deposit: deposit || '0',
            size: size || '',
            bedrooms: bedrooms || '',
            bathrooms: bathrooms || '',
            floor: floor || '',
          }),
        })
      }

      // Reset and close
      setBulkFormData({
        namingConvention: 'Unit',
        startNumber: '1',
        count: '5',
        monthlyRent: '',
        deposit: '',
        size: '',
        bedrooms: '',
        bathrooms: '',
        floor: '',
      })
      setShowBulkModal(false)
      await fetchProperty()
      toast.success(`Successfully created ${unitCount} unit(s)!`)
    } catch (error) {
      console.error('Failed to create units:', error)
      toast.error('Failed to create units')
    }
  }

  const handleBulkPaymentUpdate = async (paymentType: string, status: string) => {
    setBulkPaymentLoading(true)
    setBulkPaymentError('')
    
    try {
      const response = await fetch(`/api/properties/${params.id}/bulk-payment-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentType, status }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to update payments')
      }

      const data = await response.json()
      toast.success(`Successfully updated ${data.updatedCount} payment(s). Confirmation emails sent to tenants.`)
      setShowBulkPaymentModal(false)
    } catch (error: any) {
      const errorMsg = error.message || 'Failed to update payments'
      setBulkPaymentError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setBulkPaymentLoading(false)
    }
  }



  const handleAddExpense = async () => {
    if (!expenseFormData.description || !expenseFormData.amount || (!expenseFormData.unitId && !expenseFormData.isPropertyWide)) {
      setExpenseError('Please select a unit or mark as property-wide, and fill in all required fields')
      toast.error('Please fill in all required fields')
      return
    }

    setExpenseLoading(true)
    setExpenseError('')
    
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...expenseFormData,
          amount: parseFloat(expenseFormData.amount),
          propertyId: params.id,
        }),
      })

      if (res.ok) {
        toast.success('Expense added successfully!')
        setShowExpenseModal(false)
        setExpenseFormData({
          description: '',
          amount: '',
          category: 'MAINTENANCE',
          date: new Date().toISOString().split('T')[0],
          vendor: '',
          notes: '',
          unitId: '',
          isPropertyWide: false,
        })
        setExpenseError('')
      } else {
        const error = await res.json()
        const errorMsg = error.error || 'Failed to add expense'
        setExpenseError(errorMsg)
        toast.error(errorMsg)
      }
    } catch (error) {
      console.error('Failed to add expense:', error)
      const errorMsg = 'Failed to add expense'
      setExpenseError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setExpenseLoading(false)
    }
  }



  if (loading || !property) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  const totalUnits = property.units.length
  const occupiedUnits = property.units.filter(u => u.tenants.length > 0).length
  const potentialRevenue = property.units.reduce(
    (sum, unit) => sum + (typeof unit.monthlyRent === 'number' ? unit.monthlyRent : 0),
    0
  )
  const actualRevenue = property.units.reduce(
    (sum, unit) => sum + (unit.tenants.length > 0 && typeof unit.monthlyRent === 'number' ? unit.monthlyRent : 0),
    0
  )
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => router.back()}>
              ← Back
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              {property.name}
            </h1>
          </div>
          <Button onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? 'Cancel Edit' : 'Edit Property'}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Property Image & Details */}
          <div className="lg:col-span-1 space-y-6">
            {/* Property Image */}
            <Card className="overflow-hidden">
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`aspect-square flex items-center justify-center transition-all duration-200 cursor-pointer ${
                  dragActive
                    ? 'bg-red-100 border-2 border-red-500'
                    : property.imageData
                      ? 'bg-gradient-to-br from-gray-100 to-gray-50'
                      : 'bg-gradient-to-br from-red-100 via-pink-100 to-purple-100'
                }`}
                onClick={() => !uploadingImage && fileInputRef.current?.click()}
              >
                {property.imageData ? (
                  <img
                    src={`data:${property.imageType || 'image/jpeg'};base64,${property.imageData}`}
                    alt={`${property.name} image`}
                    className="h-full w-full object-cover hover:opacity-90 transition-opacity"
                  />
                ) : (
                  <div className="text-center">
                    <div className="text-6xl mb-3 animate-bounce">📸</div>
                    <p className="text-gray-700 font-semibold mb-1">Drop image here or click</p>
                    <p className="text-sm text-gray-500">JPEG, PNG, WebP or GIF</p>
                    <p className="text-xs text-gray-400 mt-2">Max 5MB</p>
                  </div>
                )}
              </div>
              <div className="p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                {uploadError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm mb-3">
                    {uploadError}
                  </div>
                )}
                <Button
                  variant={property.imageData ? 'secondary' : 'primary'}
                  size="sm"
                  className="w-full"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingImage ? 'Uploading...' : property.imageData ? 'Change Image' : 'Upload Image'}
                </Button>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg">
                  <span className="text-sm text-gray-600">Total Units</span>
                  <span className="text-lg font-bold text-gray-900">{totalUnits}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg">
                  <span className="text-sm text-gray-600">Occupied</span>
                  <span className="text-lg font-bold text-green-600">{occupiedUnits}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg">
                  <span className="text-sm text-gray-600">Occupancy Rate</span>
                  <span className="text-lg font-bold text-gray-900">{occupancyRate}%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg">
                  <span className="text-sm text-gray-600">Potential Revenue</span>
                  <span className="text-lg font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                    ${potentialRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg">
                  <span className="text-sm text-gray-600">Actual Revenue</span>
                  <span className="text-lg font-bold text-green-600">
                    ${actualRevenue.toLocaleString()}
                  </span>
                </div>
              </div>
            </Card>

            {/* Property Type */}
            <Card>
              <h3 className="text-lg font-bold text-gray-900 mb-3">Property Type</h3>
              <span className="inline-block px-4 py-2 bg-gradient-to-r from-red-100 to-pink-100 text-red-700 rounded-full text-sm font-semibold capitalize">
                {property.type}
              </span>
            </Card>
          </div>

          {/* Right Column - Details & Units */}
          <div className="lg:col-span-2 space-y-6">
            {/* Property Details */}
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">Property Details</h3>
              </div>

              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Property Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Address
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Property Type
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    >
                      <option value="apartment">Apartment</option>
                      <option value="house">House</option>
                      <option value="building">Building</option>
                      <option value="commercial">Commercial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={handleUpdate}>Save Changes</Button>
                    <Button variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Address</p>
                    <p className="text-gray-900 font-medium flex items-center gap-2"><MapPin size={16} /> {property.address}</p>
                  </div>
                  {property.description && (
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Description</p>
                      <p className="text-gray-700">{property.description}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Created</p>
                    <p className="text-gray-700">{new Date(property.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              )}
            </Card>

            {/* Units & Payments */}
            <Card>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">Units ({totalUnits})</h3>
                <div className="flex gap-2">
                  <Button size="sm" onClick={openAddUnitModal} className="flex items-center gap-2"><Plus size={16} /> Add Unit</Button>
                  <div className="relative">
                    <button
                      onClick={() => setShowUnitsMenu(!showUnitsMenu)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-all text-gray-600 hover:text-gray-900"
                    >
                      <MoreVertical size={20} />
                    </button>
                    {showUnitsMenu && (
                      <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                        <button
                          onClick={() => {
                            setShowBulkModal(true)
                            setShowUnitsMenu(false)
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 border-b border-gray-100 flex items-center gap-2"
                        >
                          <Zap size={16} /> Bulk Add Units
                        </button>
                        <button
                          onClick={() => {
                            router.push(`/properties/${property.id}/payments`)
                            setShowUnitsMenu(false)
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 border-b border-gray-100 flex items-center gap-2"
                        >
                          <Eye size={16} /> View All Payments
                        </button>
                        <button
                          onClick={() => {
                            setShowBulkPaymentModal(true)
                            setShowUnitsMenu(false)
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 border-b border-gray-100 flex items-center gap-2"
                        >
                          <DollarSign size={16} /> Bulk Payment Update
                        </button>
                        <button
                          onClick={() => {
                            setShowExpenseModal(true)
                            setShowUnitsMenu(false)
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2"
                        >
                          <FileText size={16} /> Add Expense
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Group units by floor */}
                {(() => {
                  // Group units by floor
                  const grouped = property.units.reduce((acc, unit) => {
                    const floorKey = unit.floor || 'No Floor Assigned'
                    if (!acc[floorKey]) acc[floorKey] = []
                    acc[floorKey].push(unit)
                    return acc
                  }, {} as Record<string, Unit[]>)

                  // Sort floor keys
                  const sortedFloors = Object.keys(grouped).sort((a, b) => {
                    if (a === 'No Floor Assigned') return 1
                    if (b === 'No Floor Assigned') return -1
                    if (a === 'Rooftop') return 1
                    if (b === 'Rooftop') return -1
                    if (a === 'Basement') return 1
                    if (b === 'Basement') return -1
                    if (a === 'Ground Floor') return -1
                    if (b === 'Ground Floor') return 1
                    const aNum = parseInt(a.match(/\d+/)?.[0] || '0')
                    const bNum = parseInt(b.match(/\d+/)?.[0] || '0')
                    return aNum - bNum
                  })

                  return sortedFloors.map(floor => (
                    <div key={floor} className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-gradient-to-r from-red-200 to-pink-200"></div>
                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide px-3 py-1 bg-gradient-to-r from-red-50 to-pink-50 rounded-full">
                          {floor}
                        </h3>
                        <div className="h-px flex-1 bg-gradient-to-r from-pink-200 to-red-200"></div>
                      </div>
                      {grouped[floor].map((unit) => (
                  <div
                    key={unit.id}
                    className="p-4 border border-gray-200 rounded-lg hover:border-red-300 transition-all duration-200 bg-white"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h4 className="text-base font-semibold text-gray-900">{unit.name}</h4>
                          {unit.floor && (
                            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
                              {unit.floor}
                            </span>
                          )}
                          {unit.tenants.length > 0 ? (
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                              Occupied
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold">
                              Vacant
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div>
                            <p className="text-gray-500 text-xs">Monthly Rent</p>
                            <p className="font-semibold text-gray-900">${unit.monthlyRent != null && !isNaN(unit.monthlyRent) ? unit.monthlyRent.toLocaleString() : '0'}</p>
                          </div>
                          {unit.size && (
                            <div>
                              <p className="text-gray-500 text-xs">Size</p>
                              <p className="font-semibold text-gray-900">{unit.size} sq ft</p>
                            </div>
                          )}
                          {unit.bedrooms && (
                            <div>
                              <p className="text-gray-500 text-xs">Bedrooms</p>
                              <p className="font-semibold text-gray-900">{unit.bedrooms}</p>
                            </div>
                          )}
                          {unit.bathrooms && (
                            <div>
                              <p className="text-gray-500 text-xs">Bathrooms</p>
                              <p className="font-semibold text-gray-900">{unit.bathrooms}</p>
                            </div>
                          )}
                        </div>
                        {unit.tenants.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <p className="text-xs text-gray-500 mb-1">Current Tenant</p>
                            <p className="text-sm font-semibold text-gray-900">{unit.tenants[0].fullName}</p>
                          </div>
                        )}
                      </div>
                      <div className="relative ml-4">
                        <button
                          onClick={() => setUnitMenuOpen(unitMenuOpen === unit.id ? null : unit.id)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-all text-gray-600 hover:text-gray-900"
                        >
                          <MoreVertical size={20} />
                        </button>
                        {unitMenuOpen === unit.id && (
                          <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                            <button
                              onClick={() => {
                                openEditUnitModal(unit)
                                setUnitMenuOpen(null)
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 border-b border-gray-100 flex items-center gap-2"
                            >
                              <Edit2 size={16} /> Edit
                            </button>
                            <button
                              onClick={() => {
                                handleDeleteUnit(unit.id)
                                setUnitMenuOpen(null)
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-red-600 flex items-center gap-2"
                            >
                              <Trash2 size={16} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                    </div>
                  ))
                })()}
              </div>
            </Card>
          </div>
        </div>

        {/* Expense Modal */}
        {showExpenseModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Add Expense</h2>
                <p className="text-gray-600 text-sm mt-2">Record a new property expense</p>
              </div>

              {expenseError && (
                <div className="p-4 mx-6 mt-4 flex items-center gap-3 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700">{expenseError}</p>
                </div>
              )}
              
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Apply To *</label>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        checked={expenseFormData.isPropertyWide}
                        onChange={() =>
                          setExpenseFormData({ ...expenseFormData, isPropertyWide: true, unitId: '' })
                        }
                        className="w-4 h-4"
                      />
                      <span className="text-sm text-gray-700">Entire Property</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        checked={!expenseFormData.isPropertyWide}
                        onChange={() =>
                          setExpenseFormData({ ...expenseFormData, isPropertyWide: false })
                        }
                        className="w-4 h-4"
                      />
                      <span className="text-sm text-gray-700">Specific Unit</span>
                    </label>
                  </div>
                  {!expenseFormData.isPropertyWide && (
                    <select
                      value={expenseFormData.unitId}
                      onChange={(e) =>
                        setExpenseFormData({ ...expenseFormData, unitId: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mt-3"
                    >
                      <option value="">Select a unit</option>
                      {property?.units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <input
                    type="text"
                    value={expenseFormData.description}
                    onChange={(e) =>
                      setExpenseFormData({ ...expenseFormData, description: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Roof repair"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Amount</label>
                    <input
                      type="number"
                      step="0.01"
                      value={expenseFormData.amount}
                      onChange={(e) =>
                        setExpenseFormData({ ...expenseFormData, amount: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={expenseFormData.category}
                      onChange={(e) =>
                        setExpenseFormData({ ...expenseFormData, category: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                    <input
                      type="date"
                      value={expenseFormData.date}
                      onChange={(e) =>
                        setExpenseFormData({ ...expenseFormData, date: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Vendor</label>
                    <input
                      type="text"
                      value={expenseFormData.vendor}
                      onChange={(e) =>
                        setExpenseFormData({ ...expenseFormData, vendor: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Home Depot"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    value={expenseFormData.notes}
                    onChange={(e) =>
                      setExpenseFormData({ ...expenseFormData, notes: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Additional details..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                <button
                  onClick={() => setShowExpenseModal(false)}
                  disabled={expenseLoading}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddExpense}
                  disabled={expenseLoading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:bg-gray-400 flex items-center gap-2"
                >
                  {expenseLoading ? <>Adding...</> : <>Add Expense</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Unit Creation Modal */}
        {showBulkModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent flex items-center gap-2">
                  <Zap size={24} /> Bulk Add Units
                </h2>
                <p className="text-gray-600 text-sm mt-2">Quickly create multiple units with automatic numbering</p>
              </div>
              
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Naming Convention *
                    </label>
                    <select
                      value={bulkFormData.namingConvention}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, namingConvention: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    >
                      <option value="Unit">Unit</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Room">Room</option>
                      <option value="Suite">Suite</option>
                      <option value="Flat">Flat</option>
                      <option value="#">#</option>
                    </select>
                  </div>

                  <Input
                    label="Starting Number *"
                    type="number"
                    placeholder="1"
                    value={bulkFormData.startNumber}
                    onChange={(e) => setBulkFormData({ ...bulkFormData, startNumber: e.target.value })}
                    required
                  />
                </div>

                <Input
                  label="Number of Units to Create *"
                  type="number"
                  placeholder="5"
                  value={bulkFormData.count}
                  onChange={(e) => setBulkFormData({ ...bulkFormData, count: e.target.value })}
                  required
                />

                <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Preview:</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: Math.min(parseInt(bulkFormData.count) || 0, 10) }, (_, i) => {
                      const num = (parseInt(bulkFormData.startNumber) || 1) + i
                      return (
                        <span key={i} className="px-3 py-1 bg-white rounded-lg text-sm font-medium text-gray-700 shadow-sm">
                          {bulkFormData.namingConvention} {num}
                        </span>
                      )
                    })}
                    {parseInt(bulkFormData.count) > 10 && (
                      <span className="px-3 py-1 text-sm text-gray-500">...and {parseInt(bulkFormData.count) - 10} more</span>
                    )}
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 mt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Default Values for All Units</p>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Floor
                    </label>
                    <select
                      value={bulkFormData.floor}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, floor: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 mb-4"
                    >
                      <option value="">Select Floor (Optional)</option>
                      <option value="Ground Floor">Ground Floor</option>
                      <option value="Floor 1">Floor 1</option>
                      <option value="Floor 2">Floor 2</option>
                      <option value="Floor 3">Floor 3</option>
                      <option value="Floor 4">Floor 4</option>
                      <option value="Floor 5">Floor 5</option>
                      <option value="Floor 6">Floor 6</option>
                      <option value="Floor 7">Floor 7</option>
                      <option value="Floor 8">Floor 8</option>
                      <option value="Floor 9">Floor 9</option>
                      <option value="Floor 10">Floor 10</option>
                      <option value="Basement">Basement</option>
                      <option value="Rooftop">Rooftop</option>
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Monthly Rent *"
                      type="number"
                      step="0.01"
                      placeholder="1500.00"
                      value={bulkFormData.monthlyRent}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, monthlyRent: e.target.value })}
                      required
                    />

                    <Input
                      label="Deposit"
                      type="number"
                      step="0.01"
                      placeholder="1000.00"
                      value={bulkFormData.deposit}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, deposit: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <Input
                      label="Size (sq ft)"
                      type="number"
                      placeholder="800"
                      value={bulkFormData.size}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, size: e.target.value })}
                    />

                    <Input
                      label="Bedrooms"
                      type="number"
                      placeholder="2"
                      value={bulkFormData.bedrooms}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, bedrooms: e.target.value })}
                    />

                    <Input
                      label="Bathrooms"
                      type="number"
                      placeholder="1"
                      value={bulkFormData.bathrooms}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, bathrooms: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                <Button variant="ghost" onClick={() => setShowBulkModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleBulkCreate}>
                  ⚡ Create {bulkFormData.count || 0} Units
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Unit Modal */}
        {showUnitModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                  {editingUnit ? 'Edit Unit' : 'Add New Unit'}
                </h2>
              </div>
              
              <div className="p-6 space-y-4">
                <Input
                  label="Unit Name *"
                  placeholder="e.g., Unit 101, Apt A"
                  value={unitFormData.name}
                  onChange={(e) => setUnitFormData({ ...unitFormData, name: e.target.value })}
                  required
                />

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Floor
                  </label>
                  <select
                    value={unitFormData.floor}
                    onChange={(e) => setUnitFormData({ ...unitFormData, floor: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                  >
                    <option value="">Select Floor (Optional)</option>
                    <option value="Ground Floor">Ground Floor</option>
                    <option value="Floor 1">Floor 1</option>
                    <option value="Floor 2">Floor 2</option>
                    <option value="Floor 3">Floor 3</option>
                    <option value="Floor 4">Floor 4</option>
                    <option value="Floor 5">Floor 5</option>
                    <option value="Floor 6">Floor 6</option>
                    <option value="Floor 7">Floor 7</option>
                    <option value="Floor 8">Floor 8</option>
                    <option value="Floor 9">Floor 9</option>
                    <option value="Floor 10">Floor 10</option>
                    <option value="Basement">Basement</option>
                    <option value="Rooftop">Rooftop</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Monthly Rent *"
                    type="number"
                    step="0.01"
                    placeholder="1500.00"
                    value={unitFormData.monthlyRent}
                    onChange={(e) => setUnitFormData({ ...unitFormData, monthlyRent: e.target.value })}
                    required
                  />

                  <Input
                    label="Deposit"
                    type="number"
                    step="0.01"
                    placeholder="1000.00"
                    value={unitFormData.deposit}
                    onChange={(e) => setUnitFormData({ ...unitFormData, deposit: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <Input
                    label="Size (sq ft)"
                    type="number"
                    placeholder="800"
                    value={unitFormData.size}
                    onChange={(e) => setUnitFormData({ ...unitFormData, size: e.target.value })}
                  />

                  <Input
                    label="Bedrooms"
                    type="number"
                    placeholder="2"
                    value={unitFormData.bedrooms}
                    onChange={(e) => setUnitFormData({ ...unitFormData, bedrooms: e.target.value })}
                  />

                  <Input
                    label="Bathrooms"
                    type="number"
                    placeholder="1"
                    value={unitFormData.bathrooms}
                    onChange={(e) => setUnitFormData({ ...unitFormData, bathrooms: e.target.value })}
                  />
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                <Button variant="ghost" onClick={() => setShowUnitModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUnitSubmit}>
                  {editingUnit ? 'Update Unit' : 'Add Unit'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Payment Update Modal */}
        {showBulkPaymentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                  Bulk Payment Update
                </h2>
                <p className="text-sm text-gray-600 mt-2">
                  Update all unpaid payments for this property at once
                </p>
              </div>
              
              <div className="p-6 space-y-4">
                {bulkPaymentError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                    {bulkPaymentError}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border-2 border-purple-200">
                    <h3 className="font-semibold text-gray-900 mb-2">Mark Deposits as Paid</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      All unpaid security deposits will be marked as paid and tenants will receive confirmation emails.
                    </p>
                    <Button
                      onClick={() => handleBulkPaymentUpdate('DEPOSIT', 'PAID')}
                      disabled={bulkPaymentLoading}
                      className="w-full"
                    >
                      {bulkPaymentLoading ? 'Processing...' : '✅ Confirm All Deposits'}
                    </Button>
                  </div>

                  <div className="p-4 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg border-2 border-red-200">
                    <h3 className="font-semibold text-gray-900 mb-2">Mark Rent as Paid</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      All unpaid rent payments will be marked as paid and tenants will receive confirmation emails.
                    </p>
                    <Button
                      onClick={() => handleBulkPaymentUpdate('RENT', 'PAID')}
                      disabled={bulkPaymentLoading}
                      className="w-full"
                      variant="secondary"
                    >
                      {bulkPaymentLoading ? 'Processing...' : '✅ Confirm All Rent'}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                <Button 
                  variant="ghost" 
                  onClick={() => setShowBulkPaymentModal(false)}
                  disabled={bulkPaymentLoading}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
