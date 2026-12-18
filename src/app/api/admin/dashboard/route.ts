import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user || (session.user as any).role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Platform-wide statistics
    const totalUsers = await prisma.user.count()
    const totalProperties = await prisma.property.count()
    const totalUnits = await prisma.unit.count()
    const totalTenants = await prisma.tenant.count()
    const totalPayments = await prisma.payment.count()

    // Payment statistics
    const paidPayments = await prisma.payment.count({
      where: { status: 'PAID' },
    })
    const latePayments = await prisma.payment.count({
      where: { status: 'LATE' },
    })
    const unpaidPayments = await prisma.payment.count({
      where: { status: 'UNPAID' },
    })

    // Revenue data (total rent collected)
    const totalRevenue = await prisma.payment.aggregate({
      _sum: { amountPaid: true },
    })

    // Risk analytics - tenants by risk category
    const lowRiskTenants = await prisma.tenantScore.count({
      where: { riskScore: { lte: 30 } },
    })
    const mediumRiskTenants = await prisma.tenantScore.count({
      where: { riskScore: { gt: 30, lte: 60 } },
    })
    const highRiskTenants = await prisma.tenantScore.count({
      where: { riskScore: { gt: 60 } },
    })

    // Average metrics
    const avgOnTimeRate = await prisma.tenantScore.aggregate({
      _avg: { onTimePaymentRate: true },
    })
    const avgRiskScore = await prisma.tenantScore.aggregate({
      _avg: { riskScore: true },
    })

    // Top performing tenants
    const topTenants = await prisma.tenantScore.findMany({
      where: {
        totalPayments: { gte: 3 },
      },
      orderBy: { onTimePaymentRate: 'desc' },
      take: 10,
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: true,
              },
            },
          },
        },
      },
    })

    // High risk tenants
    const highRiskTenantsData = await prisma.tenantScore.findMany({
      where: {
        riskScore: { gte: 70 },
      },
      orderBy: { riskScore: 'desc' },
      take: 10,
      include: {
        tenant: {
          include: {
            unit: {
              include: {
                property: true,
              },
            },
          },
        },
      },
    })

    // Recent activity
    const recentUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      stats: {
        totalUsers,
        totalProperties,
        totalUnits,
        totalTenants,
        totalPayments,
        paidPayments,
        latePayments,
        unpaidPayments,
        totalRevenue: totalRevenue._sum.amountPaid || 0,
        lowRiskTenants,
        mediumRiskTenants,
        highRiskTenants,
        avgOnTimeRate: avgOnTimeRate._avg.onTimePaymentRate || 0,
        avgRiskScore: avgRiskScore._avg.riskScore || 0,
      },
      topTenants,
      highRiskTenants: highRiskTenantsData,
      recentUsers,
    })
  } catch (error) {
    console.error('Admin dashboard error:', error)
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    )
  }
}
