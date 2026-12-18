/**
 * Example script demonstrating tenant verification API usage
 * Run with: npx tsx examples/verify-tenant-example.ts
 */

// Example 1: Verify tenant by passport number
async function verifyByPassport(apiKey: string, passportNumber: string) {
  console.log('🔍 Verifying tenant by passport...')
  
  const response = await fetch(
    `http://localhost:3000/api/verify/tenant?search=${encodeURIComponent(passportNumber)}&type=passport`,
    {
      headers: {
        'x-api-key': apiKey,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    console.error('❌ Verification failed:', error.error)
    return null
  }

  const data = await response.json()
  return data.data
}

// Example 2: Verify tenant by email
async function verifyByEmail(apiKey: string, email: string) {
  console.log('🔍 Verifying tenant by email...')
  
  const response = await fetch(
    `http://localhost:3000/api/verify/tenant?search=${encodeURIComponent(email)}`,
    {
      headers: {
        'x-api-key': apiKey,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    console.error('❌ Verification failed:', error.error)
    return null
  }

  const data = await response.json()
  return data.data
}

// Example 3: Verify tenant by verification code
async function verifyByCode(apiKey: string, verificationCode: string) {
  console.log('🔍 Verifying tenant by verification code...')
  
  const response = await fetch(
    `http://localhost:3000/api/verify/tenant?search=${encodeURIComponent(verificationCode)}`,
    {
      headers: {
        'x-api-key': apiKey,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    console.error('❌ Verification failed:', error.error)
    return null
  }

  const data = await response.json()
  return data.data
}

// Display verification results
function displayResults(tenant: any) {
  if (!tenant) {
    console.log('No results found')
    return
  }

  console.log('\n✅ VERIFICATION SUCCESSFUL')
  console.log('═'.repeat(50))
  console.log(`👤 Tenant: ${tenant.tenant.fullName}`)
  console.log(`🔑 Verification Code: ${tenant.verificationCode}`)
  console.log(`📋 Status: ${tenant.tenant.currentStatus}`)
  console.log(`📅 Tenancy: ${tenant.tenant.leaseHistory.tenancyMonths} months`)
  console.log('\n📊 PAYMENT HISTORY')
  console.log('─'.repeat(50))
  console.log(`Total Payments: ${tenant.paymentHistory.totalRecords}`)
  console.log(`On-Time Rate: ${tenant.paymentHistory.onTimeRate}%`)
  console.log(`Late Payments: ${tenant.paymentHistory.latePayments}`)
  console.log(`Avg Days Late: ${tenant.paymentHistory.averageDaysLate}`)
  console.log(`Payment Frequency: ${tenant.paymentHistory.paymentFrequency}`)
  console.log('\n⭐ SCORE & RECOMMENDATION')
  console.log('─'.repeat(50))
  console.log(`Overall Score: ${tenant.score.overallScore}/100`)
  console.log(`Risk Level: ${tenant.score.riskLevel}`)
  console.log(`Recommendation: ${tenant.recommendation}`)
  console.log(`Recent Trend: ${tenant.recentPerformance.trend}`)
  console.log('═'.repeat(50))
}

// Main example
async function main() {
  // IMPORTANT: Replace this with your actual API key from the verification page
  const API_KEY = 'YOUR_API_KEY_HERE'
  
  if (API_KEY === 'YOUR_API_KEY_HERE') {
    console.log('⚠️  Please set your API key in this file first!')
    console.log('1. Log in to your landlord account')
    console.log('2. Go to the Verification page')
    console.log('3. Create an API key')
    console.log('4. Copy the key and replace YOUR_API_KEY_HERE in this file')
    return
  }

  console.log('🚀 Tenant Verification API Examples\n')

  // Example 1: Verify by passport
  console.log('\n📝 Example 1: Verify by Passport Number')
  const tenant1 = await verifyByPassport(API_KEY, 'A12345678')
  displayResults(tenant1)

  // Example 2: Verify by email
  console.log('\n\n📝 Example 2: Verify by Email')
  const tenant2 = await verifyByEmail(API_KEY, 'john@example.com')
  displayResults(tenant2)

  // Example 3: Verify by verification code
  console.log('\n\n📝 Example 3: Verify by Verification Code')
  const tenant3 = await verifyByCode(API_KEY, 'TEN-ABC123')
  displayResults(tenant3)

  console.log('\n✅ Examples completed!')
  console.log('📖 See VERIFICATION_API.md for more details')
}

// Run examples
main().catch((error) => {
  console.error('❌ Error running examples:', error)
})
