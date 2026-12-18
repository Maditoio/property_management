import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'
import { encrypt, hashForSearch } from '@/lib/encryption'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, name, phone } = body

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if user exists
    const normalizedEmail = String(email).trim().toLowerCase()
    const normalizedPhone = phone ? String(phone).trim() : undefined

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        emailEncrypted: encrypt(normalizedEmail),
        emailHash: hashForSearch(normalizedEmail),
        password: hashedPassword,
        name,
        phone: normalizedPhone,
        phoneEncrypted: encrypt(normalizedPhone),
        phoneHash: hashForSearch(normalizedPhone),
        role: 'LANDLORD', // Default role
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    })

    // Onboarding: create sample property/unit
    await prisma.property.create({
      data: {
        name: 'Demo Property',
        type: 'house',
        address: '123 Demo St, Sample City',
        streetAddress: '123 Demo St',
        city: 'Sample City',
        landlordId: user.id,
        units: {
          create: [{
            name: 'Unit 101',
            monthlyRent: 1000,
            deposit: 500,
            status: 'available',
          }],
        },
      },
    })

    // Onboarding: send welcome email
    try {
      const { sendWelcomeEmail } = await import('@/lib/email')
      await sendWelcomeEmail({
        name: user.name,
        email: user.email,
      })
    } catch (e) {
      console.error('Failed to send welcome email:', e)
    }

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
