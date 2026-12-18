import { prisma } from './src/lib/prisma'
import { verifyPassword } from './src/lib/auth'

async function testPasswordVerification() {
  console.log('\n=== Testing Password Verification ===\n')
  
  const email = 'admin@demo.com'
  const passwordToTest = 'admin123'
  
  const user = await prisma.user.findUnique({
    where: { email }
  })
  
  if (!user) {
    console.log('❌ User not found')
    await prisma.$disconnect()
    return
  }
  
  console.log(`User: ${user.email}`)
  console.log(`Stored password hash: ${user.password}`)
  console.log(`\nTesting password: "${passwordToTest}"`)
  console.log(`Hash length: ${user.password.length}`)
  
  const isValid = await verifyPassword(passwordToTest, user.password)
  
  console.log(`\nVerification result: ${isValid ? '✅ VALID' : '❌ INVALID'}`)
  
  // Also try to simulate what the login does
  console.log('\n=== Simulating Login Flow ===\n')
  
  const credentials = {
    email,
    password: passwordToTest
  }
  
  const foundUser = await prisma.user.findUnique({
    where: { email: credentials.email }
  })
  
  if (!foundUser) {
    console.log('❌ User not found during login')
    await prisma.$disconnect()
    return
  }
  
  const isPasswordValid = await verifyPassword(credentials.password, foundUser.password)
  
  if (!isPasswordValid) {
    console.log('❌ Password verification failed')
    console.log(`Expected hash: ${foundUser.password}`)
    console.log(`Received password: ${credentials.password}`)
  } else {
    console.log('✅ Login would succeed')
    console.log(`User: ${foundUser.id}`)
    console.log(`Email: ${foundUser.email}`)
    console.log(`Role: ${foundUser.role}`)
  }
  
  await prisma.$disconnect()
}

testPasswordVerification().catch(console.error)
