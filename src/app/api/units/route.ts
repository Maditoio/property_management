import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id

    // Get all units from properties owned by the user
    const units = await prisma.unit.findMany({
      where: {
        property: {
          landlordId: userId,
        },
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
          },
        },
        tenants: {
          where: {
            status: 'ACTIVE',
          },
        },
      },
      orderBy: [
        { property: { name: 'asc' } },
        { name: 'asc' },
      ],
    })

    return NextResponse.json(units)
  } catch (error) {
    console.error('Get units error:', error)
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
      monthlyRent,
      deposit,
      waterCost,
      electricityCost,
      levies,
      size,
      bedrooms,
      bathrooms,
      floor,
      propertyId,
    } = body

    if (!name || !monthlyRent || !propertyId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Verify property belongs to user
    const property = await prisma.property.findFirst({
      where: {
        id: propertyId,
        landlordId: userId,
      },
    })

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    const unit = await prisma.unit.create({
      data: {
        name,
        monthlyRent: parseFloat(monthlyRent),
        deposit: deposit ? parseFloat(deposit) : 0,
        waterCost: waterCost ? parseFloat(waterCost) : 0,
        electricityCost: electricityCost ? parseFloat(electricityCost) : 0,
        levies: levies ? parseFloat(levies) : 0,
        size: size ? parseInt(size) : null,
        bedrooms: bedrooms ? parseInt(bedrooms) : null,
        bathrooms: bathrooms ? parseInt(bathrooms) : null,
        floor: floor || null,
        propertyId,
      },
    })

    return NextResponse.json(unit, { status: 201 })
  } catch (error) {
    console.error('Create unit error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
