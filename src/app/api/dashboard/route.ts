import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { getDashboardMetrics, syncDashboardMetricsAsync } from '@/lib/dashboard-sync'

// Cache for 60 seconds to reduce database load
export const revalidate = 60

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id

    // Get current month
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    // Get cached metrics (will auto-calculate if not found)
    const cachedMetrics = await getDashboardMetrics(userId)

    console.log('[Dashboard API] Cached metrics:', {
      userId,
      month: firstDayOfMonth.toISOString().substring(0, 7),
      metrics: cachedMetrics ? {
        totalProperties: cachedMetrics.totalProperties,
        totalUnits: cachedMetrics.totalUnits,
        activeTenants: cachedMetrics.activeTenants,
        totalDue: cachedMetrics.totalDue,
        totalCollected: cachedMetrics.totalCollected,
      } : 'NULL'
    })

    // If metrics are stale (> 5 minutes), trigger background refresh
    if (cachedMetrics && now.getTime() - cachedMetrics.calculatedAt.getTime() > 300000) {
      syncDashboardMetricsAsync(userId)
    }

    const stats = {
      totalProperties: cachedMetrics.totalProperties,
      totalUnits: cachedMetrics.totalUnits,
      activeTenants: cachedMetrics.activeTenants,
      totalDue: cachedMetrics.totalDue,
      totalCollected: cachedMetrics.totalCollected,
      totalOutstanding: cachedMetrics.totalOutstanding,
      latePaymentsCount: cachedMetrics.latePaymentsCount,
    }

    console.log('[Dashboard API] Returning stats:', stats)

    // Fetch detailed data using optimized queries
    const [paymentsThisMonth, latePayments, upcomingPayments, recentPayments] = await Promise.all([
      // Payments this month
      prisma.payment.findMany({
        where: {
          dueDate: { gte: firstDayOfMonth, lte: lastDayOfMonth },
          unit: { property: { landlordId: userId } },
        },
        select: {
          id: true,
          type: true,
          dueDate: true,
          paidDate: true,
          amountDue: true,
          amountPaid: true,
          status: true,
          daysLate: true,
          tenant: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              email: true,
            },
          },
          unit: {
            select: {
              id: true,
              name: true,
              property: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),

      // Late payments
      prisma.payment.findMany({
        where: {
          dueDate: { gte: firstDayOfMonth, lte: lastDayOfMonth },
          unit: { property: { landlordId: userId } },
          OR: [
            { status: 'LATE' },
            { status: 'UNPAID', dueDate: { lt: now } },
          ],
        },
        select: {
          id: true,
          type: true,
          dueDate: true,
          amountDue: true,
          amountPaid: true,
          status: true,
          daysLate: true,
          tenant: {
            select: {
              id: true,
              fullName: true,
              phone: true,
            },
          },
          unit: {
            select: {
              id: true,
              name: true,
              property: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { dueDate: 'asc' },
      }),

      // Upcoming payments (next 30 days)
      prisma.payment.findMany({
        where: {
          dueDate: {
            gte: now,
            lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          },
          status: { not: 'PAID' },
          unit: { property: { landlordId: userId } },
        },
        select: {
          id: true,
          type: true,
          dueDate: true,
          amountDue: true,
          amountPaid: true,
          status: true,
          tenant: {
            select: {
              id: true,
              fullName: true,
              phone: true,
            },
          },
          unit: {
            select: {
              id: true,
              name: true,
              property: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { dueDate: 'asc' },
        take: 10, // Limit to 10 upcoming
      }),

      // Recent activity
      prisma.payment.findMany({
        where: {
          unit: { property: { landlordId: userId } },
        },
        select: {
          id: true,
          type: true,
          dueDate: true,
          paidDate: true,
          amountDue: true,
          amountPaid: true,
          status: true,
          updatedAt: true,
          tenant: {
            select: {
              id: true,
              fullName: true,
            },
          },
          unit: {
            select: {
              id: true,
              name: true,
              property: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: 10,
      }),
    ])

    return NextResponse.json({
      stats,
      paymentsThisMonth,
      latePayments,
      upcomingPayments,
      recentPayments,
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
