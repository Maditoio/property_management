import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = (session.user as any).id
    const { searchParams } = new URL(request.url)
    
    const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString())
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : null
    const propertyId = searchParams.get('propertyId')

    // Date range
    const startDate = month 
      ? new Date(year, month - 1, 1)
      : new Date(year, 0, 1)
    const endDate = month
      ? new Date(year, month, 0, 23, 59, 59)
      : new Date(year, 11, 31, 23, 59, 59)

    // Base where clause
    const baseWhere: any = {
      landlordId: userId,
    }
    if (propertyId) baseWhere.propertyId = propertyId

    // INCOME: Get all payments collected in period
    const payments = await prisma.payment.findMany({
      where: {
        paidDate: {
          gte: startDate,
          lte: endDate,
        },
        status: { in: ['PAID', 'PARTIALLY_PAID'] },
        unit: {
          property: {
            landlordId: userId,
            ...(propertyId ? { id: propertyId } : {})
          }
        }
      },
      include: {
        unit: {
          include: { property: true }
        },
        tenant: true
      }
    })

    // EXPENSES: Get all expenses in period
    const expenses = await prisma.expense.findMany({
      where: {
        ...baseWhere,
        date: {
          gte: startDate,
          lte: endDate,
        }
      },
      include: {
        property: true,
        unit: true
      },
      orderBy: { date: 'desc' }
    })

    // Calculate totals
    const totalIncome = payments.reduce((sum, p) => sum + p.amountPaid, 0)
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
    const netIncome = totalIncome - totalExpenses

    // Breakdown by type
    const incomeByType = payments.reduce((acc: any, p) => {
      acc[p.type] = (acc[p.type] || 0) + p.amountPaid
      return acc
    }, {})

    const expensesByCategory = expenses.reduce((acc: any, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount
      return acc
    }, {})

    // Monthly breakdown (if viewing full year)
    let monthlyData
    if (!month) {
      monthlyData = []
      for (let m = 0; m < 12; m++) {
        const monthStart = new Date(year, m, 1)
        const monthEnd = new Date(year, m + 1, 0, 23, 59, 59)

        const monthPayments = payments.filter(p => 
          p.paidDate && p.paidDate >= monthStart && p.paidDate <= monthEnd
        )
        const monthExpenses = expenses.filter(e => 
          e.date >= monthStart && e.date <= monthEnd
        )

        const monthIncome = monthPayments.reduce((sum, p) => sum + p.amountPaid, 0)
        const monthExpense = monthExpenses.reduce((sum, e) => sum + e.amount, 0)

        monthlyData.push({
          month: m + 1,
          monthName: new Date(year, m).toLocaleString('default', { month: 'short' }),
          income: monthIncome,
          expenses: monthExpense,
          profit: monthIncome - monthExpense
        })
      }
    }

    // Property breakdown
    const propertiesData = await prisma.property.findMany({
      where: { landlordId: userId },
      include: {
        units: {
          include: {
            payments: {
              where: {
                paidDate: { gte: startDate, lte: endDate },
                status: { in: ['PAID', 'PARTIALLY_PAID'] }
              }
            }
          }
        },
        expenses: {
          where: {
            date: { gte: startDate, lte: endDate }
          }
        }
      }
    })

    const propertyBreakdown = propertiesData.map(prop => {
      const propIncome = prop.units.reduce((sum, unit) => 
        sum + unit.payments.reduce((s, p) => s + p.amountPaid, 0), 0
      )
      const propExpenses = prop.expenses.reduce((sum, e) => sum + e.amount, 0)
      
      return {
        id: prop.id,
        name: prop.name,
        income: propIncome,
        expenses: propExpenses,
        profit: propIncome - propExpenses,
        occupancyRate: prop.units.length > 0 
          ? (prop.units.filter(u => u.status === 'occupied').length / prop.units.length) * 100
          : 0
      }
    })

    return NextResponse.json({
      period: {
        year,
        month,
        startDate,
        endDate
      },
      summary: {
        totalIncome,
        totalExpenses,
        netIncome,
        profitMargin: totalIncome > 0 ? ((netIncome / totalIncome) * 100).toFixed(2) : 0
      },
      income: {
        total: totalIncome,
        byType: incomeByType,
        payments: payments.map(p => ({
          id: p.id,
          date: p.paidDate,
          amount: p.amountPaid,
          type: p.type,
          tenant: p.tenant.fullName,
          property: p.unit.property.name,
          unit: p.unit.name
        }))
      },
      expenses: {
        total: totalExpenses,
        byCategory: expensesByCategory,
        items: expenses.map(e => ({
          id: e.id,
          date: e.date,
          amount: e.amount,
          category: e.category,
          description: e.description,
          vendor: e.vendor,
          property: e.property?.name,
          unit: e.unit?.name
        }))
      },
      monthlyData,
      propertyBreakdown
    })

  } catch (error) {
    console.error('Financial report error:', error)
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    )
  }
}
