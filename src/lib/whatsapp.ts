interface WhatsAppNotificationData {
  phoneNumber: string // Format: country code + number (e.g., "27821234567")
  tenantName: string
  propertyName: string
  unitName: string
  amountDue: number
  dueDate: string
  daysLate: number
}

interface WhatsAppReminderData {
  phoneNumber: string
  tenantName: string
  propertyName: string
  unitName: string
  amountDue: number
  dueDate: string
  daysUntilDue: number
}

interface WhatsAppSettings {
  provider: 'twilio' | 'wati' | 'gupshup' | 'meta'
  accountSid?: string // Twilio
  authToken?: string // Twilio
  fromNumber?: string // Twilio
  apiKey?: string // WATI/Gupshup
  apiUrl?: string // WATI/Gupshup
  phoneNumberId?: string // Meta/Facebook
  accessToken?: string // Meta/Facebook
}

async function getWhatsAppSettings(): Promise<WhatsAppSettings | null> {
  try {
    // Fetch from database settings
    const response = await fetch('/api/admin/settings/whatsapp')
    if (!response.ok) return null
    return await response.json()
  } catch (error) {
    console.error('Failed to fetch WhatsApp settings:', error)
    return null
  }
}

function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters
  return phone.replace(/\D/g, '')
}

async function sendViaTwilio(
  settings: WhatsAppSettings,
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    if (!settings.accountSid || !settings.authToken || !settings.fromNumber) {
      return { success: false, error: 'Twilio credentials not configured' }
    }

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${settings.accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${settings.accountSid}:${settings.authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          To: `whatsapp:+${formatPhoneNumber(phoneNumber)}`,
          From: `whatsapp:${settings.fromNumber}`,
          Body: message,
        }),
      }
    )

    if (!response.ok) {
      const error = await response.json()
      console.error('Twilio API error:', error)
      return { success: false, error: error.message || 'Failed to send' }
    }

    const result = await response.json()
    return { success: true, messageId: result.sid }
  } catch (error) {
    console.error('Twilio error:', error)
    return { success: false, error: 'Exception occurred' }
  }
}

async function sendViaWATI(
  settings: WhatsAppSettings,
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    if (!settings.apiKey || !settings.apiUrl) {
      return { success: false, error: 'WATI credentials not configured' }
    }

    const response = await fetch(`${settings.apiUrl}/api/v1/sendSessionMessage`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone_number: formatPhoneNumber(phoneNumber),
        message_text: message,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('WATI API error:', error)
      return { success: false, error: error.message || 'Failed to send' }
    }

    const result = await response.json()
    return { success: true, messageId: result.messageId }
  } catch (error) {
    console.error('WATI error:', error)
    return { success: false, error: 'Exception occurred' }
  }
}

async function sendViaGupshup(
  settings: WhatsAppSettings,
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    if (!settings.apiKey || !settings.fromNumber) {
      return { success: false, error: 'Gupshup credentials not configured' }
    }

    const response = await fetch(
      'https://api.gupshup.io/sm/api/v1/msg',
      {
        method: 'POST',
        headers: {
          'apikey': settings.apiKey,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          channel: 'whatsapp',
          source: settings.fromNumber,
          destination: formatPhoneNumber(phoneNumber),
          'src.name': 'KinQuest',
          message: message,
        }),
      }
    )

    if (!response.ok) {
      const error = await response.json()
      console.error('Gupshup API error:', error)
      return { success: false, error: error.message || 'Failed to send' }
    }

    const result = await response.json()
    return { success: true, messageId: result.messageId }
  } catch (error) {
    console.error('Gupshup error:', error)
    return { success: false, error: 'Exception occurred' }
  }
}

async function sendViaMeta(
  settings: WhatsAppSettings,
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    if (!settings.accessToken || !settings.phoneNumberId) {
      return { success: false, error: 'Meta WhatsApp credentials not configured' }
    }

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${settings.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${settings.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: formatPhoneNumber(phoneNumber),
          type: 'text',
          text: { body: message },
        }),
      }
    )

    if (!response.ok) {
      const error = await response.json()
      console.error('Meta WhatsApp API error:', error)
      return { success: false, error: error.error?.message || 'Failed to send' }
    }

    const result = await response.json()
    return { success: true, messageId: result.messages?.[0]?.id }
  } catch (error) {
    console.error('Meta WhatsApp error:', error)
    return { success: false, error: 'Exception occurred' }
  }
}

