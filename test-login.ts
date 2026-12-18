import { prisma } from './src/lib/prisma'
import { verifyPassword } from './src/lib/auth'

async function testLogin() {
  console.log('\n=== Testing Login ===\n')
  
  const email = 'admin@demo.com'
  const password = 'admin123'
  
  console.log(`Testing: ${email} / ${password}`)
  
  const user = await prisma.user.findUnique({
    where: { email }
  })
  
  if (!user) {
    console.log('❌ User not found in database')
    await prisma.$disconnect()
    return
  }
  
  console.log(`✅ User found: ${user.email} (${user.role})`)
  console.log(`   Name: ${user.name}`)
  console.log(`   Phone: ${user.phone}`)
  
  const isValid = await verifyPassword(password, user.password)
  
  if (isValid) {
    console.log(`✅ Password is correct`)
  } else {
    console.log(`❌ Password is incorrect`)
    console.log(`   Stored password hash: ${user.password.substring(0, 50)}...`)
  }
  
  await prisma.$disconnect()
}

testLogin().catch(console.error)
