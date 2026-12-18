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
    async authorize(credentials, req) {
      try {
        console.log('[AUTHORIZE] Called!')
        console.log('[AUTHORIZE] Credentials:', credentials)
        console.log('[AUTHORIZE] Email:', credentials?.email)
        console.log('[AUTHORIZE] Password:', credentials?.password)
        
        if (!credentials?.email || !credentials?.password) {
          console.log('[AUTHORIZE] Missing credentials')
          return null
        }

        console.log('[AUTHORIZE] Looking up user...')
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        })
        
        console.log('[AUTHORIZE] User lookup result:', user ? 'FOUND' : 'NOT FOUND')

        if (!user) {
          console.log('[AUTHORIZE] User not found')
          return null
        }

        console.log('[AUTHORIZE] Verifying password...')
        const isValid = await verifyPassword(credentials.password, user.password)
        console.log('[AUTHORIZE] Password valid:', isValid)

        if (!isValid) {
          return null
        }

        console.log('[AUTHORIZE] Returning user object')
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      } catch (error) {
        console.error('[AUTHORIZE ERROR]', error)
        throw error
      }
    },
  })
  
  console.log('Provider created:', credentialsProvider.name)
  console.log('Calling authorize...')
  
  if (credentialsProvider.authorize) {
    try {
      const result = await credentialsProvider.authorize({
        email: 'admin@demo.com',
        password: 'admin123'
      } as any, {} as any)
      
      console.log('\n=== Result ===')
      console.log(result)
    } catch (err) {
      console.error('[CALL ERROR]', err)
    }
  }
  
  await prisma.$disconnect()
}

testCredentialsProvider().catch(err => {
  console.error('[OUTER ERROR]', err)
})
