import { prisma } from './src/lib/prisma'
import { decrypt } from './src/lib/encryption'

async function checkUserData() {
  console.log('\n=== Checking User Data in Database ===\n')
  
  const users = await prisma.user.findMany()
  
  users.forEach((user, i) => {
    console.log(`User ${i + 1}:`)
    console.log(`  ID: ${user.id}`)
    console.log(`  email (plain field): ${user.email}`)
    console.log(`  emailHash: ${user.emailHash}`)
    console.log(`  emailEncrypted: ${user.emailEncrypted?.substring(0, 40)}...`)
    if (user.emailEncrypted) {
      console.log(`  emailEncrypted (decrypted): ${decrypt(user.emailEncrypted)}`)
    }
    console.log(`  password hash: ${user.password.substring(0, 50)}...`)
    console.log(`  role: ${user.role}`)
    console.log()
  })
  
  // Now test the lookup
  console.log('=== Testing Email Lookup ===\n')
  
  const foundByPlainEmail = await prisma.user.findUnique({
    where: { email: 'admin@demo.com' }
  })
  
  console.log(`findUnique where email='admin@demo.com':`)
  console.log(`  Found: ${foundByPlainEmail ? 'YES' : 'NO'}`)
  if (foundByPlainEmail) {
    console.log(`  Result: ${foundByPlainEmail.email}`)
  }
  
  await prisma.$disconnect()
}

checkUserData().catch(console.error)
