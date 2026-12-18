import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { differenceInDays } from 'date-fns'
import { syncDashboardMetricsAsync } from '@/lib/dashboard-sync'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const body = await request.json()
    const { tenantId, unitId, dueDate, amountDue, amountPaid, status, notes } = body

    if (!tenantId || !unitId || !dueDate || !amountDue) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Verify tenant and unit belong to user
    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          id: unitId,
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant or unit not found' },
        { status: 404 }
      )
    }

    // Calculate days late
    const due = new Date(dueDate)
    const paid = amountPaid > 0 && status === 'PAID' ? new Date() : null
    const daysLate = paid ? Math.max(0, differenceInDays(paid, due)) : 0

    const payment = await prisma.payment.create({
      data: {
        tenantId,
        unitId,
        dueDate: due,
        paidDate: paid,
        amountDue: parseFloat(amountDue),
        amountPaid: amountPaid ? parseFloat(amountPaid) : 0,
        status: status || 'UNPAID',
        daysLate,
        notes,
      },
      include: {
        tenant: true,
        unit: true,
      },
    })

    // Update tenant score silently in the background
    await updateTenantScore(tenantId)

    // Sync dashboard metrics in the background
    syncDashboardMetricsAsync(userId)

    return NextResponse.json({ payment }, { status: 201 })
  } catch (error) {
    console.error('Create payment error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const tenantId = searchParams.get('tenantId')

    const where: any = {
      unit: {
        property: {
          landlordId: userId,
        },
      },
    }

    if (status) {
      where.status = status
    }

    if (tenantId) {
      where.tenantId = tenantId
    }

    // Use select to only fetch necessary fields
    const payments = await prisma.payment.findMany({
      where,
      select: {
        id: true,
        type: true,
        dueDate: true,
        paidDate: true,
        amountDue: true,
        amountPaid: true,
        status: true,
        daysLate: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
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
            monthlyRent: true,
            property: {
              select: {
                id: true,
                name: true,
                address: true,
              },
            },
          },
        },
      },
      orderBy: { dueDate: 'desc' },
    })

    return NextResponse.json({ payments })
  } catch (error) {
    console.error('Get payments error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

// Cache payment GET requests for 30 seconds
export const revalidate = 30

// Silent tenant scoring function
async function updateTenantScore(tenantId: string) {
  try {
    const payments = await prisma.payment.findMany({
      where: { tenantId },
      orderBy: { dueDate: 'desc' },
    })

    if (payments.length === 0) return

    const totalPayments = payments.length
    const paidOnTime = payments.filter(
      (p) => p.status === 'PAID' && p.daysLate === 0
    ).length
    const latePayments = payments.filter((p) => p.daysLate > 0).length

    const onTimeRate = (paidOnTime / totalPayments) * 100
    const avgDaysLate =
      latePayments > 0
        ? payments.reduce((sum, p) => sum + p.daysLate, 0) / totalPayments
        : 0

    // Recent trend (last 3 months)
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    const recentPayments = payments.filter(
      (p) => new Date(p.dueDate) >= threeMonthsAgo
    )
    const recentLate = recentPayments.filter((p) => p.daysLate > 0).length

    // Calculate risk score (0-100, lower is better)
    let riskScore = Math.min(
      100,
      Math.max(
        0,
        100 -
          onTimeRate +
          (avgDaysLate * 2) +
          (recentLate * 5)
      )
    )

    // Apply confidence penalty for insufficient history (< 3 payments)
    // Push score towards 50 (neutral) to avoid misleading recommendations
    if (totalPayments < 3) {
      const confidenceFactor = totalPayments / 3
      riskScore = Math.round((riskScore * confidenceFactor + 50 * (1 - confidenceFactor)) * 10) / 10
    }

    // Consistency score (0-100, higher is better)
    let consistencyScore = onTimeRate

    // Apply confidence penalty for insufficient history
    if (totalPayments < 3) {
      const confidenceFactor = totalPayments / 3
      consistencyScore = Math.round((consistencyScore * confidenceFactor + 50 * (1 - confidenceFactor)) * 10) / 10
    }

    // Check if improving
    const oldPayments = payments.slice(Math.floor(totalPayments / 2))
    const recentOnTimeRate = recentPayments.length > 0
      ? (recentPayments.filter((p) => p.status === 'PAID' && p.daysLate === 0)
          .length /
          recentPayments.length) *
        100
      : onTimeRate
    const improving = recentOnTimeRate >= onTimeRate

    await prisma.tenantScore.upsert({
      where: { tenantId },
      create: {
        tenantId,
        onTimePaymentRate: onTimeRate,
        latePaymentCount: latePayments,
        averageDaysLate: avgDaysLate,
        totalPayments,
        consistencyScore,
        riskScore,
        improving,
        recentLateCount: recentLate,
      },
      update: {
        onTimePaymentRate: onTimeRate,
        latePaymentCount: latePayments,
        averageDaysLate: avgDaysLate,
        totalPayments,
        consistencyScore,
        riskScore,
        improving,
        recentLateCount: recentLate,
        lastCalculated: new Date(),
      },
    })
  } catch (error) {
    console.error('Update tenant score error:', error)
    // Silent failure - don't interrupt payment processing
  }
}
