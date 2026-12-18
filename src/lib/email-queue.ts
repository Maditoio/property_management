import { prisma } from './prisma'
import { sendPaymentConfirmation } from './email'

export interface QueuedPaymentEmail {
  paymentId: string
  tenantId: string
  tenantName: string
  tenantEmail: string
  propertyName: string
  unitName: string
  amountPaid: number
  paidDate: Date
  paymentType: string
  receiptNumber: string
}

/**
 * Queue a payment confirmation email for later sending
 */
export async function queuePaymentEmail(data: QueuedPaymentEmail) {
  try {
    await prisma.paymentEmailQueue.create({
      data: {
        paymentId: data.paymentId,
        tenantId: data.tenantId,
        tenantName: data.tenantName,
        tenantEmail: data.tenantEmail,
        propertyName: data.propertyName,
        unitName: data.unitName,
        amountPaid: data.amountPaid,
        paidDate: data.paidDate,
        paymentType: data.paymentType,
        receiptNumber: data.receiptNumber,
        status: 'PENDING',
        nextRetryAt: new Date(),
      },
    })
    console.log(`📧 Queued payment email for ${data.tenantEmail}`)
  } catch (error) {
    console.error('Failed to queue payment email:', error)
  }
}

/**
 * Retry sending a queued email
 */
export async function retrySendPaymentEmail(queueId: string) {
  try {
    const queued = await prisma.paymentEmailQueue.findUnique({
      where: { id: queueId },
    })

    if (!queued) {
      console.error(`Queue entry ${queueId} not found`)
      return false
    }

    // Send the email
    await sendPaymentConfirmation({
      tenantName: queued.tenantName,
      tenantEmail: queued.tenantEmail,
      propertyName: queued.propertyName,
      unitName: queued.unitName,
      amountPaid: queued.amountPaid,
      paidDate: queued.paidDate,
      paymentType: queued.paymentType,
      receiptNumber: queued.receiptNumber,
    })

    // Mark as sent
    await prisma.paymentEmailQueue.update({
      where: { id: queueId },
      data: {
        status: 'SENT',
        attempts: queued.attempts + 1,
        lastAttemptAt: new Date(),
      },
    })

    console.log(`✅ Sent queued email to ${queued.tenantEmail}`)
    return true
  } catch (error) {
    const queued = await prisma.paymentEmailQueue.findUnique({
      where: { id: queueId },
    })

    // Update queue with error and schedule next retry (exponential backoff)
    const attempts = (queued?.attempts || 0) + 1
    const minutesUntilRetry = Math.min(1440, 5 * Math.pow(2, attempts - 1)) // Max 24 hours
    const nextRetry = new Date(Date.now() + minutesUntilRetry * 60 * 1000)

    await prisma.paymentEmailQueue.update({
      where: { id: queueId },
      data: {
        status: 'FAILED',
        attempts,
        lastAttemptAt: new Date(),
        nextRetryAt: nextRetry,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    })

    console.error(`❌ Failed to send queued email, next retry at ${nextRetry}:`, error)
    return false
  }
}

/**
 * Process all pending emails in the queue
 */
export async function processEmailQueue() {
  console.log('📨 Processing payment email queue...')

  try {
    const pending = await prisma.paymentEmailQueue.findMany({
      where: {
        OR: [
          { status: 'PENDING' },
          {
            status: 'FAILED',
            nextRetryAt: { lte: new Date() },
            attempts: { lt: 5 }, // Max 5 attempts
          },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: 100, // Process max 100 per run
    })

    console.log(`Found ${pending.length} emails to process`)

    let sent = 0
    let failed = 0

    for (const queued of pending) {
      const success = await retrySendPaymentEmail(queued.id)
      if (success) {
        sent++
      } else {
        failed++
      }
    }

    console.log(`📊 Queue processing complete: ${sent} sent, ${failed} failed`)
    return { sent, failed, total: pending.length }
  } catch (error) {
    console.error('Error processing email queue:', error)
    throw error
  }
}
