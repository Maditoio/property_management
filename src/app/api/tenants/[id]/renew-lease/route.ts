import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const params = await context.params
    const { leaseStart, leaseEnd, notes } = await request.json()

    if (!leaseStart || !leaseEnd) {
      return NextResponse.json(
        { error: 'Both lease dates are required' },
        { status: 400 }
      )
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: params.id },
      include: { unit: { include: { property: true } } },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found' },
        { status: 404 }
      )
    }

    // Check authorization - user must be landlord or super admin
    const userRole = (session.user as any).role
    const userId = (session.user as any).id

    if (userRole === 'LANDLORD') {
      const property = await prisma.property.findUnique({
        where: { id: tenant.unit.property.id },
      })
      if (property?.landlordId !== userId) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 403 }
        )
      }
    } else if (userRole !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      )
    }

    // Update tenant lease dates and status
    const updatedTenant = await prisma.tenant.update({
      where: { id: params.id },
      data: {
        leaseStart: new Date(leaseStart),
        leaseEnd: new Date(leaseEnd),
        status: 'ACTIVE',
      },
    })

    // Add note if provided
    if (notes) {
      await prisma.note.create({
        data: {
          tenantId: params.id,
          type: 'note',
          content: `Lease renewed from ${new Date(leaseStart).toLocaleDateString()} to ${new Date(leaseEnd).toLocaleDateString()}. ${notes}`,
        },
      })
    }

    return NextResponse.json({ tenant: updatedTenant }, { status: 200 })
  } catch (error) {
    console.error('Renew lease error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
