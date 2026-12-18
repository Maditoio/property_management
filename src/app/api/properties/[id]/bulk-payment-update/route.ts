import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { differenceInDays } from 'date-fns'
import { sendPaymentConfirmation } from '@/lib/email'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const params = await context.params
    const userId = (session.user as any).id
    const { status, paymentType } = await request.json()

    if (!status || !paymentType) {
      return NextResponse.json(
        { error: 'Status and payment type are required' },
        { status: 400 }
      )
    }

    // Verify property belongs to user
    const property = await prisma.property.findFirst({
      where: {
        id: params.id,
        landlordId: userId,
      },
    })

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    // Get all unpaid payments for this property of the specified type
    const payments = await prisma.payment.findMany({
      where: {
        unit: {
          propertyId: params.id,
        },
        type: paymentType,
        status: { not: 'PAID' },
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

    if (payments.length === 0) {
      return NextResponse.json(
        { message: 'No unpaid payments found', updatedCount: 0 },
        { status: 200 }
      )
    }

    const now = new Date()
    const updatePromises = []
    const emailPromises = []

    for (const payment of payments) {
      const daysLate = Math.max(0, differenceInDays(now, payment.dueDate))
      
      const updatePromise = prisma.payment.update({
        where: { id: payment.id },
        data: {
          status,
          amountPaid: payment.amountDue,
          paidDate: status === 'PAID' ? now : undefined,
          daysLate: status === 'PAID' ? daysLate : undefined,
        },
      })
      
      updatePromises.push(updatePromise)

      // Send email confirmation if marking as paid and tenant has email
      if (status === 'PAID' && payment.tenant.email) {
        const emailPromise = sendPaymentConfirmation({
          tenantName: payment.tenant.fullName,
          tenantEmail: payment.tenant.email,
          propertyName: payment.unit.property.name,
          unitName: payment.unit.name,
          amountPaid: payment.amountDue,
          paidDate: now,
          paymentType: payment.type || 'OTHER',
          receiptNumber: payment.id.slice(0, 8).toUpperCase(),
        }).catch((error) => {
          console.error(`Failed to send confirmation to ${payment.tenant.email}:`, error)
          return null
        })
        
        emailPromises.push(emailPromise)
      }
    }

    // Execute all updates
    await Promise.all(updatePromises)
    
    // Send all emails (don't wait for completion)
    if (emailPromises.length > 0) {
      Promise.all(emailPromises).then(() => {
        console.log(`Sent ${emailPromises.length} payment confirmations`)
      })
    }

    return NextResponse.json({
      message: `Updated ${payments.length} payment(s)`,
      updatedCount: payments.length,
    })
  } catch (error) {
    console.error('Bulk payment update error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
