import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { unlink } from 'fs/promises'
import path from 'path'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; noteId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const params = await context.params
    const { id: tenantId, noteId } = params

    // Get tenant and verify authorization
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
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

    // Find and delete the note
    const note = await prisma.note.findUnique({
      where: { id: noteId },
    })

    if (!note || note.tenantId !== tenantId) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    // Delete image file if it exists
    if (note.imageUrl) {
      try {
        const fileName = note.imageUrl.split('/').pop()
        if (fileName) {
          const filePath = path.join(process.cwd(), 'public', 'uploads', 'notes', fileName)
          await unlink(filePath)
        }
      } catch (error) {
        console.error('Failed to delete image file:', error)
        // Continue anyway, the database record will be deleted
      }
    }

    // Delete note from database
    await prisma.note.delete({
      where: { id: noteId },
    })

    console.log('Note deleted successfully:', noteId)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('Delete note error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Something went wrong' },
      { status: 500 }
    )
  }
}
