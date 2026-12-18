import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

/**
 * Create a deposit payment record for a tenant
 * POST /api/tenants/[id]/create-deposit
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: tenantId } = await params
    const body = await request.json()
    const { depositAmount, dueDate } = body

    if (!depositAmount) {
      return NextResponse.json(
        { error: 'Deposit amount is required' },
        { status: 400 }
      )
    }

    // Verify tenant belongs to user
    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
      include: {
        unit: true,
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Check if deposit payment already exists
    const existingDeposit = await prisma.payment.findFirst({
      where: {
        tenantId,
        type: 'DEPOSIT',
      },
    })

    if (existingDeposit) {
      return NextResponse.json(
        { error: 'Deposit payment already exists for this tenant' },
        { status: 400 }
      )
    }

    // Create deposit payment
    const depositPayment = await prisma.payment.create({
      data: {
        tenantId,
        unitId: tenant.unitId,
        type: 'DEPOSIT',
        dueDate: dueDate ? new Date(dueDate) : new Date(),
        amountDue: parseFloat(depositAmount),
        amountPaid: 0,
        status: 'UNPAID',
        notes: 'Security deposit',
      },
      include: {
        tenant: true,
        unit: {
          include: {
            property: true,
          },
        },
      },
    })

    return NextResponse.json({ payment: depositPayment }, { status: 201 })
  } catch (error) {
    console.error('Create deposit error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
