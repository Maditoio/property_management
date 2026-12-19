import { Resend } from 'resend'

let resendClient: Resend | null = null

function getResend(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is not configured')
    }
    resendClient = new Resend(apiKey)
  }
  return resendClient
}

export async function sendWelcomeEmail({ name, email }: { name: string; email: string }) {
  try {
    const result = await getResend().emails.send({
      from: 'KinQuest <onboarding@resend.dev>',
      to: email,
      subject: 'Welcome to KinQuest Property Management!',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #6366f1 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
              .header h1 { margin: 0; font-size: 28px; }
              .content { background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
              .button { background: #6366f1; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; display: inline-block; font-weight: 600; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>👋 Welcome, ${name}!</h1>
              </div>
              <div class="content">
                <p>Thank you for joining KinQuest Property Management. Your account is ready and a sample property has been created for you.</p>
                <ul>
                  <li>Explore your dashboard and see your sample property and unit.</li>
                  <li>Add your own properties, units, and tenants.</li>
                  <li>Set up payments and automate reminders.</li>
                </ul>
                <p>To get started, check out our <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/docs" class="button">Documentation</a> or visit the <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" class="button">Dashboard</a>.</p>
                <p>If you have any questions, reply to this email or visit our help center.</p>
              </div>
              <div class="footer">
                <p>This is an automated welcome email. Please do not reply directly.</p>
                <p>&copy; 2026 KinQuest. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
    })
    return { success: true, messageId: result.data?.id || 'unknown' }
  } catch (error) {
    console.error('[Email] Failed to send welcome email:', error)
    throw error
  }
}

export interface PaymentReminderData {
  tenantName: string
  tenantEmail: string
  propertyName: string
  dueDate: Date
  amountDue: number
  daysUntilDue: number
  paymentFrequency?: string
  monthsCovered?: number
}

export interface PaymentConfirmationData {
  tenantName: string
  tenantEmail: string
  propertyName: string
  unitName: string
  amountPaid: number
  paidDate: Date
  paymentType: string
  receiptNumber: string
}

export interface LatePaymentNotificationData {
  landlordName: string
  landlordEmail: string
  tenantName: string
  propertyName: string
  unitName: string
  amountDue: number
  dueDate: Date
  daysLate: number
}

export async function sendPaymentReminder(data: PaymentReminderData) {
  try {
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(data.dueDate)

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(data.amountDue)

    const frequencyLabel = (() => {
      switch (data.paymentFrequency) {
        case 'QUARTERLY':
          return 'Every 3 Months'
        case 'SEMI_ANNUALLY':
          return 'Every 6 Months'
        case 'ANNUALLY':
          return 'Yearly'
        case 'BIANNUALLY':
          return 'Every 2 Years'
        default:
          return 'Monthly'
      }
    })()

    const coverageLabel = data.monthsCovered && data.monthsCovered > 1
      ? `${data.monthsCovered} months covered`
      : '1 month covered'

    const result = await getResend().emails.send({
      from: 'KinQuest <onboarding@resend.dev>',
      to: data.tenantEmail,
      subject: `Rent Payment Reminder - ${data.propertyName}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #dc2626 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
              .header h1 { margin: 0; font-size: 28px; }
              .content { background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
              .detail { margin: 15px 0; }
              .label { color: #666; font-size: 14px; }
              .value { font-size: 18px; font-weight: 600; color: #1f2937; }
              .amount { color: #dc2626; }
              .action { text-align: center; margin: 30px 0; }
              .button { background: #dc2626; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; display: inline-block; font-weight: 600; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
              .urgent { background: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🏠 Rent Payment Reminder</h1>
              </div>
              
              <div class="content">
                <p>Hi ${data.tenantName},</p>
                
                <p>This is a friendly reminder that your rent payment is due soon.</p>
                
                <div class="detail">
                  <div class="label">Property</div>
                  <div class="value">${data.propertyName}</div>
                </div>
                
                <div class="detail">
                  <div class="label">Amount Due</div>
                  <div class="value amount">${formattedAmount}</div>
                </div>
                
                <div class="detail">
                  <div class="label">Due Date</div>
                  <div class="value">${formattedDate}</div>
                </div>
                
                <div class="detail">
                  <div class="label">Days Until Due</div>
                  <div class="value">${data.daysUntilDue} day${data.daysUntilDue !== 1 ? 's' : ''}</div>
                </div>

                <div class="detail">
                  <div class="label">Payment Schedule</div>
                  <div class="value">${frequencyLabel} (${coverageLabel})</div>
                </div>
              </div>
              
              <div class="urgent">
                <strong>⏰ Please arrange payment before the due date to avoid late fees.</strong>
              </div>
              
              <div class="action">
                <p>If you have any questions or need payment arrangements, please contact your landlord.</p>
              </div>
              
              <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>&copy; 2026 KinQuest. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
    })

    return { success: true, messageId: result.data?.id || 'unknown' }
  } catch (error) {
    console.error('[Email] Failed to send payment reminder:', error)
    throw error
  }
}

export async function sendPaymentConfirmation(data: PaymentConfirmationData) {
  try {
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(data.paidDate)

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(data.amountPaid)

    const paymentTypeLabel = data.paymentType === 'DEPOSIT' ? 'Security Deposit' : 
                             data.paymentType === 'RENT' ? 'Rent Payment' : 'Payment'

    const result = await getResend().emails.send({
      from: 'KinQuest <onboarding@resend.dev>',
      to: data.tenantEmail,
      subject: `Payment Confirmation - ${paymentTypeLabel}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
              .header h1 { margin: 0; font-size: 28px; }
              .content { background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
              .detail { margin: 15px 0; }
              .label { color: #666; font-size: 14px; }
              .value { font-size: 18px; font-weight: 600; color: #1f2937; }
              .amount { color: #059669; font-size: 24px; }
              .success-badge { background: #d1fae5; color: #065f46; padding: 8px 16px; border-radius: 20px; display: inline-block; font-weight: 600; margin: 20px 0; }
              .receipt-box { background: white; border: 2px dashed #d1d5db; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>✅ Payment Received</h1>
              </div>
              
              <div class="content">
                <p>Hi ${data.tenantName},</p>
                
                <div class="success-badge">Payment Confirmed</div>
                
                <p>We've received your payment. Thank you for your prompt payment!</p>
                
                <div class="receipt-box">
                  <div class="detail">
                    <div class="label">Receipt Number</div>
                    <div class="value">${data.receiptNumber}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Payment Type</div>
                    <div class="value">${paymentTypeLabel}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Property</div>
                    <div class="value">${data.propertyName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Unit</div>
                    <div class="value">${data.unitName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Amount Paid</div>
                    <div class="value amount">${formattedAmount}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Payment Date</div>
                    <div class="value">${formattedDate}</div>
                  </div>
                </div>
                
                <p style="color: #666; font-size: 14px;">Please keep this email as your payment receipt for your records.</p>
              </div>
              
              <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>If you have any questions, please contact your landlord.</p>
                <p>&copy; 2026 KinQuest. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
    })

    return { success: true, messageId: result.data?.id || 'unknown' }
  } catch (error) {
    console.error('[Email] Failed to send payment confirmation:', error)
    throw error
  }
}

export async function sendLatePaymentNotification(data: LatePaymentNotificationData) {
  try {
    const formattedDueDate = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(data.dueDate)

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(data.amountDue)

    const result = await getResend().emails.send({
      from: 'KinQuest <onboarding@resend.dev>',
      to: data.landlordEmail,
      subject: `🚨 Late Payment Alert - ${data.tenantName} (${data.daysLate} days late)`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
              .header h1 { margin: 0; font-size: 28px; }
              .alert-badge { background: #fef2f2; color: #991b1b; padding: 12px 20px; border-radius: 8px; display: inline-block; font-weight: 600; margin: 20px 0; border-left: 4px solid #dc2626; }
              .content { background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
              .detail { margin: 15px 0; }
              .label { color: #666; font-size: 14px; }
              .value { font-size: 18px; font-weight: 600; color: #1f2937; }
              .amount { color: #dc2626; font-size: 24px; }
              .late-days { color: #dc2626; font-size: 28px; font-weight: bold; }
              .info-box { background: white; border-left: 4px solid #dc2626; padding: 20px; border-radius: 4px; margin: 20px 0; }
              .action { text-align: center; margin: 30px 0; }
              .button { background: #dc2626; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; display: inline-block; font-weight: 600; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🚨 Late Payment Alert</h1>
              </div>
              
              <div class="alert-badge">
                ⚠️ Payment is ${data.daysLate} day${data.daysLate !== 1 ? 's' : ''} overdue
              </div>
              
              <div class="content">
                <p>Hi ${data.landlordName},</p>
                
                <p>A tenant payment is now overdue. Here are the details:</p>
                
                <div class="info-box">
                  <div class="detail">
                    <div class="label">Tenant</div>
                    <div class="value">${data.tenantName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Property</div>
                    <div class="value">${data.propertyName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Unit</div>
                    <div class="value">${data.unitName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Amount Due</div>
                    <div class="value amount">${formattedAmount}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Original Due Date</div>
                    <div class="value">${formattedDueDate}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Days Late</div>
                    <div class="late-days">${data.daysLate}</div>
                  </div>
                </div>
                
                <p><strong>Recommended Actions:</strong></p>
                <ul>
                  <li>Contact the tenant to follow up on payment</li>
                  <li>Review your lease agreement for late fee terms</li>
                  <li>Document all communication attempts</li>
                  <li>Consider sending a formal payment demand letter</li>
                </ul>
              </div>
              
              <div class="action">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard" class="button">
                  View Dashboard
                </a>
              </div>
              
              <div class="footer">
                <p>This is an automated notification from KinQuest.</p>
                <p>&copy; 2026 KinQuest. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
    })

    return { success: true, messageId: result.data?.id || 'unknown' }
  } catch (error) {
    console.error('[Email] Failed to send late payment notification:', error)
    throw error
  }
}

export interface ReceiptEmailData {
  tenantName: string
  tenantEmail: string
  propertyName: string
  unitName: string
  amountPaid: number
  paidDate: Date
  paymentType: string
  receiptNumber: string
  receiptPdf: Buffer
}

/**
 * Send payment receipt email with PDF attachment
 */
export async function sendPaymentReceipt(data: ReceiptEmailData) {
  try {
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(data.paidDate)

    const formattedAmount = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(data.amountPaid)

    const paymentTypeLabel = data.paymentType === 'DEPOSIT' ? 'Security Deposit' : 
                             data.paymentType === 'RENT' ? 'Rent Payment' : 'Payment'

    const result = await getResend().emails.send({
      from: 'KinQuest <onboarding@resend.dev>',
      to: data.tenantEmail,
      subject: `Payment Receipt - ${paymentTypeLabel} (${data.receiptNumber})`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; text-align: center; }
              .header h1 { margin: 0; font-size: 28px; }
              .header .icon { font-size: 48px; margin-bottom: 10px; }
              .content { background: #f9fafb; padding: 25px; border-radius: 8px; margin-bottom: 20px; }
              .detail { margin: 15px 0; }
              .label { color: #666; font-size: 14px; margin-bottom: 4px; }
              .value { font-size: 18px; font-weight: 600; color: #1f2937; }
              .amount { color: #059669; font-size: 28px; font-weight: bold; }
              .success-badge { background: #d1fae5; color: #065f46; padding: 10px 20px; border-radius: 20px; display: inline-block; font-weight: 600; margin: 20px 0; }
              .receipt-box { background: white; border: 2px solid #d1fae5; padding: 25px; border-radius: 12px; margin: 20px 0; }
              .divider { height: 1px; background: linear-gradient(to right, transparent, #d1d5db, transparent); margin: 20px 0; }
              .attachment-note { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; border-radius: 4px; margin: 20px 0; }
              .attachment-note strong { color: #1e40af; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="icon">📄</div>
                <h1>Payment Receipt</h1>
                <p style="margin: 5px 0 0 0; opacity: 0.95;">Your payment has been processed</p>
              </div>
              
              <div class="content">
                <p style="font-size: 16px;">Hi <strong>${data.tenantName}</strong>,</p>
                
                <div class="success-badge">✓ Payment Confirmed</div>
                
                <p>Thank you for your payment! Your transaction has been successfully processed and recorded.</p>
                
                <div class="receipt-box">
                  <div class="detail">
                    <div class="label">Receipt Number</div>
                    <div class="value">${data.receiptNumber}</div>
                  </div>
                  
                  <div class="divider"></div>
                  
                  <div class="detail">
                    <div class="label">Payment Type</div>
                    <div class="value">${paymentTypeLabel}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Property</div>
                    <div class="value">${data.propertyName}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Unit</div>
                    <div class="value">${data.unitName}</div>
                  </div>
                  
                  <div class="divider"></div>
                  
                  <div class="detail">
                    <div class="label">Amount Paid</div>
                    <div class="value amount">${formattedAmount}</div>
                  </div>
                  
                  <div class="detail">
                    <div class="label">Payment Date</div>
                    <div class="value">${formattedDate}</div>
                  </div>
                </div>
                
                <div class="attachment-note">
                  <strong>📎 PDF Receipt Attached</strong>
                  <p style="margin: 8px 0 0 0;">A detailed PDF receipt is attached to this email. Please save it for your records and tax purposes.</p>
                </div>
                
                <p style="color: #666; font-size: 14px; margin-top: 20px;">
                  If you have any questions about this payment or notice any discrepancies, please contact your property manager immediately.
                </p>
              </div>
              
              <div class="footer">
                <p><strong>KinQuest Property Management</strong></p>
                <p>This is an automated receipt. Please save this email and the attached PDF for your records.</p>
                <p style="margin-top: 15px;">&copy; 2026 KinQuest. All rights reserved.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      attachments: [
        {
          filename: `receipt-${data.receiptNumber}.pdf`,
          content: data.receiptPdf,
        },
      ],
    })

    console.log(`[Email] Receipt sent to ${data.tenantEmail}:`, result.data?.id)
    return { success: true, messageId: result.data?.id || 'unknown' }
  } catch (error) {
    console.error('[Email] Failed to send payment receipt:', error)
    throw error
  }
}
