import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { syncDashboardMetricsAsync } from '@/lib/dashboard-sync'

// Cache for 45 seconds
export const revalidate = 45

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id

    // Use select to only fetch necessary fields
    const properties = await prisma.property.findMany({
      where: { landlordId: userId },
      select: {
        id: true,
        name: true,
        address: true,
        streetAddress: true,
        city: true,
        postalCode: true,
        country: true,
        type: true,
        yearBuilt: true,
        totalArea: true,
        numberOfFloors: true,
        numberOfBlocks: true,
        description: true,
        imageData: true,
        imageType: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { units: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(properties)
  } catch (error) {
    console.error('Get properties error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const body = await request.json()
    const {
      name,
      type,
      streetAddress,
      city,
      postalCode,
      country,
      yearBuilt,
      totalArea,
      numberOfFloors,
      numberOfBlocks,
      description,
      units,
    } = body

    if (!name || !type || !streetAddress || !city) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Auto-create unit for house type
    const unitsToCreate = type === 'house'
      ? [{
        name: `${name} (Main)`,
        monthlyRent: 0,
        deposit: 0,
      }]
      : units

    // Build data object, only including provided values
    const propertyData: any = {
      name,
      type,
      address: `${streetAddress}, ${city}${postalCode ? ', ' + postalCode : ''}${country ? ', ' + country : ''}`,
      streetAddress,
      city,
      description,
      landlordId: userId,
    }

    // Only include optional fields if they have values
    if (postalCode) propertyData.postalCode = postalCode
    if (country) propertyData.country = country
    if (yearBuilt) propertyData.yearBuilt = parseInt(String(yearBuilt), 10)
    if (totalArea) propertyData.totalArea = parseFloat(String(totalArea))
    if (numberOfFloors) propertyData.numberOfFloors = parseInt(String(numberOfFloors), 10)
    if (numberOfBlocks) propertyData.numberOfBlocks = parseInt(String(numberOfBlocks), 10)

    // Add units if they exist
    if (unitsToCreate && unitsToCreate.length > 0) {
      propertyData.units = {
        create: unitsToCreate.map((unit: any) => ({
          name: unit.name,
          monthlyRent: unit.monthlyRent ? parseFloat(unit.monthlyRent) : 0,
          deposit: unit.deposit ? parseFloat(unit.deposit) : 0,
          floor: unit.floor != null && String(unit.floor).trim() !== ''
            ? String(unit.floor).trim()
            : undefined,
          blockSection: unit.blockSection || undefined,
          bedrooms: unit.bedrooms ? parseInt(unit.bedrooms) : undefined,
          bathrooms: unit.bathrooms ? parseInt(unit.bathrooms) : undefined,
          status: 'available',
        })),
      }
    }

    const property = await prisma.property.create({
      data: propertyData,
      include: {
        units: true,
        _count: {
          select: { units: true },
        },
      },
    })

    // Sync dashboard metrics in the background
    syncDashboardMetricsAsync(userId)

    return NextResponse.json(property, { status: 201 })
  } catch (error) {
    console.error('Create property error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Something went wrong'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
