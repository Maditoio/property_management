import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

/**
 * Search for existing tenants by email or idNumber
 * GET /api/tenants/search?email=...&idNumber=...
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')
    const idNumber = searchParams.get('idNumber')

    // Build search conditions
    const conditions: any[] = []

    // Search by email (exact match, case-insensitive)
    if (email && email.trim()) {
      conditions.push({
        email: {
          equals: email.trim(),
          mode: 'insensitive',
        },
      })
    }

    // Search by ID number (exact match)
    if (idNumber && idNumber.trim()) {
      conditions.push({
        idNumber: {
          equals: idNumber.trim(),
          mode: 'insensitive',
        },
      })
    }

    // If no search criteria provided, return empty array
    if (conditions.length === 0) {
      return NextResponse.json({ tenants: [] })
    }

    // Find tenants matching any of the conditions
    const tenants = await prisma.tenant.findMany({
      where: {
        unit: {
          property: {
            landlordId: userId,
          },
        },
        OR: conditions,
      },
      include: {
        unit: {
          include: {
            property: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ tenants })
  } catch (error) {
    console.error('Search tenants error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
