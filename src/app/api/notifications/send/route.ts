import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPaymentReminder } from '@/lib/email'

/**
 * Send unsent notifications for payment reminders
 * Can be called manually or by cron job
 */
export async function POST(request: NextRequest) {
  try {
    const now = new Date()

    // Get all notifications scheduled for today that haven't been sent
    const dueNotifications = await prisma.notification.findMany({
      where: {
        type: 'payment_reminder',
        sent: false,
        scheduledFor: {
          lte: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59),
        },
      },
      include: {
        user: true,
      },
    })

    if (dueNotifications.length === 0) {
      return NextResponse.json({ success: true, sent: 0, failed: 0 })
    }

    let sent = 0
    let failed = 0

    for (const notification of dueNotifications) {
      try {
        // Parse notification message to extract payment details
        const messageData = JSON.parse(notification.message)

        await sendPaymentReminder({
          tenantName: messageData.tenantName,
          tenantEmail: notification.recipientEmail!,
          propertyName: messageData.propertyName,
          dueDate: new Date(messageData.dueDate),
          amountDue: messageData.amountDue,
          daysUntilDue: messageData.daysUntilDue,
          paymentFrequency: messageData.paymentFrequency,
          monthsCovered: messageData.monthsCovered,
        })

        // Mark as sent
        await prisma.notification.update({
          where: { id: notification.id },
          data: {
            sent: true,
            sentAt: now,
          },
        })

        sent++
        console.log(`[Email] Sent payment reminder notification: ${notification.id}`)
      } catch (error) {
        failed++
        console.error(
          `[Email] Failed to send notification ${notification.id}:`,
          error
        )

        // Keep trying other notifications
        continue
      }
    }

    return NextResponse.json({
      success: true,
      sent,
      failed,
      total: dueNotifications.length,
    })
  } catch (error) {
    console.error('[Notifications] Error sending notifications:', error)
    return NextResponse.json(
      { error: 'Failed to send notifications' },
      { status: 500 }
    )
  }
}

/**
 * GET - Check pending notifications (for debugging)
 */
export async function GET(request: NextRequest) {
  try {
    const now = new Date()

    const pending = await prisma.notification.findMany({
      where: {
        type: 'payment_reminder',
        sent: false,
        scheduledFor: {
          gte: now,
        },
      },
      orderBy: { scheduledFor: 'asc' },
      take: 50,
    })

    const sent = await prisma.notification.findMany({
      where: {
        type: 'payment_reminder',
        sent: true,
      },
      orderBy: { sentAt: 'desc' },
      take: 20,
    })

    return NextResponse.json({
      pending: pending.length,
      pendingList: pending,
      recentlySent: sent,
    })
  } catch (error) {
    console.error('[Notifications] Error fetching notifications:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    )
  }
}
