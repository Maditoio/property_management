import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: tenantId } = await params

    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
      include: {
        unit: {
          include: {
            property: true,
          },
        },
        payments: {
          orderBy: { dueDate: 'desc' },
        },
        notes: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    return NextResponse.json({ tenant })
  } catch (error) {
    console.error('Get tenant error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: tenantId } = await params
    const body = await request.json()

    // Verify tenant belongs to user
    const existingTenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!existingTenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        fullName: body.fullName,
        phone: body.phone,
        email: body.email,
        idNumber: body.idNumber,
        passportNo: body.passportNo,
        leaseStart: body.leaseStart ? new Date(body.leaseStart) : undefined,
        leaseEnd: body.leaseEnd ? new Date(body.leaseEnd) : undefined,
        rentDueDay: body.rentDueDay ? parseInt(body.rentDueDay) : undefined,
        status: body.status,
      },
    })

    return NextResponse.json({ tenant })
  } catch (error) {
    console.error('Update tenant error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: tenantId } = await params

    // Verify tenant belongs to user
    const existingTenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!existingTenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    await prisma.tenant.delete({
      where: { id: tenantId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete tenant error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
