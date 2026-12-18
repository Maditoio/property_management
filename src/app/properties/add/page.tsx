'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface Unit {
  name: string
  floor?: string
  blockSection?: string
  monthlyRent: string
  deposit: string
  bedrooms?: string
  bathrooms?: string
}

const propertyTypes = [
  { value: 'house', label: 'House', icon: '🏡' },
  { value: 'apartment', label: 'Apartment', icon: '🏢' },
  { value: 'building', label: 'Building', icon: '🏗️' },
  { value: 'commercial', label: 'Commercial', icon: '🏪' },
]

const countries = [
  { value: 'United States', label: 'United States 🇺🇸' },
  { value: 'United Kingdom', label: 'United Kingdom 🇬🇧' },
  { value: 'Canada', label: 'Canada 🇨🇦' },
  { value: 'Australia', label: 'Australia 🇦🇺' },
  { value: 'South Africa', label: 'South Africa 🇿🇦' },
  { value: 'Kenya', label: 'Kenya 🇰🇪' },
  { value: 'Nigeria', label: 'Nigeria 🇳🇬' },
  { value: 'Ghana', label: 'Ghana 🇬🇭' },
  { value: 'Tanzania', label: 'Tanzania 🇹🇿' },
  { value: 'Uganda', label: 'Uganda 🇺🇬' },
  { value: 'Rwanda', label: 'Rwanda 🇷🇼' },
  { value: 'DR Congo', label: 'DR Congo 🇨🇩' },
  { value: 'Congo Brazzaville', label: 'Congo Brazzaville 🇨🇬' },
  { value: 'India', label: 'India 🇮🇳' },
  { value: 'Singapore', label: 'Singapore 🇸🇬' },
  { value: 'Malaysia', label: 'Malaysia 🇲🇾' },
  { value: 'Philippines', label: 'Philippines 🇵🇭' },
  { value: 'UAE', label: 'United Arab Emirates 🇦🇪' },
  { value: 'Germany', label: 'Germany 🇩🇪' },
  { value: 'France', label: 'France 🇫🇷' },
  { value: 'Spain', label: 'Spain 🇪🇸' },
  { value: 'Italy', label: 'Italy 🇮🇹' },
  { value: 'Netherlands', label: 'Netherlands 🇳🇱' },
  { value: 'Brazil', label: 'Brazil 🇧🇷' },
  { value: 'Mexico', label: 'Mexico 🇲🇽' },
  { value: 'Argentina', label: 'Argentina 🇦🇷' },
  { value: 'Jamaica', label: 'Jamaica 🇯🇲' },
  { value: 'Trinidad and Tobago', label: 'Trinidad and Tobago 🇹🇹' },
  { value: 'Barbados', label: 'Barbados 🇧🇧' },
  { value: 'Other', label: 'Other' },
]

