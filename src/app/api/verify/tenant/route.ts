import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { hashForSearch } from '@/lib/encryption'

export const runtime = 'nodejs'

/**
 * Public API endpoint for tenant verification
 * Requires API key authentication OR SUPER_ADMIN/LANDLORD session
 * GET /api/verify/tenant?search=<idNumber|passport|email|phone|verificationCode>&type=<documentType>
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    console.log('[VERIFY API] Session:', session ? 'exists' : 'null')
    console.log('[VERIFY API] User:', session?.user)

    const sessionUser = session?.user as { name?: string | null; role?: 'SUPER_ADMIN' | 'LANDLORD' } | undefined

    // Check if user is SUPER_ADMIN or LANDLORD (can access without API key) or has valid API key
    const role = sessionUser?.role || null
    console.log('[VERIFY API] Role:', role)
    
    const isPrivilegedUser = role === 'SUPER_ADMIN' || role === 'LANDLORD'
    console.log('[VERIFY API] Is privileged user:', isPrivilegedUser)
    
    let validKey = null
    if (!isPrivilegedUser) {
      // Get API key from header
      const apiKey = request.headers.get('x-api-key')
      
      if (!apiKey) {
        console.log('[VERIFY API] No API key and not privileged user')
        return NextResponse.json(
          { error: 'API key required' },
          { status: 401 }
        )
      }

      // Validate API key
      validKey = await prisma.apiKey.findFirst({
        where: {
          key: apiKey,
          isActive: true,
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      })

      if (!validKey) {
        return NextResponse.json(
          { error: 'Invalid or expired API key' },
          { status: 401 }
        )
      }

      // Update last used timestamp
      await prisma.apiKey.update({
        where: { id: validKey.id },
        data: { lastUsedAt: new Date() },
      })
    }

    // Get search parameters
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get('search')
    const type = searchParams.get('type') // documentType: passport, national_id, etc

    if (!search) {
      return NextResponse.json(
        { error: 'Search parameter required' },
        { status: 400 }
      )
    }

    // Normalize and hash search input for encrypted field lookups
    const normalizedSearch = search.trim().toLowerCase()
    const searchHash = hashForSearch(normalizedSearch)

    // Search for ALL tenants matching criteria (to get complete history across properties)
    const searchConditions: Prisma.TenantWhereInput[] = [
      { verificationCode: search },
      { email: normalizedSearch },
      { emailHash: searchHash },
      { phone: search },
      { phoneHash: searchHash },
    ]

    // Add document-specific searches
    if (type) {
      if (type === 'passport') {
        searchConditions.push({ passportNo: search, documentType: 'passport' })
        searchConditions.push({ passportNoHash: searchHash, documentType: 'passport' })
      } else {
        searchConditions.push({ idNumber: search, documentType: type })
        searchConditions.push({ idNumberHash: searchHash, documentType: type })
      }
    } else {
      // Search both if no type specified
      searchConditions.push({ idNumber: search })
      searchConditions.push({ idNumberHash: searchHash })
      searchConditions.push({ passportNo: search })
      searchConditions.push({ passportNoHash: searchHash })
    }

    // Find ALL tenant records for this person (they may have lived in multiple properties)
    const tenants = await prisma.tenant.findMany({
      where: {
        AND: [
          { verificationEnabled: true },
          { OR: searchConditions },
        ],
      },
      include: {
        unit: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                address: true,
                landlordId: true,
              },
            },
          },
        },
        payments: {
          orderBy: { dueDate: 'desc' },
        },
        score: true,
        notes: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { leaseStart: 'desc' }, // Most recent first
    })

    if (!tenants || tenants.length === 0) {
      return NextResponse.json(
        { error: 'Tenant not found or verification not enabled' },
        { status: 404 }
      )
    }

    // Use the first tenant record for basic info (most recent)
    const tenant = tenants[0]

    if (!tenant) {
      return NextResponse.json(
        { error: 'Tenant not found or verification not enabled' },
        { status: 404 }
      )
    }

    // Aggregate ALL payments across all tenant records
    const allPayments = tenants.flatMap(t => t.payments)
    const rentPayments = allPayments.filter(p => p.type === 'RENT')
    
    // Calculate detailed payment statistics across ALL properties
    const totalPayments = rentPayments.length
    const paidPaymentsArray = rentPayments.filter((p) => p.status === 'PAID')
    const latePaymentsArray = rentPayments.filter((p) => p.status === 'LATE' || p.daysLate > 0)
    const unpaidPaymentsArray = rentPayments.filter((p) => p.status === 'UNPAID')
    
    const paidPayments = paidPaymentsArray.length
    const latePayments = latePaymentsArray.length
    const unpaidPayments = unpaidPaymentsArray.length

    const onTimeRate = totalPayments > 0 ? (paidPayments / totalPayments) * 100 : 0
    const lateRate = totalPayments > 0 ? (latePayments / totalPayments) * 100 : 0

    // Calculate average days late
    const latePaymentDays = rentPayments
      .filter((p) => p.daysLate > 0)
      .map((p) => p.daysLate)
    const avgDaysLate = latePaymentDays.length > 0
      ? latePaymentDays.reduce((a, b) => a + b, 0) / latePaymentDays.length
      : 0

    // Calculate recent payment trend (last 6 payments)
    const recentPayments = rentPayments.slice(0, 6)
    const recentLateCount = recentPayments.filter((p) => p.status === 'LATE' || p.daysLate > 0).length
    const recentOnTimeRate = recentPayments.length > 0
      ? ((recentPayments.filter((p) => p.status === 'PAID' && p.daysLate === 0).length) / recentPayments.length) * 100
      : 0

    // Build rental history with property details
    const rentalHistory = tenants.map(t => {
      const tenantPayments = t.payments.filter(p => p.type === 'RENT')
      const tenantPaid = tenantPayments.filter(p => p.status === 'PAID').length
      const tenantLate = tenantPayments.filter(p => p.status === 'LATE' || p.daysLate > 0).length
      const tenantOnTimeRate = tenantPayments.length > 0 
        ? (tenantPaid / tenantPayments.length) * 100 
        : 0

      return {
        property: {
          name: t.unit.property.name,
          address: t.unit.property.address,
        },
        unit: {
          name: t.unit.name,
        },
        lease: {
          start: t.leaseStart,
          end: t.leaseEnd,
          status: t.status,
          monthsStayed: Math.floor(
            (new Date(t.leaseEnd).getTime() - new Date(t.leaseStart).getTime()) / (1000 * 60 * 60 * 24 * 30)
          ),
        },
        payments: {
          total: tenantPayments.length,
          paid: tenantPaid,
          late: tenantLate,
          onTimeRate: Math.round(tenantOnTimeRate * 10) / 10,
        },
        notes: t.notes.map(note => ({
          content: note.content,
          createdAt: note.createdAt,
        })),
      }
    })

    // Calculate total late payment amount
    const totalLateFees = latePaymentsArray
      .reduce((sum, p) => sum + (p.amountDue - p.amountPaid), 0)

    // Calculate payment consistency (standard deviation of days late)
    const avgLate = avgDaysLate
    const variance = latePaymentDays.length > 0
      ? latePaymentDays.reduce((sum, days) => sum + Math.pow(days - avgLate, 2), 0) / latePaymentDays.length
      : 0
    const consistency = Math.max(0, 100 - Math.sqrt(variance) * 5) // Higher = more consistent

    // Determine recommendation
    const getRecommendation = () => {
      // Require minimum payment history (at least 3 payments) to make meaningful recommendations
      if (totalPayments < 3) {
        return 'INSUFFICIENT_HISTORY'
      }
      if (onTimeRate >= 95 && lateRate <= 5) return 'HIGHLY_RECOMMENDED'
      if (onTimeRate >= 85 && lateRate <= 15) return 'RECOMMENDED'
      if (onTimeRate >= 70 && lateRate <= 30) return 'ACCEPTABLE_WITH_CAUTION'
      if (onTimeRate >= 50) return 'HIGH_RISK'
      return 'NOT_RECOMMENDED'
    }

    const getRiskLevel = () => {
      // If insufficient payment history, mark as UNKNOWN instead of HIGH
      if (totalPayments < 3) {
        return 'UNKNOWN'
      }
      const score = tenant.score?.riskScore || 50
      if (score <= 20) return 'LOW'
      if (score <= 40) return 'MODERATE'
      if (score <= 60) return 'HIGH'
      return 'VERY_HIGH'
    }

    // Prepare verification report
    const verificationReport = {
      verificationCode: tenant.verificationCode,
      tenant: {
        fullName: tenant.fullName,
        email: tenant.email,
        phone: tenant.phone,
        documentType: tenant.documentType,
        idNumber: tenant.idNumber,
        passportNo: tenant.passportNo,
        verifiedSince: tenant.createdAt,
        totalProperties: tenants.length,
        currentStatus: tenant.status,
        leaseHistory: {
          currentLeaseStart: tenant.leaseStart,
          currentLeaseEnd: tenant.leaseEnd,
          totalTenancyMonths: tenants.reduce((sum, t) => {
            return sum + Math.floor(
              (new Date(t.leaseEnd).getTime() - new Date(t.leaseStart).getTime()) / (1000 * 60 * 60 * 24 * 30)
            )
          }, 0),
        },
      },
      rentalHistory,
      paymentHistory: {
        totalRecords: totalPayments,
        onTimePayments: paidPayments,
        latePayments: latePayments,
        unpaidPayments: unpaidPayments,
        onTimeRate: Math.round(onTimeRate * 10) / 10,
        lateRate: Math.round(lateRate * 10) / 10,
        averageDaysLate: Math.round(avgDaysLate * 10) / 10,
        totalLateFees: Math.round(totalLateFees * 100) / 100,
        consistency: Math.round(consistency * 10) / 10,
        paymentFrequency: tenant.paymentFrequency,
      },
      recentPerformance: {
        last6PaymentsOnTimeRate: Math.round(recentOnTimeRate * 10) / 10,
        last6PaymentsLateCount: recentLateCount,
        trend: recentOnTimeRate > onTimeRate ? 'IMPROVING' : recentOnTimeRate < onTimeRate ? 'DECLINING' : 'STABLE',
      },
      score: {
        overallScore: tenant.score?.consistencyScore || 0,
        riskScore: tenant.score?.riskScore || 50,
        riskLevel: getRiskLevel(),
        lastCalculated: tenant.score?.lastCalculated,
      },
      recommendation: getRecommendation(),
      verifiedBy: {
        landlord: isPrivilegedUser ? sessionUser?.name || 'Admin' : validKey?.user.name || 'Unknown',
        verificationDate: new Date().toISOString(),
      },
    }

    return NextResponse.json({
      success: true,
      verified: true,
      data: verificationReport,
    })
  } catch (error) {
    console.error('[Verify API] Error:', error)
    return NextResponse.json(
      { error: 'Verification failed' },
      { status: 500 }
    )
  }
}
