import { prisma } from '../src/lib/prisma'
import { encrypt, hashForSearch } from '../src/lib/encryption'

async function encryptExistingData() {
  console.log('Starting data encryption for POPIA compliance...\n')

  try {
    // Encrypt User data
    console.log('Encrypting user data...')
    const users = await prisma.user.findMany()
    
    for (const user of users) {
      const encrypted = {
        emailEncrypted: user.email ? encrypt(user.email) : '',
        emailHash: user.email ? hashForSearch(user.email) : '',
        phoneEncrypted: user.phone ? encrypt(user.phone) : '',
        phoneHash: user.phone ? hashForSearch(user.phone) : '',
      }
      
      await prisma.user.update({
        where: { id: user.id },
        data: encrypted,
      })
    }
    console.log(`✓ Encrypted ${users.length} users\n`)

    // Encrypt Property data
    console.log('Encrypting property data...')
    const properties = await prisma.property.findMany()
    
    for (const property of properties) {
      const encrypted = {
        addressEncrypted: encrypt(property.address),
      }
      
      await prisma.property.update({
        where: { id: property.id },
        data: encrypted,
      })
    }
    console.log(`✓ Encrypted ${properties.length} properties\n`)

    // Encrypt Tenant data
    console.log('Encrypting tenant data...')
    const tenants = await prisma.tenant.findMany()
    
    for (const tenant of tenants) {
      const encrypted = {
        fullNameEncrypted: encrypt(tenant.fullName),
        fullNameHash: hashForSearch(tenant.fullName),
        phoneEncrypted: encrypt(tenant.phone),
        phoneHash: hashForSearch(tenant.phone),
        emailEncrypted: tenant.email ? encrypt(tenant.email) : '',
        emailHash: tenant.email ? hashForSearch(tenant.email) : '',
        idNumberEncrypted: tenant.idNumber ? encrypt(tenant.idNumber) : '',
        idNumberHash: tenant.idNumber ? hashForSearch(tenant.idNumber) : '',
        passportNoEncrypted: tenant.passportNo ? encrypt(tenant.passportNo) : '',
        passportNoHash: tenant.passportNo ? hashForSearch(tenant.passportNo) : '',
      }
      
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: encrypted,
      })
    }
    console.log(`✓ Encrypted ${tenants.length} tenants\n`)

    // Encrypt Notification data
    console.log('Encrypting notification data...')
    const notifications = await prisma.notification.findMany()
    
    for (const notification of notifications) {
      const encrypted = {
        recipientEmailEncrypted: notification.recipientEmail 
          ? encrypt(notification.recipientEmail) 
          : '',
        recipientPhoneEncrypted: notification.recipientPhone 
          ? encrypt(notification.recipientPhone) 
          : '',
      }
      
      await prisma.notification.update({
        where: { id: notification.id },
        data: encrypted,
      })
    }
    console.log(`✓ Encrypted ${notifications.length} notifications\n`)

    console.log('✓ Data encryption complete!')
  } catch (error) {
    console.error('Error during encryption:', error)
    throw error
  }
}

encryptExistingData()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
