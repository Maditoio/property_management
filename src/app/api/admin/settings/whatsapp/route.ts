import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userRole = (session.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' })?.role

    if (userRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Get WhatsApp settings
    const setting = await prisma.setting.findUnique({
      where: { key: 'whatsapp_config' },
    })

    if (!setting || !setting.value) {
      return NextResponse.json({ 
        provider: 'twilio',
        accountSid: '',
        authToken: '',
        fromNumber: '',
        apiKey: '',
        apiUrl: '',
        phoneNumberId: '',
        accessToken: '',
      })
    }

    const config = JSON.parse(setting.value)
    return NextResponse.json(config)
  } catch (error) {
    console.error('Get WhatsApp settings error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userRole = (session.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' })?.role

    if (userRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const {
      provider,
      accountSid,
      authToken,
      fromNumber,
      apiKey,
      apiUrl,
      phoneNumberId,
      accessToken,
    } = body

    if (!provider) {
      return NextResponse.json(
        { error: 'Provider is required' },
        { status: 400 }
      )
    }

    // Validate required fields based on provider
    if (provider === 'twilio' && (!accountSid || !authToken || !fromNumber)) {
      return NextResponse.json(
        { error: 'Twilio requires Account SID, Auth Token, and From Number' },
        { status: 400 }
      )
    }

    if (provider === 'wati' && (!apiKey || !apiUrl)) {
      return NextResponse.json(
        { error: 'WATI requires API Key and API URL' },
        { status: 400 }
      )
    }

    if (provider === 'gupshup' && (!apiKey || !fromNumber)) {
      return NextResponse.json(
        { error: 'Gupshup requires API Key and From Number' },
        { status: 400 }
      )
    }

    if (provider === 'meta' && (!accessToken || !phoneNumberId)) {
      return NextResponse.json(
        { error: 'Meta WhatsApp requires Access Token and Phone Number ID' },
        { status: 400 }
      )
    }

    const config = {
      provider,
      accountSid: accountSid || '',
      authToken: authToken || '',
      fromNumber: fromNumber || '',
      apiKey: apiKey || '',
      apiUrl: apiUrl || '',
      phoneNumberId: phoneNumberId || '',
      accessToken: accessToken || '',
    }

    // Upsert the setting
    await prisma.setting.upsert({
      where: { key: 'whatsapp_config' },
      update: {
        value: JSON.stringify(config),
        updatedAt: new Date(),
      },
      create: {
        key: 'whatsapp_config',
        value: JSON.stringify(config),
      },
    })

    return NextResponse.json({ success: true, message: 'WhatsApp settings saved successfully' })
  } catch (error) {
    console.error('Save WhatsApp settings error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userRole = (session.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' })?.role

    if (userRole !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    // Delete WhatsApp settings
    await prisma.setting.delete({
      where: { key: 'whatsapp_config' },
    }).catch(() => {
      // Ignore error if setting doesn't exist
    })

    return NextResponse.json({ success: true, message: 'WhatsApp settings deleted successfully' })
  } catch (error) {
    console.error('Delete WhatsApp settings error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
