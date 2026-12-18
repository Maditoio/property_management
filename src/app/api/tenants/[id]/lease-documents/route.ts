import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { writeFile, unlink, readFile } from 'fs/promises'
import { join } from 'path'
import { mkdir } from 'fs/promises'
import crypto from 'crypto'

const LEASE_UPLOAD_DIR = join(process.cwd(), 'public/uploads/leases')

// PDF Magic bytes for validation
const PDF_SIGNATURE = Buffer.from([0x25, 0x50, 0x44, 0x46]) // %PDF

/**
 * Advanced PDF security validation
 * Checks for:
 * - Valid PDF signature
 * - No embedded executables
 * - No suspicious JavaScript
 * - Valid PDF structure
 */
async function validatePDFSecurity(buffer: Buffer): Promise<{ valid: boolean; reason?: string }> {
  try {
    // 1. Check PDF signature (first 4 bytes should be %PDF)
    if (!buffer.slice(0, 4).equals(PDF_SIGNATURE)) {
      return { valid: false, reason: 'Invalid PDF signature' }
    }

    // 2. Check file has proper PDF ending
    const endBytes = buffer.slice(-1024).toString('latin1')
    if (!endBytes.includes('%%EOF')) {
      return { valid: false, reason: 'Invalid PDF structure - no EOF marker' }
    }

    // 3. Check for suspicious content
    const content = buffer.toString('latin1')
    
    // Check for executable patterns
    const suspiciousPatterns = [
      /\/Launch/gi,           // Launch action (can execute programs)
      /\/JavaScript/gi,       // JavaScript execution
      /\/JS/gi,               // JavaScript (short form)
      /\/OpenAction/gi,       // Auto-open action
      /\/AA/gi,               // Additional Actions
      /\/AcroForm/gi,         // Forms with scripts
      /<script[^>]*>/gi,      // HTML script tags
      /eval\(/gi,             // JavaScript eval
      /\.exe["'\s]/gi,       // Executable references
      /\.bat["'\s]/gi,       // Batch file references
      /\.cmd["'\s]/gi,       // Command file references
      /\.vbs["'\s]/gi,       // VBScript references
      /\.ps1["'\s]/gi,       // PowerShell references
    ]

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(content)) {
        return { valid: false, reason: `Suspicious pattern detected: ${pattern.source}` }
      }
    }

    // 4. Check for embedded files (potential malware vector)
    if (content.includes('/EmbeddedFile') || content.includes('/FileAttachment')) {
      return { valid: false, reason: 'PDF contains embedded files (security risk)' }
    }

    // 5. Check PDF version (reject very old versions with known vulnerabilities)
    const versionMatch = content.match(/%PDF-(\d+)\.(\d+)/)
    if (versionMatch) {
      const majorVersion = parseInt(versionMatch[1])
      const minorVersion = parseInt(versionMatch[2])
      if (majorVersion < 1 || (majorVersion === 1 && minorVersion < 4)) {
        return { valid: false, reason: 'PDF version too old (potential security vulnerabilities)' }
      }
    }

    return { valid: true }
  } catch (error) {
    return { valid: false, reason: 'PDF validation error' }
  }
}

/**
 * Generate SHA-256 hash of file content for integrity verification
 */
function generateFileHash(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

export async function POST(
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
    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as string || 'lease'
    const notes = formData.get('notes') as string || ''

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type - only allow PDFs
    if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
    }

    // Validate file size - max 10MB
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB' },
        { status: 400 }
      )
    }

    // Read file buffer for security validation
    const buffer = Buffer.from(await file.arrayBuffer())

    // SECURITY: Advanced PDF validation
    const securityCheck = await validatePDFSecurity(buffer)
    if (!securityCheck.valid) {
      return NextResponse.json(
        { error: `Security check failed: ${securityCheck.reason}` },
        { status: 400 }
      )
    }

    // Generate file hash for integrity verification
    const fileHash = generateFileHash(buffer)

    // Create uploads directory if it doesn't exist
    try {
      await mkdir(LEASE_UPLOAD_DIR, { recursive: true })
    } catch (err) {
      // Directory might already exist
    }

    // Generate secure filename (sanitized + unique)
    const timestamp = Date.now()
    const sanitizedName = file.name
      .replace(/\s+/g, '_')           // Replace spaces
      .replace(/[^a-zA-Z0-9._-]/g, '') // Remove special chars
      .slice(0, 100)                   // Limit length
    const fileName = `${tenantId}-${timestamp}-${sanitizedName}`
    const filePath = join(LEASE_UPLOAD_DIR, fileName)

    // Save file to disk
    await writeFile(filePath, buffer)

    // Store metadata in database with security info
    const leaseDocument = await prisma.leaseDocument.create({
      data: {
        fileName: file.name,
        filePath: `/uploads/leases/${fileName}`,
        fileSize: file.size,
        documentType,
        notes: notes || null,
        tenantId,
        fileHash: fileHash,
        securityScanned: true,
        scannedAt: new Date(),
      },
    })

    return NextResponse.json({ leaseDocument }, { status: 201 })
  } catch (error) {
    console.error('Lease document upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload lease document' },
      { status: 500 }
    )
  }
}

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

    // Verify tenant belongs to user
    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Get all lease documents for this tenant
    const leaseDocuments = await prisma.leaseDocument.findMany({
      where: { tenantId },
      orderBy: { uploadedAt: 'desc' },
    })

    return NextResponse.json({ leaseDocuments }, { status: 200 })
  } catch (error) {
    console.error('Get lease documents error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve lease documents' },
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
    const tenant = await prisma.tenant.findFirst({
      where: {
        id: tenantId,
        unit: {
          property: {
            landlordId: userId,
          },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    // Parse request body for document ID
    const body = await request.json()
    const documentId = body.documentId

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID required' }, { status: 400 })
    }

    // Get document
    const leaseDocument = await prisma.leaseDocument.findFirst({
      where: {
        id: documentId,
        tenantId,
      },
    })

    if (!leaseDocument) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // Delete file from disk
    try {
      const filePath = join(process.cwd(), 'public', leaseDocument.filePath)
      await unlink(filePath)
    } catch (err) {
      // File might not exist, continue with DB deletion
      console.warn('File deletion warning:', err)
    }

    // Delete from database
    await prisma.leaseDocument.delete({
      where: { id: documentId },
    })

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('Delete lease document error:', error)
    return NextResponse.json(
      { error: 'Failed to delete lease document' },
      { status: 500 }
    )
  }
}
