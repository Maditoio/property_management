import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { retrySendPaymentEmail } from '@/lib/email-queue'

/**
 * GET /api/payment-email-queue - Get queued emails for the current user's properties
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const userRole = (session.user as any).role

    // Super admin sees all, landlords see their own
    let tenantIds: string[]

    if (userRole === 'SUPER_ADMIN') {
      tenantIds = (await prisma.tenant.findMany({
        select: { id: true },
      })).map(t => t.id)
    } else {
      // Get tenants from landlord's properties
      const properties = await prisma.property.findMany({
        where: { landlordId: userId },
        include: {
          units: {
            include: {
              tenants: {
                select: { id: true },
              },
            },
          },
        },
      })

      tenantIds = properties.flatMap(p =>
        p.units.flatMap(u => u.tenants.map(t => t.id))
      )
    }

    const queue = await prisma.paymentEmailQueue.findMany({
      where: {
        tenantId: { in: tenantIds },
        status: { in: ['PENDING', 'FAILED'] },
      },
      orderBy: { nextRetryAt: 'asc' },
    })

    return NextResponse.json({ queue, total: queue.length })
  } catch (error) {
    console.error('Get email queue error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch email queue' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/payment-email-queue/resend - Manually resend a queued email
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { queueId } = await request.json()

    if (!queueId) {
      return NextResponse.json(
        { error: 'Queue ID is required' },
        { status: 400 }
      )
    }

    const queued = await prisma.paymentEmailQueue.findUnique({
      where: { id: queueId },
    })

    if (!queued) {
      return NextResponse.json(
        { error: 'Queue entry not found' },
        { status: 404 }
      )
    }

    // Try to send the email
    const success = await retrySendPaymentEmail(queueId)

    return NextResponse.json({
      success,
      message: success ? 'Email sent successfully' : 'Email send failed, will retry later',
    })
  } catch (error) {
    console.error('Resend email error:', error)
    return NextResponse.json(
      { error: 'Failed to resend email' },
      { status: 500 }
    )
  }
}
