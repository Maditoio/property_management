import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { sendPaymentConfirmation } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Send test payment confirmation email
    await sendPaymentConfirmation({
      tenantName: 'Test Tenant',
      tenantEmail: email,
      propertyName: 'Test Property',
      unitName: 'Unit 101',
      amountPaid: 1500.00,
      paidDate: new Date(),
      paymentType: 'RENT',
      receiptNumber: 'TEST-' + Date.now().toString().slice(-6),
    })

    return NextResponse.json({ 
      success: true, 
      message: `Test email sent to ${email}` 
    })
  } catch (error) {
    console.error('Test email error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send test email' },
      { status: 500 }
    )
  }
}
