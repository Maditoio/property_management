import { prisma } from './prisma'

/**
 * Recalculates and updates dashboard metrics for a specific user and month
 * Call this whenever data changes that affects dashboard stats
 */
export async function syncDashboardMetrics(
  userId: string,
  month?: Date
): Promise<void> {
  const targetMonth = month || new Date()
  const firstDayOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1)
  const lastDayOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0)
  const now = new Date()

  try {
    // Calculate all stats in parallel for better performance
    const [
      totalProperties,
      totalUnits,
      activeTenants,
      paymentAggregates,
      latePaymentsCount,
      onTimePaymentsResult,
      totalExpenses,
    ] = await Promise.all([
      // Count properties
      prisma.property.count({
        where: { landlordId: userId },
      }),

      // Count units
      prisma.unit.count({
        where: { property: { landlordId: userId } },
      }),

      // Count active tenants
      prisma.tenant.count({
        where: {
          status: 'ACTIVE',
          unit: { property: { landlordId: userId } },
        },
      }),

      // Aggregate payment data for the month
      prisma.payment.aggregate({
        where: {
          dueDate: { gte: firstDayOfMonth, lte: lastDayOfMonth },
          unit: { property: { landlordId: userId } },
        },
        _sum: {
          amountDue: true,
          amountPaid: true,
        },
      }),

      // Count late payments
      prisma.payment.count({
        where: {
          dueDate: { gte: firstDayOfMonth, lte: lastDayOfMonth },
          unit: { property: { landlordId: userId } },
          status: 'LATE',
        },
      }),

      // Count on-time payments (paid on or before due date)
      prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*) as count
        FROM payments
        WHERE "dueDate" >= ${firstDayOfMonth}
          AND "dueDate" <= ${lastDayOfMonth}
          AND status = 'PAID'
          AND "paidDate" <= "dueDate"
          AND "unitId" IN (
            SELECT id FROM units
            WHERE "propertyId" IN (
              SELECT id FROM properties WHERE "landlordId" = ${userId}
            )
          )
      `,

      // Sum total expenses for the month
      prisma.expense.aggregate({
        where: {
          landlordId: userId,
          date: { gte: firstDayOfMonth, lte: lastDayOfMonth },
        },
        _sum: {
          amount: true,
        },
      }),
    ])
    
    // Extract on-time payment count from query result
    const onTimePaymentsCount = onTimePaymentsResult?.[0]?.count 
      ? Number(onTimePaymentsResult[0].count) 
      : 0

    const totalDue = paymentAggregates._sum.amountDue || 0
    const totalCollected = paymentAggregates._sum.amountPaid || 0
    const totalOutstanding = totalDue - totalCollected
    const expenses = totalExpenses._sum.amount || 0
    const netIncome = totalCollected - expenses
    const totalPayments = onTimePaymentsCount + latePaymentsCount
    const paymentRate = totalPayments > 0 ? (onTimePaymentsCount / totalPayments) * 100 : 0

    // Upsert the metrics
    await prisma.dashboardMetrics.upsert({
      where: {
        userId_month: {
          userId,
          month: firstDayOfMonth,
        },
      },
      update: {
        totalProperties,
        totalUnits,
        activeTenants,
        totalDue,
        totalCollected,
        totalOutstanding,
        totalExpenses: expenses,
        netIncome,
        latePaymentsCount,
        onTimePaymentsCount,
        paymentRate,
        calculatedAt: now,
        updatedAt: now,
      },
      create: {
        userId,
        month: firstDayOfMonth,
        totalProperties,
        totalUnits,
        activeTenants,
        totalDue,
        totalCollected,
        totalOutstanding,
        totalExpenses: expenses,
        netIncome,
        latePaymentsCount,
        onTimePaymentsCount,
        paymentRate,
        calculatedAt: now,
      },
    })
  } catch (error) {
    console.error('Failed to sync dashboard metrics:', error)
    throw error
  }
}

/**
 * Sync dashboard metrics in the background without blocking
 * Use this for non-critical updates
 */
export function syncDashboardMetricsAsync(
  userId: string,
  month?: Date
): void {
  syncDashboardMetrics(userId, month).catch((error) => {
    console.error('Background dashboard sync failed:', error)
  })
}

/**
 * Get fresh dashboard metrics, always from the cached table
 */
export async function getDashboardMetrics(userId: string, month?: Date) {
  const targetMonth = month || new Date()
  const firstDayOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1)

  const metrics = await prisma.dashboardMetrics.findUnique({
    where: {
      userId_month: {
        userId,
        month: firstDayOfMonth,
      },
    },
  })

  // If no metrics found, calculate and cache them
  if (!metrics) {
    await syncDashboardMetrics(userId, targetMonth)
    return getDashboardMetrics(userId, targetMonth)
  }

  return metrics
}
