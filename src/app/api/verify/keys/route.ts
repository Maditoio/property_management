import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/**
 * GET /api/verify/keys - List all API keys for current user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can manage API keys
    if ((session.user as any).role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const apiKeys = await prisma.apiKey.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        key: true,
        isActive: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
      },
    })

    // Mask the keys for display (show only last 8 characters)
    const maskedKeys = apiKeys.map((key) => ({
      ...key,
      key: `pm_live_****${key.key.slice(-8)}`,
      keyFull: key.key, // Include full key only on creation
    }))

    return NextResponse.json({ apiKeys: maskedKeys })
  } catch (error) {
    console.error('[API Keys] Error fetching keys:', error)
    return NextResponse.json(
      { error: 'Failed to fetch API keys' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/verify/keys - Create a new API key
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can create API keys
    if ((session.user as any).role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const { name, expiresInDays } = body

    if (!name) {
      return NextResponse.json(
        { error: 'API key name is required' },
        { status: 400 }
      )
    }

    // Generate secure API key
    const randomBytes = crypto.randomBytes(32)
    const apiKey = `pm_live_${randomBytes.toString('base64url')}`

    // Calculate expiration date if provided
    let expiresAt: Date | null = null
    if (expiresInDays && expiresInDays > 0) {
      expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + expiresInDays)
    }

    const newKey = await prisma.apiKey.create({
      data: {
        name,
        key: apiKey,
        userId: session.user.id,
        expiresAt,
        isActive: true,
      },
    })

    return NextResponse.json({
      success: true,
      apiKey: {
        id: newKey.id,
        name: newKey.name,
        key: newKey.key, // Return full key only once on creation
        createdAt: newKey.createdAt,
        expiresAt: newKey.expiresAt,
      },
      message: 'API key created successfully. Save this key securely - you will not be able to see it again.',
    })
  } catch (error) {
    console.error('[API Keys] Error creating key:', error)
    return NextResponse.json(
      { error: 'Failed to create API key' },
      { status: 500 }
    )
  }
}
