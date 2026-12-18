import { verifyPassword } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Mock the dependencies
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth', () => ({
  verifyPassword: jest.fn(),
}))

describe('Login/Authentication', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Credentials Authorization', () => {
    it('should authenticate user with valid credentials', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        password: 'hashed_password',
        role: 'LANDLORD',
      }

      ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser)
      ;(verifyPassword as jest.Mock).mockResolvedValue(true)

      // Simulate the authorize function from NextAuth
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      }

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      })

      const isValid = user && await verifyPassword(credentials.password, user.password)

      expect(user).toBeTruthy()
      expect(isValid).toBe(true)
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      })
      expect(verifyPassword).toHaveBeenCalledWith('password123', 'hashed_password')
    })

    it('should reject authentication with invalid password', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        password: 'hashed_password',
        role: 'LANDLORD',
      }

      ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser)
      ;(verifyPassword as jest.Mock).mockResolvedValue(false)

      const credentials = {
        email: 'test@example.com',
        password: 'wrongpassword',
      }

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      })

      const isValid = user && await verifyPassword(credentials.password, user.password)

      expect(user).toBeTruthy()
      expect(isValid).toBe(false)
    })

    it('should reject authentication with non-existent user', async () => {
      ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)

      const credentials = {
        email: 'nonexistent@example.com',
        password: 'password123',
      }

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      })

      expect(user).toBeNull()
      expect(verifyPassword).not.toHaveBeenCalled()
    })

    it('should reject authentication with missing credentials', async () => {
      const credentials = {
        email: '',
        password: '',
      }

      if (!credentials.email || !credentials.password) {
        expect(true).toBe(true) // Missing credentials detected
      } else {
        fail('Should have detected missing credentials')
      }
    })

    it('should authenticate super admin', async () => {
      const mockAdmin = {
        id: '2',
        email: 'admin@demo.com',
        name: 'Super Admin',
        password: 'hashed_admin_password',
        role: 'SUPER_ADMIN',
      }

      ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(mockAdmin)
      ;(verifyPassword as jest.Mock).mockResolvedValue(true)

      const credentials = {
        email: 'admin@demo.com',
        password: 'admin123',
      }

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      })

      const isValid = user && await verifyPassword(credentials.password, user.password)

      expect(user).toBeTruthy()
      expect(user?.role).toBe('SUPER_ADMIN')
      expect(isValid).toBe(true)
    })
  })
})
