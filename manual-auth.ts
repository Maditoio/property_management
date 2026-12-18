import { prisma } from './src/lib/prisma'
import { verifyPassword } from './src/lib/auth'

async function testManualAuth() {
  console.log('\n=== Manual Auth Test ===\n')
  
  const email = 'admin@demo.com'
  const password = 'admin123'
  
  try {
    console.log('[STEP 1] Finding user...')
    const user = await prisma.user.findUnique({
      where: { email }
    })
    
    if (!user) {
      console.log('[FAIL] User not found')
      return
    }
    
    console.log('[OK] User found:', user.email)
    
    console.log('[STEP 2] Verifying password...')
    const isValid = await verifyPassword(password, user.password)
    
    console.log('[OK] Password verification:', isValid)
    
    if (isValid) {
      console.log('[SUCCESS] Authentication passed!')
      console.log('User data:', {
        id: user.id,
        email: user.email,
        role: user.role
      })
    } else {
      console.log('[FAIL] Password is incorrect')
      console.log('Stored hash:', user.password)
      console.log('Attempted password:', password)
    }
    
  } catch (err) {
    console.log('[ERROR]', err)
  } finally {
    await prisma.$disconnect()
  }
}

testManualAuth()
