import { prisma } from './src/lib/prisma'
import { decrypt } from './src/lib/encryption'

async function dumpUsers() {
  const users = await prisma.user.findMany()
  
  console.log('\n=== DATABASE USERS ===\n')
  
  users.forEach((user, i) => {
    console.log(`User ${i + 1}:`)
    console.log(`  ID: ${user.id}`)
    console.log(`  Email (plain): ${user.email}`)
    console.log(`  Email (encrypted): ${user.emailEncrypted?.substring(0, 50)}...`)
    if (user.emailEncrypted) {
      console.log(`  Email (decrypted): ${decrypt(user.emailEncrypted)}`)
    }
    console.log(`  Phone (plain): ${user.phone}`)
    console.log(`  Phone (encrypted): ${user.phoneEncrypted?.substring(0, 50)}...`)
    if (user.phoneEncrypted) {
      console.log(`  Phone (decrypted): ${decrypt(user.phoneEncrypted)}`)
    }
    console.log(`  Role: ${user.role}`)
    console.log(`  Created: ${user.createdAt}`)
    console.log()
  })
  
  await prisma.$disconnect()
}

dumpUsers().catch(console.error)
