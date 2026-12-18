import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

/**
 * Clean up duplicate payments for the current month
 * Keeps only one payment per tenant per month
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    // Get all payments for this month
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
      },
      orderBy: { createdAt: 'asc' },
    })

    // Find duplicates (same tenant, same month)
    const tenantPaymentMap = new Map<string, any[]>()
    payments.forEach((payment) => {
      const tenantId = payment.tenantId
      if (!tenantPaymentMap.has(tenantId)) {
        tenantPaymentMap.set(tenantId, [])
      }
      tenantPaymentMap.get(tenantId)!.push(payment)
    })

    let deletedCount = 0

    // For each tenant with multiple payments this month, keep only the latest
    for (const [tenantId, tenantPayments] of tenantPaymentMap) {
      if (tenantPayments.length > 1) {
        // Keep the first one (oldest/original), delete the rest
        const toDelete = tenantPayments.slice(1)
        for (const payment of toDelete) {
          await prisma.payment.delete({
            where: { id: payment.id },
          })
          deletedCount++
        }
      }
    }

    return NextResponse.json({
      success: true,
      deletedDuplicates: deletedCount,
      totalPayments: payments.length,
    })
  } catch (error) {
    console.error('Cleanup payments error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
