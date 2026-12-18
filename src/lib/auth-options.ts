import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from './prisma'
import { verifyPassword } from './auth'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          console.log('[AUTH] Authorize called with credentials:', { email: credentials?.email ? 'provided' : 'missing', password: credentials?.password ? 'provided' : 'missing' })
          
          if (!credentials?.email || !credentials?.password) {
            console.log('[AUTH] Missing credentials:', { email: !!credentials?.email, password: !!credentials?.password })
            return null
          }

          const normalizedEmail = credentials.email.trim().toLowerCase()

          console.log('[AUTH] Attempting login with email:', normalizedEmail)

          let user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
          })

          if (!user) {
            const { hashForSearch } = await import('./encryption')
            const emailHash = hashForSearch(normalizedEmail)
            user = await prisma.user.findFirst({
              where: { emailHash },
            })
          }

          if (!user) {
            console.log('[AUTH] User not found:', normalizedEmail)
            return null
          }

          console.log('[AUTH] User found:', user.email, 'Role:', user.role)

          const isValid = await verifyPassword(credentials.password, user.password)

          console.log('[AUTH] Password verification result:', isValid)

          if (!isValid) {
            console.log('[AUTH] Password verification failed for:', credentials.email)
            return null
          }

          console.log('[AUTH] Login successful for:', credentials.email)
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          }
        } catch (error) {
          console.error('[AUTH ERROR]', error instanceof Error ? error.message : String(error))
          console.error('[AUTH ERROR STACK]', error instanceof Error ? error.stack : '')
          return null
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (trigger === 'signIn' && user) {
        token.id = user.id
        token.role = (user as { role: string }).role
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as { id: string; role: string }).id = token.id as string
        (session.user as { id: string; role: string }).role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  debug: process.env.NODE_ENV === 'development',
  secret: process.env.NEXTAUTH_SECRET,
}
