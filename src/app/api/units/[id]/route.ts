import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: unitId } = await context.params

    const unit = await prisma.unit.findFirst({
      where: {
        id: unitId,
        property: {
          landlordId: userId,
        },
      },
      include: {
        property: true,
        tenants: {
          where: { status: 'ACTIVE' },
          include: {
            payments: {
              orderBy: { dueDate: 'desc' },
            },
          },
        },
        payments: {
          orderBy: { dueDate: 'desc' },
        },
        notes: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!unit) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    return NextResponse.json({ unit })
  } catch (error) {
    console.error('Get unit error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: unitId } = await context.params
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
    } = body

    // Verify unit belongs to user
    const existingUnit = await prisma.unit.findFirst({
      where: {
        id: unitId,
        property: {
          landlordId: userId,
        },
      },
    })

    if (!existingUnit) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    // Prepare update data
    const updateData: any = {}
    
    if (name) updateData.name = name
    if (monthlyRent) updateData.monthlyRent = parseFloat(monthlyRent)
    if (deposit !== undefined) updateData.deposit = deposit ? parseFloat(deposit) : 0
    if (waterCost !== undefined) updateData.waterCost = waterCost ? parseFloat(waterCost) : 0
    if (electricityCost !== undefined) updateData.electricityCost = electricityCost ? parseFloat(electricityCost) : 0
    if (levies !== undefined) updateData.levies = levies ? parseFloat(levies) : 0
    
    // Handle optional integer fields
    if (size !== undefined) updateData.size = size ? parseInt(size) : null
    if (bedrooms !== undefined) updateData.bedrooms = bedrooms ? parseInt(bedrooms) : null
    if (bathrooms !== undefined) updateData.bathrooms = bathrooms ? parseInt(bathrooms) : null
    
    // Handle floor field
    if (floor !== undefined) updateData.floor = floor || null

    const unit = await prisma.unit.update({
      where: { id: unitId },
      data: updateData,
    })

    return NextResponse.json(unit)
  } catch (error) {
    console.error('Update unit error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: unitId } = await context.params

    // Verify unit belongs to user
    const existingUnit = await prisma.unit.findFirst({
      where: {
        id: unitId,
        property: {
          landlordId: userId,
        },
      },
    })

    if (!existingUnit) {
      return NextResponse.json({ error: 'Unit not found' }, { status: 404 })
    }

    await prisma.unit.delete({
      where: { id: unitId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete unit error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
