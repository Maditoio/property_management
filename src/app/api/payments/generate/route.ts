import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { syncDashboardMetricsAsync } from '@/lib/dashboard-sync'

/**
 * Generate missing monthly payments for active tenants
 * This endpoint creates payment records for any active tenant who doesn't have
 * a payment record for the current month.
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

    // Get all active tenants for this user
    const tenants = await prisma.tenant.findMany({
      where: {
        status: 'ACTIVE',
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
      include: {
        unit: true,
        payments: {
          where: {
            dueDate: {
              gte: firstDay,
              lte: lastDay,
            },
          },
        },
      },
    })

    let created = 0
    
    // Helper function to get months between payments based on frequency
    const getMonthsBetweenPayments = (frequency: string) => {
      switch (frequency) {
        case 'QUARTERLY': return 3
        case 'SEMI_ANNUALLY': return 6
        case 'ANNUALLY': return 12
        case 'BIANNUALLY': return 24
        default: return 1 // MONTHLY
      }
    }

    for (const tenant of tenants) {
      // Check lease covers this month
      const leaseStart = new Date(tenant.leaseStart)
      const leaseEnd = new Date(tenant.leaseEnd)
      if (leaseStart > lastDay || leaseEnd < firstDay) {
        continue
      }

      const monthsBetween = getMonthsBetweenPayments(tenant.paymentFrequency || 'MONTHLY')
      const monthsCovered = tenant.advancePaymentMonths || 1

      // Find the last PAID rent payment
      const lastPaidPayment = await prisma.payment.findFirst({
        where: {
          tenantId: tenant.id,
          type: 'RENT',
          status: { in: ['PAID', 'PARTIALLY_PAID'] },
        },
        orderBy: { paidDate: 'desc' },
      })

      // Check if a new payment is due based on frequency
      let shouldCreatePayment = false
      
      if (!lastPaidPayment) {
        // No payment history - check if we have any unpaid rent
        const hasUnpaidRent = await prisma.payment.findFirst({
          where: {
            tenantId: tenant.id,
            type: 'RENT',
            status: 'UNPAID',
          },
        })
        shouldCreatePayment = !hasUnpaidRent
      } else {
        // Calculate months since last payment
        const monthsSinceLastPayment = 
          (now.getFullYear() - lastPaidPayment.paidDate!.getFullYear()) * 12 +
          (now.getMonth() - lastPaidPayment.paidDate!.getMonth())
        
        shouldCreatePayment = monthsSinceLastPayment >= monthsBetween
      }

      if (!shouldCreatePayment) continue

      // Skip if tenant already has an unpaid payment for this period
      if (tenant.payments.length > 0) continue

      // Calculate due date
      const dueDay = tenant.rentDueDay || 1
      const dueDate = new Date(year, month, dueDay)

      // Calculate rent amount
      const rentAmount = tenant.unit.monthlyRent * monthsCovered

      // Create payment record
      await prisma.payment.create({
        data: {
          tenantId: tenant.id,
          unitId: tenant.unitId,
          dueDate,
          amountDue: rentAmount,
          amountPaid: 0,
          status: 'UNPAID',
          type: 'RENT',
          notes: `${tenant.paymentFrequency || 'MONTHLY'} payment (${monthsCovered} month${monthsCovered > 1 ? 's' : ''})`,
        },
      })
      created++
    }

    // Sync dashboard metrics after generating payments
    if (created > 0) {
      syncDashboardMetricsAsync(userId)
    }

    return NextResponse.json({ success: true, created })
  } catch (error) {
    console.error('Generate payments error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
