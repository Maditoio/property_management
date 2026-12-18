import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

/**
 * Admin endpoint to view and manage payments
 * DELETE: Remove all payments for a specific month
 * POST: Regenerate all payments for current month
 */

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const searchParams = request.nextUrl.searchParams
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : new Date().getMonth()
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const payments = await prisma.payment.findMany({
      where: {
        dueDate: {
          gte: firstDay,
          lte: lastDay,
        },
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
      include: {
        tenant: true,
        unit: true,
      },
      orderBy: { dueDate: 'asc' },
    })

    // Group by tenant to show duplicates
    const byTenant = new Map<string, any[]>()
    payments.forEach((p) => {
      if (!byTenant.has(p.tenantId)) {
        byTenant.set(p.tenantId, [])
      }
      byTenant.get(p.tenantId)!.push(p)
    })

    return NextResponse.json({
      month: month + 1,
      year,
      totalPayments: payments.length,
      paymentsByTenant: Array.from(byTenant.entries()).map(([tenantId, tPayments]) => ({
        tenantId,
        tenantName: tPayments[0].tenant.fullName,
        count: tPayments.length,
        payments: tPayments,
      })),
      allPayments: payments,
    })
  } catch (error) {
    console.error('Get payments error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const searchParams = request.nextUrl.searchParams
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : new Date().getMonth()
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const result = await prisma.payment.deleteMany({
      where: {
        dueDate: {
          gte: firstDay,
          lte: lastDay,
        },
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      deletedCount: result.count,
      month: month + 1,
      year,
    })
  } catch (error) {
    console.error('Delete payments error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
