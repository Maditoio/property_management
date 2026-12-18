import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: propertyId } = await context.params

    const property = await prisma.property.findFirst({
      where: {
        id: propertyId,
        landlordId: userId,
      },
      include: {
        units: {
          include: {
            tenants: {
              where: { status: 'ACTIVE' },
            },
            payments: {
              orderBy: { dueDate: 'desc' },
              take: 5,
            },
          },
        },
      },
    })

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    const propertyResponse = {
      ...property,
      imageData: property.imageData
        ? Buffer.from(property.imageData).toString('base64')
        : null,
    }

    return NextResponse.json(propertyResponse)
  } catch (error) {
    console.error('Get property error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { id: propertyId } = await context.params
    const body = await request.json()
    const { name, address, type, description } = body

    const property = await prisma.property.updateMany({
      where: {
        id: propertyId,
        landlordId: userId,
      },
      data: {
        name,
        address,
        type,
        description,
      },
    })

    if (property.count === 0) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    const updatedProperty = await prisma.property.findUnique({
      where: { id: propertyId },
      include: { units: true },
    })

    return NextResponse.json({ property: updatedProperty })
  } catch (error) {
    console.error('Update property error:', error)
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
    const { id: propertyId } = await params

    const property = await prisma.property.deleteMany({
      where: {
        id: propertyId,
        landlordId: userId,
      },
    })

    if (property.count === 0) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete property error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