export async function sendWhatsAppMessage(
  phoneNumber: string,
  message: string
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const settings = await getWhatsAppSettings()

  if (!settings) {
    return { success: false, error: 'WhatsApp not configured' }
  }

  switch (settings.provider) {
    case 'twilio':
      return sendViaTwilio(settings, phoneNumber, message)
    case 'wati':
      return sendViaWATI(settings, phoneNumber, message)
    case 'gupshup':
      return sendViaGupshup(settings, phoneNumber, message)
    case 'meta':
      return sendViaMeta(settings, phoneNumber, message)
    default:
      return { success: false, error: 'Unknown provider' }
  }
}

export async function sendWhatsAppLatePaymentNotification(
  data: WhatsAppNotificationData
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const message = `🚨 *Payment Reminder*

Dear ${data.tenantName},

Your rent payment for *${data.propertyName} - ${data.unitName}* is *${data.daysLate} days overdue*.

*Amount Due:* $${data.amountDue.toLocaleString()}
*Original Due Date:* ${new Date(data.dueDate).toLocaleDateString()}

Please arrange payment as soon as possible to avoid additional late fees.

For assistance, please contact us through your KinQuest portal.

Thank you,
KinQuest Property Management`

  return sendWhatsAppMessage(data.phoneNumber, message)
}

export async function sendWhatsAppPaymentReminder(
  data: WhatsAppReminderData
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const message = `📋 *Upcoming Payment Reminder*

Hi ${data.tenantName},

This is a friendly reminder that your rent payment is due in *${data.daysUntilDue} days*.

*Property:* ${data.propertyName} - ${data.unitName}
*Amount Due:* $${data.amountDue.toLocaleString()}
*Due Date:* ${new Date(data.dueDate).toLocaleDateString()}

You can make payment through your KinQuest portal.

Thank you,
KinQuest Property Management`

  return sendWhatsAppMessage(data.phoneNumber, message)
}

// Server-side version for use in API routes and cron jobs
export async function sendWhatsAppMessageServer(
  phoneNumber: string,
  message: string,
  settingsOverride?: WhatsAppSettings
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const settings = settingsOverride || await getWhatsAppSettingsServer()

  if (!settings) {
    return { success: false, error: 'WhatsApp not configured' }
  }

  switch (settings.provider) {
    case 'twilio':
      return sendViaTwilio(settings, phoneNumber, message)
    case 'wati':
      return sendViaWATI(settings, phoneNumber, message)
    case 'gupshup':
      return sendViaGupshup(settings, phoneNumber, message)
    case 'meta':
      return sendViaMeta(settings, phoneNumber, message)
    default:
      return { success: false, error: 'Unknown provider' }
  }
}

async function getWhatsAppSettingsServer(): Promise<WhatsAppSettings | null> {
  try {
    const { prisma } = await import('@/lib/prisma')
    const setting = await prisma.setting.findUnique({
      where: { key: 'whatsapp_config' },
    })

    if (!setting || !setting.value) return null

    return JSON.parse(setting.value as string)
  } catch (error) {
    console.error('Failed to fetch WhatsApp settings from DB:', error)
    return null
  }
}

export async function sendWhatsAppLatePaymentNotificationServer(
  data: WhatsAppNotificationData,
  settings?: WhatsAppSettings
): Promise<{ success: boolean; error?: string; messageId?: string }> {
  const message = `🚨 *Payment Reminder*

Dear ${data.tenantName},

Your rent payment for *${data.propertyName} - ${data.unitName}* is *${data.daysLate} days overdue*.

*Amount Due:* $${data.amountDue.toLocaleString()}
*Original Due Date:* ${new Date(data.dueDate).toLocaleDateString()}

Please arrange payment as soon as possible to avoid additional late fees.

For assistance, please contact us through your KinQuest portal.

Thank you,
KinQuest Property Management`

  return sendWhatsAppMessageServer(data.phoneNumber, message, settings)
}
