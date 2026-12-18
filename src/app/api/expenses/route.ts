import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

// Cache for 30 seconds
export const revalidate = 30

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { searchParams } = new URL(request.url)
    const propertyId = searchParams.get('propertyId')
    const category = searchParams.get('category')

    const where: any = { landlordId: userId }
    if (propertyId) where.propertyId = propertyId
    if (category) where.category = category

    // Use select to fetch only needed fields (more efficient than include)
    const expenses = await prisma.expense.findMany({
      where,
      select: {
        id: true,
        description: true,
        amount: true,
        category: true,
        date: true,
        vendor: true,
        notes: true,
        createdAt: true,
        property: {
          select: {
            id: true,
            name: true,
          },
        },
        unit: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    })

    return NextResponse.json(expenses)
  } catch (error) {
    console.error('Get expenses error:', error)
    return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 })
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
      description,
      amount,
      category,
      date,
      vendor,
      notes,
      propertyId,
      unitId,
      isRecurring,
      recurringDay
    } = body

    if (!description || !amount || !category || !date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Verify property ownership if provided
    if (propertyId) {
      const property = await prisma.property.findFirst({
        where: { id: propertyId, landlordId: userId }
      })
      if (!property) {
        return NextResponse.json({ error: 'Property not found' }, { status: 404 })
      }
    }

    const expense = await prisma.expense.create({
      data: {
        description,
        amount: parseFloat(amount),
        category,
        date: new Date(date),
        vendor: vendor || null,
        notes: notes || null,
        propertyId: propertyId || null,
        unitId: unitId || null,
        isRecurring: isRecurring || false,
        recurringDay: recurringDay ? parseInt(recurringDay) : null,
        landlordId: userId
      },
      include: {
        property: true,
        unit: true
      }
    })

    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    console.error('Create expense error:', error)
    return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 })
  }
}
