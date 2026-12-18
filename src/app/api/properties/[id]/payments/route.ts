import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { sendPaymentConfirmation } from '@/lib/email'

// GET /api/properties/[id]/payments - List all payments for all units in a property
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { id: propertyId } = await params
    // Find all units for this property
    const units = await prisma.unit.findMany({
      where: { propertyId },
      select: { id: true, name: true }
    })
    const unitIds = units.map(u => u.id)
    // Find all payments for these units
    const payments = await prisma.payment.findMany({
      where: { unitId: { in: unitIds } },
      include: {
        unit: { select: { id: true, name: true } },
        tenant: { select: { id: true, fullName: true } }
      },
      orderBy: { dueDate: 'desc' }
    })
    return NextResponse.json({ payments })
  } catch (error) {
    console.error('Get property payments error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}

// POST /api/payments/mark-paid - Mark one or more payments as paid
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { paymentIds } = await request.json()
    if (!Array.isArray(paymentIds) || paymentIds.length === 0) {
      return NextResponse.json({ error: 'No payment IDs provided' }, { status: 400 })
    }
    const now = new Date()
    // Get the payments to find their amounts and tenant info
    const payments = await prisma.payment.findMany({
      where: { id: { in: paymentIds } },
      include: {
        tenant: true,
        unit: {
          include: {
            property: true,
          },
        },
      },
    })
    
    await prisma.payment.updateMany({
      where: { id: { in: paymentIds } },
      data: { status: 'PAID', paidDate: now, amountPaid: payments[0]?.amountDue || 0 }
    })
    
    // Send confirmation emails
    console.log(`Sending emails for ${payments.length} payments...`)
    
    // Re-fetch payments to ensure tenant data is loaded properly
    const paymentsWithTenants = await prisma.payment.findMany({
      where: { id: { in: paymentIds } },
      include: {
        tenant: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        unit: {
          include: {
            property: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })
    
    for (const payment of paymentsWithTenants) {
      console.log(`Payment ${payment.id}:`, {
        tenantId: payment.tenantId,
        hasTenant: !!payment.tenant,
        tenantEmail: payment.tenant?.email || 'NO EMAIL',
      })
      
      if (payment.tenant?.email) {
        try {
          console.log(`Sending email to ${payment.tenant.email}`)
          await sendPaymentConfirmation({
            tenantName: payment.tenant.fullName,
            tenantEmail: payment.tenant.email,
            propertyName: payment.unit.property.name,
            unitName: payment.unit.name,
            amountPaid: payment.amountDue,
            paidDate: now,
            paymentType: payment.type || 'OTHER',
            receiptNumber: payment.id.slice(0, 8).toUpperCase(),
          })
          console.log(`✅ Email sent to ${payment.tenant.email}`)
        } catch (emailError) {
          console.error(`❌ Failed to send confirmation to ${payment.tenant.email}:`, emailError)
        }
      } else {
        console.warn(`No email for tenant in payment ${payment.id}`)
      }
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Mark payments paid error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
