import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

// Configure route to accept larger payloads for image uploads
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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
    const formData = await request.formData()
    const content = formData.get('content') as string
    const type = formData.get('type') as string || 'note'
    const imageFile = formData.get('image') as File | null

    console.log('Add note request:', { tenantId: params.id, hasContent: !!content, hasImage: !!imageFile })

    if (!content?.trim() && !imageFile) {
      return NextResponse.json(
        { error: 'Content or image is required' },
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

    let imageUrl: string | null = null

    // Handle image upload if present
    if (imageFile) {
      const bytes = await imageFile.arrayBuffer()
      const buffer = Buffer.from(bytes)

      // Create unique filename
      const timestamp = Date.now()
      const fileExtension = imageFile.name.split('.').pop() || 'jpg'
      const fileName = `${params.id}-${timestamp}.${fileExtension}`
      
      // Create directory structure
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'notes')
      await mkdir(uploadDir, { recursive: true })
      
      // Save file
      const filePath = path.join(uploadDir, fileName)
      await writeFile(filePath, buffer)
      
      // Store relative URL
      imageUrl = `/uploads/notes/${fileName}`
    }

    // Create note
    const note = await prisma.note.create({
      data: {
        tenantId: params.id,
        content: content?.trim() || '',
        type,
        imageUrl,
      },
    })

    console.log('Note created successfully:', note.id)
    return NextResponse.json({ note }, { status: 201 })
  } catch (error) {
    console.error('Add note error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Something went wrong' },
      { status: 500 }
    )
  }
}
