import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { generateInvoice } from '@/lib/invoice-generator'

/**
 * Download invoice PDF
 * GET /api/payments/[id]/invoice
 */
export async function GET(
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

    // Fetch payment with all related data
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        tenant: {
          select: {
            fullName: true,
            email: true,
          },
        },
        unit: {
          include: {
            property: {
              select: {
                name: true,
                landlordId: true,
              },
            },
          },
        },
      },
    })

    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    // Check authorization
    if (payment.unit.property.landlordId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Get landlord information
    const landlord = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    })

    // Generate invoice PDF
    const invoiceNumber = `INV-${payment.id.slice(0, 8).toUpperCase()}`
    
    const invoicePdf = generateInvoice({
      invoiceNumber,
      tenantName: payment.tenant?.fullName || 'Unknown Tenant',
      propertyName: payment.unit.property.name,
      unitName: payment.unit.name,
      amountDue: payment.amountDue,
      dueDate: payment.dueDate,
      paymentType: payment.type || 'OTHER',
      status: payment.status,
      landlordName: landlord?.name || undefined,
      landlordEmail: landlord?.email || undefined,
      paidDate: payment.paidDate || undefined,
      amountPaid: payment.amountPaid || undefined,
    })

    // Return PDF as response
    return new NextResponse(Buffer.from(invoicePdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoiceNumber}.pdf"`,
      },
    })
  } catch (error) {
    console.error('Invoice generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate invoice' },
      { status: 500 }
    )
  }
}
