import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const userId = (session.user as any).id
    const body = await request.json()

    // Verify ownership
    const existing = await prisma.expense.findFirst({
      where: { id, landlordId: userId }
    })
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        description: body.description,
        amount: body.amount ? parseFloat(body.amount) : undefined,
        category: body.category,
        date: body.date ? new Date(body.date) : undefined,
        vendor: body.vendor,
        notes: body.notes,
        propertyId: body.propertyId,
        unitId: body.unitId,
        isRecurring: body.isRecurring,
        recurringDay: body.recurringDay ? parseInt(body.recurringDay) : null
      },
      include: {
        property: true,
        unit: true
      }
    })

    return NextResponse.json(expense)
  } catch (error) {
    console.error('Update expense error:', error)
    return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const userId = (session.user as any).id

    // Verify ownership
    const existing = await prisma.expense.findFirst({
      where: { id, landlordId: userId }
    })
    if (!existing) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    await prisma.expense.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete expense error:', error)
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 })
  }
}
