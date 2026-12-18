/**
 * Script to generate verification codes for existing tenants
 * Run with: npx ts-node scripts/generate-verification-codes.ts
 */

import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()

function generateVerificationCode(): string {
  const randomBytes = crypto.randomBytes(4)
  const code = randomBytes.toString('hex').toUpperCase().slice(0, 6)
  return `TEN-${code}`
}

async function main() {
  console.log('🔍 Finding tenants without verification codes...')
  
  const tenantsWithoutCodes = await prisma.tenant.findMany({
    where: {
      verificationCode: null,
    },
    select: {
      id: true,
      fullName: true,
    },
  })

  console.log(`📋 Found ${tenantsWithoutCodes.length} tenants without verification codes`)

  if (tenantsWithoutCodes.length === 0) {
    console.log('✅ All tenants already have verification codes!')
    return
  }

  let successCount = 0
  let failCount = 0

  for (const tenant of tenantsWithoutCodes) {
    try {
      // Generate unique code
      let verificationCode = generateVerificationCode()
      let codeExists = await prisma.tenant.findUnique({
        where: { verificationCode },
      })

      // Keep trying until we get a unique code
      while (codeExists) {
        verificationCode = generateVerificationCode()
        codeExists = await prisma.tenant.findUnique({
          where: { verificationCode },
        })
      }

      // Update tenant with verification code
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          verificationCode,
          verificationEnabled: true,
        },
      })

      console.log(`✅ ${tenant.fullName}: ${verificationCode}`)
      successCount++
    } catch (error) {
      console.error(`❌ Failed to generate code for ${tenant.fullName}:`, error)
      failCount++
    }
  }

  console.log(`\n📊 Summary:`)
  console.log(`   ✅ Success: ${successCount}`)
  console.log(`   ❌ Failed: ${failCount}`)
  console.log(`   📝 Total: ${tenantsWithoutCodes.length}`)
}

main()
  .catch((error) => {
    console.error('❌ Script failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
