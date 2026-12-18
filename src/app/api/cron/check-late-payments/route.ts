import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendLatePaymentNotification } from '@/lib/email'
import { sendWhatsAppLatePaymentNotificationServer } from '@/lib/whatsapp'

/**
 * Cron job to check for late payments and notify landlords
 * Runs daily to check if any payments are overdue
 * Call this with: curl -X POST http://localhost:3000/api/cron/check-late-payments
 */
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from Vercel Cron or has a secret token
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET

    // For development, allow requests without auth
    // In production, Vercel automatically adds the Authorization header
    if (process.env.NODE_ENV === 'production' && (!authHeader || authHeader !== `Bearer ${cronSecret}`)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('[Cron] Checking for late payments...')

    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    // Find all unpaid or late payments where due date has passed
    const latePayments = await prisma.payment.findMany({
      where: {
        status: {
          in: ['UNPAID', 'LATE'],
        },
        dueDate: {
          lt: today,
        },
      },
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: {
                  include: {
                    landlord: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    console.log(`[Cron] Found ${latePayments.length} late payment(s)`)

    let notificationsSent = 0
    let notificationsFailed = 0
    let paymentsUpdated = 0

    for (const payment of latePayments) {
      try {
        // Calculate days late
        const daysLate = Math.floor((today.getTime() - new Date(payment.dueDate).getTime()) / (1000 * 60 * 60 * 24))

        // Update payment status to LATE if it's UNPAID
        if (payment.status === 'UNPAID') {
          await prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'LATE' },
          })
          paymentsUpdated++
        }

        // Check if we've already sent a notification for this payment today
        const today_start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
        const today_end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
        
        const existingNotification = await prisma.notification.findFirst({
          where: {
            type: 'late_payment',
            message: {
              contains: payment.id,
            },
            createdAt: {
              gte: today_start,
              lte: today_end,
            },
          },
        })

        // Send notification only on specific days (1, 3, 7, 14, 21, 30+ days late)
        const shouldNotify = [1, 3, 7, 14, 21].includes(daysLate) || (daysLate >= 30 && daysLate % 7 === 0)

        if (!existingNotification && shouldNotify && payment.tenant.unit.property.landlord.email) {
          // Send email to landlord
          await sendLatePaymentNotification({
            landlordName: payment.tenant.unit.property.landlord.name,
            landlordEmail: payment.tenant.unit.property.landlord.email,
            tenantName: payment.tenant.fullName,
            propertyName: payment.tenant.unit.property.name,
            unitName: payment.tenant.unit.name,
            amountDue: payment.amountDue,
            dueDate: payment.dueDate,
            daysLate: daysLate,
          })

          // Send WhatsApp notification to tenant if enabled
          if (payment.tenant.whatsappEnabled && payment.tenant.phone) {
            try {
              await sendWhatsAppLatePaymentNotificationServer({
                phoneNumber: payment.tenant.phone,
                tenantName: payment.tenant.fullName,
                propertyName: payment.tenant.unit.property.name,
                unitName: payment.tenant.unit.name,
                amountDue: payment.amountDue,
                dueDate: payment.dueDate.toISOString(),
                daysLate: daysLate,
              })
              console.log(`[Cron] Sent WhatsApp notification to tenant ${payment.tenant.fullName}`)
            } catch (whatsappError) {
              console.error(`[Cron] Failed to send WhatsApp notification:`, whatsappError)
              // Don't fail the whole process if WhatsApp fails
            }
          }

          // Create in-app notification
          await prisma.notification.create({
            data: {
              type: 'late_payment',
              message: JSON.stringify({
                paymentId: payment.id,
                tenantName: payment.tenant.fullName,
                propertyName: payment.tenant.unit.property.name,
                unitName: payment.tenant.unit.name,
                amountDue: payment.amountDue,
                dueDate: payment.dueDate.toISOString(),
                daysLate: daysLate,
              }),
              sent: true,
              sentAt: now,
              scheduledFor: now,
              recipientEmail: payment.tenant.unit.property.landlord.email,
              userId: payment.tenant.unit.property.landlordId,
            },
          })

          notificationsSent++
          console.log(`[Cron] Sent late payment notification for payment ${payment.id} (${daysLate} days late)`)
        }
      } catch (error) {
        notificationsFailed++
        console.error(`[Cron] Failed to process late payment ${payment.id}:`, error)
      }
    }

    console.log(`[Cron] Late payment check complete:`)
    console.log(`  - Payments updated to LATE: ${paymentsUpdated}`)
    console.log(`  - Notifications sent: ${notificationsSent}`)
    console.log(`  - Notifications failed: ${notificationsFailed}`)

    return NextResponse.json({
      success: true,
      message: 'Late payment check completed',
      latePayments: latePayments.length,
      paymentsUpdated,
      notificationsSent,
      notificationsFailed,
    })
  } catch (error) {
    console.error('[Cron] Error checking late payments:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check late payments' 
      },
      { status: 500 }
    )
  }
}
