import * as cron from 'node-cron'
import { prisma } from './prisma'
import { sendPaymentReminder, sendLatePaymentNotification } from './email'
import { syncDashboardMetrics } from './dashboard-sync'

let monthlyPaymentJob: cron.ScheduledTask | null = null
let dailyNotificationJob: cron.ScheduledTask | null = null
let latePaymentCheckJob: cron.ScheduledTask | null = null

async function generateMonthlyPayments() {
  try {
    console.log('[Cron] Starting payment generation...')

    const now = new Date()

    const tenants = await prisma.tenant.findMany({
      where: { status: 'ACTIVE' },
      include: {
        unit: {
          include: {
            property: true,
          },
        },
      },
    })

    let created = 0
    const affectedLandlords = new Set<string>()
    
    // Helper function to get months between payments based on frequency
    const getMonthsBetweenPayments = (frequency: string) => {
      switch (frequency) {
        case 'QUARTERLY': return 3
        case 'SEMI_ANNUAL': 
        case 'SEMI_ANNUALLY': 
          return 6
        case 'ANNUAL':
        case 'ANNUALLY': 
          return 12
        case 'BIANNUALLY': 
          return 24
        default: return 1 // MONTHLY
      }
    }

    // Helper to calculate next due date
    const calculateNextDueDate = (lastPaymentDate: Date, monthsBetween: number, rentDueDay: number) => {
      const nextDue = new Date(lastPaymentDate)
      nextDue.setMonth(nextDue.getMonth() + monthsBetween)
      nextDue.setDate(rentDueDay)
      return nextDue
    }

    for (const tenant of tenants) {
      const leaseStart = new Date(tenant.leaseStart)
      const leaseEnd = new Date(tenant.leaseEnd)
      
      // Skip if lease hasn't started or has ended
      if (leaseStart > now || leaseEnd < now) {
        continue
      }

      const monthsBetween = getMonthsBetweenPayments(tenant.paymentFrequency || 'MONTHLY')
      const monthsCovered = tenant.advancePaymentMonths || 1

      // Find the most recent rent payment (unpaid or paid)
      const lastRentPayment = await prisma.payment.findFirst({
        where: {
          tenantId: tenant.id,
          type: 'RENT',
        },
        orderBy: { dueDate: 'desc' },
      })

      if (!lastRentPayment) {
        // No rent payment exists yet - this shouldn't happen but skip it
        continue
      }

      // Calculate when the next payment should be due
      const nextDueDate = calculateNextDueDate(
        lastRentPayment.dueDate,
        monthsBetween,
        tenant.rentDueDay || 1
      )

      // Check if next payment already exists
      const nextPaymentExists = await prisma.payment.findFirst({
        where: {
          tenantId: tenant.id,
          type: 'RENT',
          dueDate: {
            gte: new Date(nextDueDate.getFullYear(), nextDueDate.getMonth(), 1),
            lt: new Date(nextDueDate.getFullYear(), nextDueDate.getMonth() + 1, 1),
          },
        },
      })

      if (nextPaymentExists) {
        continue // Invoice for this period already exists
      }

      // Create invoice if it's within 30 days OR already past due
      const daysSinceNow = Math.floor((nextDueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      if (daysSinceNow <= 30) {
        const rentAmount = tenant.unit.monthlyRent * monthsCovered

        await prisma.payment.create({
          data: {
            tenantId: tenant.id,
            unitId: tenant.unitId,
            dueDate: nextDueDate,
            amountDue: rentAmount,
            amountPaid: 0,
            status: 'UNPAID',
            type: 'RENT',
            notes: `${monthsCovered} month${monthsCovered > 1 ? 's' : ''} - ${tenant.paymentFrequency || 'MONTHLY'}`,
          },
        })
        created++
        affectedLandlords.add(tenant.unit.property.landlordId)

        // Create reminder notifications based on payment frequency
        const reminderDays = monthsBetween >= 3 ? [30, 14, 7] : [10, 7, 4]
        for (const daysBefore of reminderDays) {
          const reminderDate = new Date(nextDueDate)
          reminderDate.setDate(reminderDate.getDate() - daysBefore)

          if (reminderDate > now) {
            await prisma.notification.create({
              data: {
                type: 'payment_reminder',
                message: JSON.stringify({
                  tenantName: tenant.fullName,
                  propertyName: tenant.unit.property.name,
                  dueDate: nextDueDate.toISOString(),
                  amountDue: tenant.unit.monthlyRent * monthsCovered,
                  daysUntilDue: daysBefore,
                  paymentFrequency: tenant.paymentFrequency || 'MONTHLY',
                  monthsCovered: monthsCovered,
                }),
                recipientEmail: tenant.email || undefined,
                scheduledFor: reminderDate,
                userId: tenant.unit.property.landlordId,
              },
            })
          }
        }
      }
    }

    console.log(`[Cron] Generated ${created} payment invoice(s)`)

    // Sync dashboard metrics for all affected landlords
    if (affectedLandlords.size > 0) {
      console.log(`[Cron] Syncing dashboard metrics for ${affectedLandlords.size} landlord(s)...`)
      for (const landlordId of affectedLandlords) {
        try {
          await syncDashboardMetrics(landlordId)
          console.log(`[Cron] ✓ Dashboard synced for landlord ${landlordId}`)
        } catch (error) {
          console.error(`[Cron] ✗ Failed to sync dashboard for landlord ${landlordId}:`, error)
        }
      }
    }
  } catch (error) {
    console.error('[Cron] Error generating monthly payments:', error)
  }
}

async function sendPendingNotifications() {
  try {
    console.log('[Cron] Checking for pending notifications to send...')

    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const dueNotifications = await prisma.notification.findMany({
      where: {
        type: 'payment_reminder',
        sent: false,
        scheduledFor: {
          gte: today,
          lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
        },
      },
    })

    if (dueNotifications.length === 0) {
      console.log('[Cron] No pending notifications to send')
      return
    }

    let sent = 0
    let failed = 0

    for (const notification of dueNotifications) {
      try {
        if (!notification.recipientEmail) {
          console.warn(`[Cron] Skipping notification ${notification.id} - no recipient email`)
          continue
        }

        const messageData = JSON.parse(notification.message)

        await sendPaymentReminder({
          tenantName: messageData.tenantName,
          tenantEmail: notification.recipientEmail,
          propertyName: messageData.propertyName,
          dueDate: new Date(messageData.dueDate),
          amountDue: messageData.amountDue,
          daysUntilDue: messageData.daysUntilDue,
          paymentFrequency: messageData.paymentFrequency,
          monthsCovered: messageData.monthsCovered,
        })

        await prisma.notification.update({
          where: { id: notification.id },
          data: {
            sent: true,
            sentAt: now,
          },
        })

        sent++
        console.log(`[Cron] Sent notification: ${notification.id}`)
      } catch (error) {
        failed++
        console.error(`[Cron] Failed to send notification ${notification.id}:`, error)
      }
    }

    console.log(`[Cron] Notification sending complete: ${sent} sent, ${failed} failed`)
  } catch (error) {
    console.error('[Cron] Error sending notifications:', error)
  }
}

async function checkLatePayments() {
  try {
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
        console.error(`[Cron] Failed to process late payment ${payment.id}:`, error)
      }
    }

    console.log(`[Cron] Late payment check complete: ${paymentsUpdated} updated, ${notificationsSent} notifications sent`)
  } catch (error) {
    console.error('[Cron] Error checking late payments:', error)
  }
}

export function initializeScheduledJobs() {
  monthlyPaymentJob = cron.schedule('0 0 1 * *', () => {
    generateMonthlyPayments()
  })

  dailyNotificationJob = cron.schedule('0 9 * * *', () => {
    sendPendingNotifications()
  })

  latePaymentCheckJob = cron.schedule('0 10 * * *', () => {
    checkLatePayments()
  })

  console.log('[Cron] Scheduled jobs initialized:')
  console.log('  - Monthly payment generation: 00:00 on 1st of each month')
  console.log('  - Daily notification sending: 09:00 every day')
  console.log('  - Late payment check: 10:00 every day')
}

export function stopScheduledJobs() {
  if (monthlyPaymentJob) {
    monthlyPaymentJob.stop()
  }
  if (dailyNotificationJob) {
    dailyNotificationJob.stop()
  }
  if (latePaymentCheckJob) {
    latePaymentCheckJob.stop()
  }
  console.log('[Cron] Scheduled jobs stopped')
}

export { generateMonthlyPayments, sendPendingNotifications, checkLatePayments }
