import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { differenceInDays } from 'date-fns'
import { sendPaymentConfirmation } from '@/lib/email'
import { queuePaymentEmail } from '@/lib/email-queue'
import { syncDashboardMetricsAsync } from '@/lib/dashboard-sync'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: paymentId } = await params
    const body = await request.json()

    // Verify payment belongs to user
    const existingPayment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!existingPayment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    // Calculate days late if marking as paid
    let daysLate = existingPayment.daysLate
    let paidDate = existingPayment.paidDate
    const wasJustPaid = body.status === 'PAID' && !existingPayment.paidDate

    if (wasJustPaid) {
      paidDate = new Date()
      daysLate = Math.max(0, differenceInDays(paidDate, existingPayment.dueDate))
    }

    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: body.status,
        amountPaid: body.amountPaid ? parseFloat(body.amountPaid) : undefined,
        paidDate: body.status === 'PAID' ? paidDate : undefined,
        daysLate,
        notes: body.notes,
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

    // Update tenant score silently
    await updateTenantScore(payment.tenantId)

    // Sync dashboard metrics in the background
    syncDashboardMetricsAsync(userId)

    // Send payment confirmation email if just paid and tenant has email
    if (wasJustPaid && payment.tenant) {
      console.log('Payment marked as PAID, checking for email...')
      console.log('Tenant data:', {
        id: payment.tenant.id,
        fullName: payment.tenant.fullName,
        hasEmail: !!payment.tenant.email,
        email: payment.tenant.email || 'NO EMAIL',
      })
      
      if (!payment.tenant.email) {
        console.warn(`Tenant ${payment.tenant.fullName} has no email address`)
      } else {
        try {
          console.log(`Sending confirmation to ${payment.tenant.email}`)
          await sendPaymentConfirmation({
            tenantName: payment.tenant.fullName,
            tenantEmail: payment.tenant.email,
            propertyName: payment.unit.property.name,
            unitName: payment.unit.name,
            amountPaid: payment.amountPaid || payment.amountDue,
            paidDate: payment.paidDate!,
            paymentType: payment.type || 'OTHER',
            receiptNumber: payment.id.slice(0, 8).toUpperCase(),
          })
          console.log(`✅ Payment confirmation sent to ${payment.tenant.email}`)
        } catch (emailError) {
          console.error('❌ Failed to send payment confirmation email:', emailError)
          // Don't fail the payment update if email fails
        }
      }
    }

    return NextResponse.json({ payment })
  } catch (error) {
    console.error('Update payment error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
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

    const userId = (session.user as any).id
    const { id: paymentId } = await params

    // Verify payment belongs to user
    const existingPayment = await prisma.payment.findFirst({
      where: {
        id: paymentId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!existingPayment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    const tenantId = existingPayment.tenantId

    await prisma.payment.delete({
      where: { id: paymentId },
    })

    // Update tenant score silently
    await updateTenantScore(tenantId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete payment error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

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

    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    const recentPayments = payments.filter(
      (p) => new Date(p.dueDate) >= threeMonthsAgo
    )
    const recentLate = recentPayments.filter((p) => p.daysLate > 0).length

    const riskScore = Math.min(
      100,
      Math.max(0, 100 - onTimeRate + avgDaysLate * 2 + recentLate * 5)
    )

    let finalRiskScore = riskScore

    // Apply confidence penalty for insufficient history (< 3 payments)
    // Push score towards 50 (neutral) to avoid misleading recommendations
    if (totalPayments < 3) {
      const confidenceFactor = totalPayments / 3
      finalRiskScore = Math.round((riskScore * confidenceFactor + 50 * (1 - confidenceFactor)) * 10) / 10
    }

    let consistencyScore = onTimeRate

    // Apply confidence penalty for insufficient history
    if (totalPayments < 3) {
      const confidenceFactor = totalPayments / 3
      consistencyScore = Math.round((consistencyScore * confidenceFactor + 50 * (1 - confidenceFactor)) * 10) / 10
    }
    const recentOnTimeRate =
      recentPayments.length > 0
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
        riskScore: finalRiskScore,
        improving,
        recentLateCount: recentLate,
      },
      update: {
        onTimePaymentRate: onTimeRate,
        latePaymentCount: latePayments,
        averageDaysLate: avgDaysLate,
        totalPayments,
        consistencyScore,
        riskScore: finalRiskScore,
        improving,
        recentLateCount: recentLate,
        lastCalculated: new Date(),
      },
    })
  } catch (error) {
    console.error('Update tenant score error:', error)
  }
}
