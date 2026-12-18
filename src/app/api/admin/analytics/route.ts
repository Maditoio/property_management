import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET() {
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

    const landlordId = role === 'LANDLORD' ? sessionUser.id : null

    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    const paymentWhere: Prisma.PaymentWhereInput = {
      type: 'RENT',
      dueDate: { gte: start },
    }

    if (landlordId) {
      paymentWhere.unit = {
        property: {
          landlordId,
        },
      }
    }

    const [payments, totalTenants, activeTenants, totalProperties, totalUnits] = await Promise.all([
      prisma.payment.findMany({
        where: paymentWhere,
        select: {
          status: true,
          amountPaid: true,
          amountDue: true,
          dueDate: true,
        },
      }),
      prisma.tenant.count({
        where: landlordId
          ? {
              unit: {
                property: {
                  landlordId,
                },
              },
            }
          : {},
      }),
      prisma.tenant.count({
        where: landlordId
          ? {
              status: 'ACTIVE',
              unit: {
                property: {
                  landlordId,
                },
              },
            }
          : { status: 'ACTIVE' },
      }),
      prisma.property.count({
        where: landlordId ? { landlordId } : {},
      }),
      prisma.unit.count({
        where: landlordId
          ? {
              property: {
                landlordId,
              },
            }
          : {},
      }),
    ])

    const monthLabels: { key: string; label: string }[] = []
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleString('en-US', { month: 'short' })
      monthLabels.push({ key, label })
    }

    const monthly = monthLabels.reduce((acc, m) => {
      acc[m.key] = { label: m.label, revenue: 0, paid: 0, late: 0, unpaid: 0, total: 0 }
      return acc
    }, {} as Record<string, { label: string; revenue: number; paid: number; late: number; unpaid: number; total: number }>)

    let totalPayments = 0
    let paidPayments = 0
    let latePayments = 0
    let unpaidPayments = 0
    let collectedAmount = 0

    payments.forEach((p) => {
      const key = `${p.dueDate.getFullYear()}-${String(p.dueDate.getMonth() + 1).padStart(2, '0')}`
      if (!monthly[key]) return

      monthly[key].total += 1
      totalPayments += 1

      if (p.status === 'PAID') {
        monthly[key].paid += 1
        paidPayments += 1
      } else if (p.status === 'LATE') {
        monthly[key].late += 1
        latePayments += 1
      } else if (p.status === 'UNPAID') {
        monthly[key].unpaid += 1
        unpaidPayments += 1
      }

      collectedAmount += p.amountPaid || 0
      monthly[key].revenue += p.amountPaid || 0
    })

    const onTimeRate = totalPayments > 0 ? (paidPayments / totalPayments) * 100 : 0

    const monthlyRevenue = monthLabels.map((m) => monthly[m.key])

    return NextResponse.json({
      summary: {
        totalTenants,
        activeTenants,
        totalProperties,
        totalUnits,
        totalPayments,
        paidPayments,
        latePayments,
        unpaidPayments,
        onTimeRate,
        collectedAmount,
      },
      charts: {
        monthlyRevenue,
      },
    })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
