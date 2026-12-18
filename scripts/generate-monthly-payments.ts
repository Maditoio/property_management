import { prisma } from '@/lib/prisma'

/**
 * This script generates monthly payment records for all active tenants
 * who do not already have a payment for the current month.
 *
 * Run this at the start of each month (e.g. via cron or manually).
 */

async function main() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  // Get all active tenants
  const tenants = await prisma.tenant.findMany({
    where: { status: 'ACTIVE' },
    include: {
      unit: true,
      payments: {
        where: {
          dueDate: {
            gte: firstDay,
            lte: lastDay,
          },
        },
      },
    },
  })

  let created = 0
  for (const tenant of tenants) {
    // If tenant already has a payment for this month, skip
    if (tenant.payments.length > 0) continue
    // Calculate due date (use rentDueDay or 1st of month)
    const dueDay = tenant.rentDueDay || 1
    const dueDate = new Date(year, month, dueDay)
    // Create payment
    await prisma.payment.create({
      data: {
        tenantId: tenant.id,
        unitId: tenant.unitId,
        dueDate,
        amountDue: tenant.unit.monthlyRent,
        amountPaid: 0,
        status: 'UNPAID',
      },
    })
    created++
  }
  console.log(`Created ${created} payment(s) for ${month + 1}/${year}`)
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
