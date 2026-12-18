import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { sendPaymentReceipt } from '@/lib/email'
import { generateReceipt } from '@/lib/receipt-generator'

/**
 * Mark one or more payments as paid and send PDF receipts
 * POST /api/payments/mark-paid
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const body = await request.json()
    const { paymentIds } = body

    if (!Array.isArray(paymentIds) || paymentIds.length === 0) {
      return NextResponse.json(
        { error: 'No payment IDs provided' },
        { status: 400 }
      )
    }

    // Verify all payments belong to user's properties
    const payments = await prisma.payment.findMany({
      where: {
        id: { in: paymentIds },
      },
      include: {
        unit: {
          include: {
            property: true,
          },
        },
      },
    })

    // Check authorization
    for (const payment of payments) {
      if (payment.unit.property.landlordId !== userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
      }
    }

    const now = new Date()

    // Get landlord information for receipts
    const landlord = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    })

    // If revert flag is set, mark as UNPAID
    if (body.revert) {
      const revertPromises = payments.map(payment =>
        prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: 'UNPAID',
            paidDate: null,
            amountPaid: 0,
          },
        })
      )
      await Promise.all(revertPromises)
      // Sync dashboard metrics after revert
      const { syncDashboardMetricsAsync } = await import('@/lib/dashboard-sync')
      syncDashboardMetricsAsync(userId)
      return NextResponse.json({ success: true, reverted: paymentIds }, { status: 200 })
    }
    // Mark all payments as paid and update amountPaid individually
    const updatePromises = payments.map(payment => 
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'PAID',
          paidDate: now,
          amountPaid: payment.amountDue,
        },
      })
    )
    
    await Promise.all(updatePromises)

    // Generate and send receipts
    console.log(`Generating and sending receipts for ${payments.length} payment(s)...`)
    
    // Re-fetch payments with complete data for receipt generation
    const paymentDetails = await prisma.payment.findMany({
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
    
    let successCount = 0
    let failedCount = 0
    
    // Process each payment individually to handle failures gracefully
    for (const payment of paymentDetails) {
      console.log(`Processing payment ${payment.id}:`, {
        tenantId: payment.tenantId,
        hasTenant: !!payment.tenant,
        tenantName: payment.tenant?.fullName,
        tenantEmail: payment.tenant?.email || 'NO EMAIL',
      })
      
      if (!payment.tenant?.email) {
        console.warn(`⚠️ Skipping payment ${payment.id}: Tenant has no email`)
        failedCount++
        continue
      }

      try {
        const receiptNumber = `REC-${payment.id.slice(0, 8).toUpperCase()}`
        
        // Generate PDF receipt
        console.log(`Generating PDF receipt ${receiptNumber}...`)
        const receiptPdf = generateReceipt({
          receiptNumber,
          tenantName: payment.tenant.fullName,
          tenantEmail: payment.tenant.email,
          propertyName: payment.unit.property.name,
          unitName: payment.unit.name,
          amountPaid: payment.amountPaid || payment.amountDue,
          paidDate: payment.paidDate || now,
          paymentType: payment.type || 'OTHER',
          landlordName: landlord?.name || undefined,
        })
        
        console.log(`✓ PDF generated (${receiptPdf.length} bytes)`)
        
        // Send receipt email with PDF attachment
        console.log(`Sending receipt email to ${payment.tenant.email}...`)
        await sendPaymentReceipt({
          tenantName: payment.tenant.fullName,
          tenantEmail: payment.tenant.email,
          propertyName: payment.unit.property.name,
          unitName: payment.unit.name,
          amountPaid: payment.amountPaid || payment.amountDue,
          paidDate: payment.paidDate || now,
          paymentType: payment.type || 'OTHER',
          receiptNumber,
          receiptPdf,
        })
        
        console.log(`✅ Receipt sent successfully to ${payment.tenant.email}`)
        successCount++
      } catch (error) {
        console.error(`❌ Failed to generate/send receipt for payment ${payment.id}:`, error)
        failedCount++
      }
    }
    
    console.log(`Receipt processing complete: ${successCount} sent, ${failedCount} failed`)

    return NextResponse.json({ 
      success: true, 
      updated: paymentIds.length,
      receipts: {
        sent: successCount,
        failed: failedCount,
      }
    })
  } catch (error) {
    console.error('Mark payments paid error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
