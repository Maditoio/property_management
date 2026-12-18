import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const sessionUser = session.user as { id: string; role?: 'SUPER_ADMIN' | 'LANDLORD' }
    const role = sessionUser.role
    if (role !== 'SUPER_ADMIN' && role !== 'LANDLORD') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const minRisk = searchParams.get('minRisk')
    const maxRisk = searchParams.get('maxRisk')
    const improving = searchParams.get('improving')

    const where: Prisma.TenantScoreWhereInput = {}

    if (role === 'LANDLORD') {
      where.tenant = {
        unit: {
          property: {
            landlordId: sessionUser.id,
          },
        },
      }
    }

    const riskScoreFilter: Prisma.FloatFilter = {}

    if (minRisk) {
      riskScoreFilter.gte = parseFloat(minRisk)
    }

    if (maxRisk) {
      riskScoreFilter.lte = parseFloat(maxRisk)
    }

    if (Object.keys(riskScoreFilter).length > 0) {
      where.riskScore = riskScoreFilter
    }

    if (improving !== null) {
      where.improving = improving === 'true'
    }

    const scores = await prisma.tenantScore.findMany({
      where,
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                  },
                },
              },
            },
            payments: {
              orderBy: { dueDate: 'desc' },
              take: 5,
            },
          },
        },
      },
      orderBy: { riskScore: 'desc' },
    })

    return NextResponse.json({ scores })
  } catch (error) {
    console.error('Tenant scores error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
