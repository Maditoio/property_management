import { PrismaClient } from '@prisma/client'

// Mock Prisma Client for tests
const mockPrisma = {
  user: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  property: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  tenant: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  // Add other models as needed
}

export const prismaMock = mockPrisma as unknown as PrismaClient

// Placeholder test to prevent "no tests" error
describe('Prisma Mock', () => {
  it('should export prismaMock', () => {
    expect(prismaMock).toBeDefined()
  })
})
