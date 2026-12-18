/**
 * Initialize Dashboard Metrics for All Users
 * 
 * This script calculates and populates the dashboard_metrics table
 * for all users based on their existing data in the database.
 * 
 * Run with: npx tsx scripts/initialize-dashboard-metrics.ts
 */

import { prisma } from '../src/lib/prisma'
import { syncDashboardMetrics } from '../src/lib/dashboard-sync'

async function initializeDashboardMetrics() {
  try {
    console.log('🚀 Starting dashboard metrics initialization...\n')

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    })

    if (users.length === 0) {
      console.log('⚠️  No users found in database')
      return
    }

    console.log(`📊 Found ${users.length} user(s) to process\n`)

    // Get current date and date ranges
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentMonth = now.getMonth()

    // Initialize metrics for current month and last 3 months
    const monthsToInitialize = [
      new Date(currentYear, currentMonth, 1),          // Current month
      new Date(currentYear, currentMonth - 1, 1),      // Last month
      new Date(currentYear, currentMonth - 2, 1),      // 2 months ago
      new Date(currentYear, currentMonth - 3, 1),      // 3 months ago
    ]

    let totalProcessed = 0
    let totalErrors = 0

    for (const user of users) {
      console.log(`👤 Processing user: ${user.name} (${user.email})`)

      // Check if user has any properties
      const propertyCount = await prisma.property.count({
        where: { landlordId: user.id },
      })

      if (propertyCount === 0) {
        console.log(`   ⚠️  No properties found - skipping`)
        continue
      }

      console.log(`   📦 Found ${propertyCount} property(ies)`)

      // Process each month
      for (const month of monthsToInitialize) {
        const monthStr = month.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
        
        try {
          // Check if metrics already exist
          const existing = await prisma.dashboardMetrics.findUnique({
            where: {
              userId_month: {
                userId: user.id,
                month: month,
              },
            },
          })

          if (existing) {
            console.log(`   ✓ Metrics for ${monthStr} already exist - updating...`)
          } else {
            console.log(`   ⏳ Calculating metrics for ${monthStr}...`)
          }

          // Sync metrics for this month
          await syncDashboardMetrics(user.id, month)
          totalProcessed++

          console.log(`   ✅ Metrics for ${monthStr} saved successfully`)
        } catch (error) {
          totalErrors++
          console.error(`   ❌ Error processing ${monthStr}:`, error instanceof Error ? error.message : error)
        }
      }

      console.log('') // Empty line for readability
    }

    console.log('═══════════════════════════════════════════════════')
    console.log('✅ Dashboard metrics initialization complete!')
    console.log(`📊 Processed: ${totalProcessed} metric records`)
    console.log(`❌ Errors: ${totalErrors}`)
    console.log('═══════════════════════════════════════════════════\n')

    // Show summary for each user
    console.log('📈 Summary by User:\n')
    for (const user of users) {
      const metricsCount = await prisma.dashboardMetrics.count({
        where: { userId: user.id },
      })

      if (metricsCount > 0) {
        const latestMetrics = await prisma.dashboardMetrics.findFirst({
          where: { userId: user.id },
          orderBy: { month: 'desc' },
        })

        if (latestMetrics) {
          console.log(`👤 ${user.name}:`)
          console.log(`   Properties: ${latestMetrics.totalProperties}`)
          console.log(`   Units: ${latestMetrics.totalUnits}`)
          console.log(`   Active Tenants: ${latestMetrics.activeTenants}`)
          console.log(`   Total Due (current month): $${latestMetrics.totalDue.toFixed(2)}`)
          console.log(`   Total Collected: $${latestMetrics.totalCollected.toFixed(2)}`)
          console.log(`   Outstanding: $${latestMetrics.totalOutstanding.toFixed(2)}`)
          console.log(`   Late Payments: ${latestMetrics.latePaymentsCount}`)
          console.log(`   Payment Rate: ${latestMetrics.paymentRate.toFixed(1)}%`)
          console.log('')
        }
      }
    }

  } catch (error) {
    console.error('❌ Fatal error during initialization:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
initializeDashboardMetrics()
  .catch((error) => {
    console.error('Script failed:', error)
    process.exit(1)
  })
