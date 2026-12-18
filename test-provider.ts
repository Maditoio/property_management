import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from './src/lib/prisma'
import { verifyPassword } from './src/lib/auth'

async function testCredentialsProvider() {
  console.log('\n=== Testing Credentials Provider ===\n')
  
  const credentialsProvider = CredentialsProvider({
    name: 'credentials',
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials) {
      console.log('[AUTHORIZE] Called with:', { email: credentials?.email })
      
      if (!credentials?.email || !credentials?.password) {
        console.log('[AUTHORIZE] Missing credentials')
        return null
      }

      console.log('[AUTHORIZE] Attempting login with email:', credentials.email)
      console.log('[AUTHORIZE] Password received:', credentials.password)

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      })

      if (!user) {
        console.log('[AUTHORIZE] User not found:', credentials.email)
        return null
      }

      console.log('[AUTHORIZE] User found:', user.email, 'Role:', user.role)
      console.log('[AUTHORIZE] Stored hash:', user.password.substring(0, 30) + '...')

      const isValid = await verifyPassword(credentials.password, user.password)

      console.log('[AUTHORIZE] Password verification result:', isValid)

      if (!isValid) {
        console.log('[AUTHORIZE] Password verification failed for:', credentials.email)
        return null
      }

      console.log('[AUTHORIZE] Login successful for:', credentials.email)
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      }
    },
  })
  
  console.log('Provider created:', credentialsProvider.name)
  console.log('Has authorize:', !!credentialsProvider.authorize)
  
  if (credentialsProvider.authorize) {
    const result = await credentialsProvider.authorize({
      email: 'admin@demo.com',
      password: 'admin123'
    }, {} as any)
    
    console.log('\n=== Result ===')
    console.log(result)
  }
  
  await prisma.$disconnect()
}

testCredentialsProvider().catch(err => {
  console.error('[ERROR]', err)
})
