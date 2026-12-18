import { NextRequest, NextResponse } from 'next/server'
import { processEmailQueue } from '@/lib/email-queue'

/**
 * Cron job to process payment email queue every night at 00:00
 * Call this with: curl -X POST http://localhost:3000/api/cron/process-email-queue
 */
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from Vercel Cron or has a secret token
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET

    // For development, allow requests without auth
    // In production, Vercel automatically adds the Authorization header
    if (process.env.NODE_ENV === 'production' && (!authHeader || authHeader !== `Bearer ${cronSecret}`)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await processEmailQueue()

    return NextResponse.json({
      success: true,
      message: 'Email queue processed successfully',
      ...result,
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process email queue' 
      },
      { status: 500 }
    )
  }
}