export default function AddPropertyPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState(1)

  const [formData, setFormData] = useState({
    name: '',
    type: 'house',
    streetAddress: '',
    city: '',
    postalCode: '',
    country: '',
    yearBuilt: '',
    totalArea: '',
    numberOfFloors: '',
    numberOfBlocks: '',
    description: '',
  })

  const [units, setUnits] = useState<Unit[]>([])

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const addUnit = () => {
    setUnits([...units, {
      name: '',
      floor: formData.type === 'apartment' ? '' : undefined,
      blockSection: formData.type === 'building' ? '' : undefined,
      monthlyRent: '',
      deposit: '',
      bedrooms: '',
      bathrooms: '',
    }])
  }

  const removeUnit = (index: number) => {
    setUnits(units.filter((_, i) => i !== index))
  }

  const updateUnit = (index: number, field: keyof Unit, value: string) => {
    const newUnits = [...units]
    newUnits[index][field] = value
    setUnits(newUnits)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate required fields
    if (!formData.name || !formData.type || !formData.streetAddress || !formData.city) {
      setError('Please fill in all required fields')
      return
    }

    // Validate unit details if units are provided
    if (units.length > 0) {
      const validUnits = units.filter(u => u.name && u.monthlyRent)
      if (validUnits.length !== units.length) {
        setError('All units must have a name and monthly rent')
        return
      }
    }

    setLoading(true)

    try {
      const unitsToCreate = formData.type === 'house'
        ? [{
          name: formData.name,
          monthlyRent: '0',
          deposit: '0',
        }]
        : units

      // Build request data, only including non-empty optional fields
      const requestData: any = {
        name: formData.name,
        type: formData.type,
        streetAddress: formData.streetAddress,
        city: formData.city,
        units: unitsToCreate,
      }

      if (formData.postalCode) requestData.postalCode = formData.postalCode
      if (formData.country) requestData.country = formData.country
      if (formData.description) requestData.description = formData.description
      if (formData.yearBuilt) requestData.yearBuilt = parseInt(formData.yearBuilt)
      if (formData.totalArea) requestData.totalArea = parseFloat(formData.totalArea)
      if (formData.numberOfFloors) requestData.numberOfFloors = parseInt(formData.numberOfFloors)
      if (formData.numberOfBlocks) requestData.numberOfBlocks = parseInt(formData.numberOfBlocks)

      const res = await fetch('/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData),
      })

      if (res.ok) {
        toast.success('Property created successfully!')
        router.push('/properties')
      } else {
        const data = await res.json()
        const errorMsg = data.error || 'Failed to create property'
        setError(errorMsg)
        toast.error(errorMsg)
      }
    } catch (err) {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const canProceedStep1 = formData.name && formData.type && formData.streetAddress && formData.city
  const canProceedStep2 = true  // Can always proceed to step 3 (units added there)

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
            Add New Property
          </h1>
          <p className="text-gray-600 mt-2">Step {step} of 3</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm font-medium">
            {error}
          </div>
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* STEP 1: Basic Info & Type */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-gray-900">Property Information</h2>

                <Input
                  label="Property Name *"
                  placeholder="e.g., Sunset Gardens"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Property Type *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {propertyTypes.map(type => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => handleInputChange('type', type.value)}
                        className={`p-3 rounded-lg border-2 transition-all font-medium ${
                          formData.type === type.value
                            ? 'border-red-500 bg-red-50 text-red-700'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-red-200'
                        }`}
                      >
                        <div className="text-2xl mb-1">{type.icon}</div>
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  label="Street Address *"
                  placeholder="123 Main Street"
                  value={formData.streetAddress}
                  onChange={(e) => handleInputChange('streetAddress', e.target.value)}
                  required
                />

                <div className="grid grid-cols-3 gap-3">
                  <Input
                    label="City *"
                    placeholder="New York"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    required
                  />
                  <Input
                    label="Postal Code"
                    placeholder="10001"
                    value={formData.postalCode}
                    onChange={(e) => handleInputChange('postalCode', e.target.value)}
                  />
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Country
                    </label>
                    <select
                      value={formData.country}
                      onChange={(e) => handleInputChange('country', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    >
                      <option value="">Select country...</option>
                      {countries.map((country) => (
                        <option key={country.value} value={country.value}>
                          {country.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Additional Details */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-gray-900">Property Details</h2>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Year Built"
                    type="number"
                    placeholder="2020"
                    value={formData.yearBuilt}
                    onChange={(e) => handleInputChange('yearBuilt', e.target.value)}
                  />
                  <Input
                    label="Total Area (sq ft)"
                    type="number"
                    placeholder="5000"
                    value={formData.totalArea}
                    onChange={(e) => handleInputChange('totalArea', e.target.value)}
                  />
                </div>

                {(formData.type === 'apartment' || formData.type === 'building') && (
                  <Input
                    label={formData.type === 'apartment' ? 'Number of Floors' : 'Number of Blocks'}
                    type="number"
                    placeholder={formData.type === 'apartment' ? '5' : '3'}
                    value={formData.type === 'apartment' ? formData.numberOfFloors : formData.numberOfBlocks}
                    onChange={(e) => handleInputChange(
                      formData.type === 'apartment' ? 'numberOfFloors' : 'numberOfBlocks',
                      e.target.value
                    )}
                  />
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 bg-white hover:border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    placeholder="Additional details about the property..."
                  />
                </div>
              </div>
            )}

            {/* STEP 3: Units (Skip for house) */}
            {step === 3 && formData.type !== 'house' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {formData.type === 'apartment' ? 'Units / Apartments' : 'Units / Offices'}
                  </h2>
                  <Button type="button" variant="secondary" size="sm" onClick={addUnit}>
                    + Add Unit
                  </Button>
                </div>

                <div className="space-y-3">
                  {units.map((unit, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-sm font-semibold text-gray-700">Unit {index + 1}</span>
                        {units.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeUnit(index)}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className={`grid gap-3 ${formData.type === 'apartment' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                        {formData.type === 'apartment' && (
                          <Input
                            label="Floor"
                            type="number"
                            placeholder="1"
                            value={unit.floor || ''}
                            onChange={(e) => updateUnit(index, 'floor', e.target.value)}
                          />
                        )}
                        {formData.type === 'building' && (
                          <Input
                            label="Block/Section"
                            placeholder="A"
                            value={unit.blockSection || ''}
                            onChange={(e) => updateUnit(index, 'blockSection', e.target.value)}
                          />
                        )}
                        <Input
                          label="Unit Name"
                          placeholder={formData.type === 'apartment' ? '101' : 'Suite A'}
                          value={unit.name}
                          onChange={(e) => updateUnit(index, 'name', e.target.value)}
                          required
                        />
                        <Input
                          label="Monthly Rent"
                          type="number"
                          step="0.01"
                          placeholder="1500"
                          value={unit.monthlyRent}
                          onChange={(e) => updateUnit(index, 'monthlyRent', e.target.value)}
                          required
                        />
                        <Input
                          label="Deposit"
                          type="number"
                          step="0.01"
                          placeholder="3000"
                          value={unit.deposit}
                          onChange={(e) => updateUnit(index, 'deposit', e.target.value)}
                        />
                        <Input
                          label="Bedrooms"
                          type="number"
                          placeholder="2"
                          value={unit.bedrooms || ''}
                          onChange={(e) => updateUnit(index, 'bedrooms', e.target.value)}
                        />
                        <Input
                          label="Bathrooms"
                          type="number"
                          placeholder="1"
                          value={unit.bathrooms || ''}
                          onChange={(e) => updateUnit(index, 'bathrooms', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 pt-2">
              {step > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep(step - 1)}
                  disabled={loading}
                >
                  Back
                </Button>
              )}

              {step < 3 && (
                <Button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  disabled={step === 1 ? !canProceedStep1 : step === 2 ? !canProceedStep2 : false}
                  className="flex-1"
                >
                  Next
                </Button>
              )}

              {step === 3 && (
                <>
                  <Button type="submit" disabled={loading} className="flex-1">
                    {loading ? 'Creating...' : 'Create Property'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => router.back()}
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
