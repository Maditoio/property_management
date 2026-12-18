import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/auth'
import { encrypt, hashForSearch } from '../src/lib/encryption'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database with POPIA-compliant encrypted data...\n')

  // Clear existing data to avoid unique constraint violations
  await prisma.tenantScore.deleteMany({})
  await prisma.payment.deleteMany({})
  await prisma.note.deleteMany({})
  await prisma.tenant.deleteMany({})
  await prisma.unit.deleteMany({})
  await prisma.property.deleteMany({})
  await prisma.apiKey.deleteMany({})
  await prisma.notification.deleteMany({})
  await prisma.user.deleteMany({})

  // Create a demo landlord
  const landlordPassword = await hashPassword('password123')
  const landlord = await prisma.user.upsert({
    where: { email: 'landlord@demo.com' },
    update: {},
    create: {
      email: 'landlord@demo.com',
      emailEncrypted: encrypt('landlord@demo.com'),
      emailHash: hashForSearch('landlord@demo.com'),
      password: landlordPassword,
      name: 'Demo Landlord',
      phone: '+1234567890',
      phoneEncrypted: encrypt('+1234567890'),
      phoneHash: hashForSearch('+1234567890'),
      role: 'LANDLORD',
    },
  })
  console.log('✅ Created demo landlord:', landlord.email)

  // Create a super admin
  const adminPassword = await hashPassword('admin123')
  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      emailEncrypted: encrypt('admin@demo.com'),
      emailHash: hashForSearch('admin@demo.com'),
      password: adminPassword,
      name: 'Super Admin',
      phone: '+1234567891',
      phoneEncrypted: encrypt('+1234567891'),
      phoneHash: hashForSearch('+1234567891'),
      role: 'SUPER_ADMIN',
    },
  })
  console.log('✅ Created super admin:', admin.email)

  // Create demo property
  const property = await prisma.property.create({
    data: {
      name: 'Sunset Apartments',
      address: '123 Main Street, Downtown',
      addressEncrypted: encrypt('123 Main Street, Downtown'),
      type: 'apartment',
      description: 'Modern apartment building in the city center',
      landlordId: landlord.id,
    },
  })
  console.log('✅ Created demo property:', property.name)

  // Create demo units
  const unit1 = await prisma.unit.create({
    data: {
      name: 'Unit 101',
      monthlyRent: 1200,
      deposit: 2400,
      waterCost: 50,
      electricityCost: 80,
      levies: 100,
      propertyId: property.id,
    },
  })

  const unit2 = await prisma.unit.create({
    data: {
      name: 'Unit 102',
      monthlyRent: 1350,
      deposit: 2700,
      waterCost: 50,
      electricityCost: 80,
      levies: 100,
      propertyId: property.id,
    },
  })

  const unit3 = await prisma.unit.create({
    data: {
      name: 'Unit 201',
      monthlyRent: 1500,
      deposit: 3000,
      waterCost: 50,
      electricityCost: 80,
      levies: 100,
      propertyId: property.id,
    },
  })
  console.log('✅ Created 3 demo units\n')

  // Create demo tenants with encrypted data
  const tenant1 = await prisma.tenant.create({
    data: {
      fullName: 'John Smith',
      fullNameEncrypted: encrypt('John Smith'),
      fullNameHash: hashForSearch('John Smith'),
      phone: '+1234567892',
      phoneEncrypted: encrypt('+1234567892'),
      phoneHash: hashForSearch('+1234567892'),
      email: 'john@example.com',
      emailEncrypted: encrypt('john@example.com'),
      emailHash: hashForSearch('john@example.com'),
      idNumber: '1234567890',
      idNumberEncrypted: encrypt('1234567890'),
      idNumberHash: hashForSearch('1234567890'),
      leaseStart: new Date('2024-01-01'),
      leaseEnd: new Date('2024-12-31'),
      rentDueDay: 1,
      status: 'ACTIVE',
      unitId: unit1.id,
    },
  })

  const tenant2 = await prisma.tenant.create({
    data: {
      fullName: 'Jane Doe',
      fullNameEncrypted: encrypt('Jane Doe'),
      fullNameHash: hashForSearch('Jane Doe'),
      phone: '+1234567893',
      phoneEncrypted: encrypt('+1234567893'),
      phoneHash: hashForSearch('+1234567893'),
      email: 'jane@example.com',
      emailEncrypted: encrypt('jane@example.com'),
      emailHash: hashForSearch('jane@example.com'),
      idNumber: '0987654321',
      idNumberEncrypted: encrypt('0987654321'),
      idNumberHash: hashForSearch('0987654321'),
      leaseStart: new Date('2024-02-01'),
      leaseEnd: new Date('2025-01-31'),
      rentDueDay: 1,
      status: 'ACTIVE',
      unitId: unit2.id,
    },
  })

  const tenant3 = await prisma.tenant.create({
    data: {
      fullName: 'Bob Johnson',
      fullNameEncrypted: encrypt('Bob Johnson'),
      fullNameHash: hashForSearch('Bob Johnson'),
      phone: '+1234567894',
      phoneEncrypted: encrypt('+1234567894'),
      phoneHash: hashForSearch('+1234567894'),
      email: 'bob@example.com',
      emailEncrypted: encrypt('bob@example.com'),
      emailHash: hashForSearch('bob@example.com'),
      passportNo: 'AB123456',
      passportNoEncrypted: encrypt('AB123456'),
      passportNoHash: hashForSearch('AB123456'),
      leaseStart: new Date('2023-12-01'),
      leaseEnd: new Date('2024-11-30'),
      rentDueDay: 5,
      status: 'ACTIVE',
      unitId: unit3.id,
    },
  })
  console.log('✅ Created 3 demo tenants (with encrypted PII)\n')

  // Create demo payments for tenant 1 (good payment history)
  const payments1 = []
  for (let i = 0; i < 6; i++) {
    const dueDate = new Date(2024, i, 1)
    const paidDate = new Date(2024, i, 1) // Paid on time
    payments1.push({
      tenantId: tenant1.id,
      unitId: unit1.id,
      dueDate,
      paidDate,
      amountDue: 1200,
      amountPaid: 1200,
      status: 'PAID' as const,
      daysLate: 0,
    })
  }
  await prisma.payment.createMany({ data: payments1 })
  console.log('✅ Created payment history for tenant 1 (perfect record)')

  // Create demo payments for tenant 2 (some late payments)
  const payments2 = []
  for (let i = 0; i < 6; i++) {
    const dueDate = new Date(2024, i + 1, 1)
    const daysLate = i % 2 === 0 ? 0 : Math.floor(Math.random() * 10) + 5
    const paidDate = new Date(2024, i + 1, 1 + daysLate)
    payments2.push({
      tenantId: tenant2.id,
      unitId: unit2.id,
      dueDate,
      paidDate: daysLate > 0 ? paidDate : new Date(2024, i + 1, 1),
      amountDue: 1350,
      amountPaid: 1350,
      status: daysLate > 0 ? ('LATE' as const) : ('PAID' as const),
      daysLate,
    })
  }
  await prisma.payment.createMany({ data: payments2 })
  console.log('✅ Created payment history for tenant 2 (some late payments)')

  // Create demo payments for tenant 3 (mixed with unpaid)
  const payments3 = []
  for (let i = 0; i < 5; i++) {
    const dueDate = new Date(2024, i, 5)
    const isPaid = Math.random() > 0.3
    const daysLate = isPaid ? Math.floor(Math.random() * 15) : 0
    const paidDate = isPaid ? new Date(2024, i, 5 + daysLate) : null
    payments3.push({
      tenantId: tenant3.id,
      unitId: unit3.id,
      dueDate,
      paidDate,
      amountDue: 1500,
      amountPaid: isPaid ? 1500 : 0,
      status: isPaid
        ? daysLate > 7
          ? ('LATE' as const)
          : ('PAID' as const)
        : ('UNPAID' as const),
      daysLate,
    })
  }
  await prisma.payment.createMany({ data: payments3 })
  console.log('✅ Created payment history for tenant 3 (mixed record)')

  // Create tenant scores
  await prisma.tenantScore.create({
    data: {
      tenantId: tenant1.id,
      onTimePaymentRate: 100,
      latePaymentCount: 0,
      averageDaysLate: 0,
      totalPayments: 6,
      consistencyScore: 100,
      riskScore: 0,
      improving: true,
      recentLateCount: 0,
    },
  })

  await prisma.tenantScore.create({
    data: {
      tenantId: tenant2.id,
      onTimePaymentRate: 50,
      latePaymentCount: 3,
      averageDaysLate: 7.5,
      totalPayments: 6,
      consistencyScore: 50,
      riskScore: 65,
      improving: false,
      recentLateCount: 2,
    },
  })

  await prisma.tenantScore.create({
    data: {
      tenantId: tenant3.id,
      onTimePaymentRate: 60,
      latePaymentCount: 2,
      averageDaysLate: 10,
      totalPayments: 5,
      consistencyScore: 60,
      riskScore: 70,
      improving: false,
      recentLateCount: 1,
    },
  })
  console.log('✅ Created tenant scores')

  // Create some notes
  await prisma.note.create({
    data: {
      content: 'Tenant requested lease extension for another year',
      type: 'note',
      tenantId: tenant1.id,
      unitId: unit1.id,
    },
  })

  await prisma.note.create({
    data: {
      content: 'Maintenance request: Fix leaking faucet',
      type: 'maintenance',
      tenantId: tenant2.id,
      unitId: unit2.id,
    },
  })

  console.log('✅ Created notes')

  // Additional properties, units, and tenants (~20)
  const additionalProperties = [
    { name: 'Lakeside Residences', address: '45 Lakeview Road, West District' },
    { name: 'Oakwood Flats', address: '88 Oak Street, Midtown' },
    { name: 'Riverside Court', address: '12 River Lane, East Bank' },
    { name: 'Hilltop Gardens', address: '230 Hillcrest Ave, Northside' },
  ]

  const propertyRecords = []
  for (const propertySeed of additionalProperties) {
    const newProperty = await prisma.property.create({
      data: {
        name: propertySeed.name,
        address: propertySeed.address,
        addressEncrypted: encrypt(propertySeed.address),
        type: 'apartment',
        description: 'Additional demo property for tenant verification and analytics',
        landlordId: landlord.id,
      },
    })
    propertyRecords.push(newProperty)
  }
  console.log(`✅ Created ${propertyRecords.length} additional properties`)

  const tenantCount = 20
  const tenantsToCreate = Array.from({ length: tenantCount }, (_, i) => i + 1)

  const createTenantWithPayments = async (index: number, unitId: string, rent: number) => {
    const fullName = `Tenant ${index.toString().padStart(2, '0')}`
    const email = `tenant${index.toString().padStart(2, '0')}@example.com`
    const phone = `+2782000${(100 + index).toString().padStart(3, '0')}`
    const idNumber = `8001015${index.toString().padStart(4, '0')}`
    const passportNo = `P${(100000 + index).toString()}`
    const documentType = index % 3 === 0 ? 'passport' : 'national_id'

    const tenant = await prisma.tenant.create({
      data: {
        fullName,
        fullNameEncrypted: encrypt(fullName),
        fullNameHash: hashForSearch(fullName),
        phone,
        phoneEncrypted: encrypt(phone),
        phoneHash: hashForSearch(phone),
        email,
        emailEncrypted: encrypt(email),
        emailHash: hashForSearch(email),
        idNumber: documentType === 'national_id' ? idNumber : null,
        idNumberEncrypted: documentType === 'national_id' ? encrypt(idNumber) : '',
        idNumberHash: documentType === 'national_id' ? hashForSearch(idNumber) : '',
        passportNo: documentType === 'passport' ? passportNo : null,
        passportNoEncrypted: documentType === 'passport' ? encrypt(passportNo) : '',
        passportNoHash: documentType === 'passport' ? hashForSearch(passportNo) : '',
        documentType,
        leaseStart: new Date('2024-03-01'),
        leaseEnd: new Date('2025-02-28'),
        rentDueDay: 1,
        status: 'ACTIVE',
        verificationEnabled: true,
        verificationCode: `TEN-${index.toString().padStart(4, '0')}`,
        unitId,
      },
    })

    const paymentBatch = [] as {
      tenantId: string
      unitId: string
      dueDate: Date
      paidDate: Date | null
      amountDue: number
      amountPaid: number
      status: 'PAID' | 'LATE' | 'UNPAID'
      daysLate: number
    }[]

    for (let i = 0; i < 6; i++) {
      const dueDate = new Date(2024, i + 3, 1)
      const isPaid = (index + i) % 5 !== 0
      const isLate = (index + i) % 4 === 0
      const daysLate = isPaid && isLate ? Math.floor(Math.random() * 8) + 3 : 0
      const paidDate = isPaid ? new Date(2024, i + 3, 1 + daysLate) : null

      paymentBatch.push({
        tenantId: tenant.id,
        unitId,
        dueDate,
        paidDate,
        amountDue: rent,
        amountPaid: isPaid ? rent : 0,
        status: isPaid ? (isLate ? 'LATE' : 'PAID') : 'UNPAID',
        daysLate,
      })
    }

    await prisma.payment.createMany({ data: paymentBatch })

    const paidPayments = paymentBatch.filter((p) => p.status === 'PAID').length
    const latePayments = paymentBatch.filter((p) => p.status === 'LATE').length
    const unpaidPayments = paymentBatch.filter((p) => p.status === 'UNPAID').length
    const totalPayments = paymentBatch.length
    const onTimeRate = totalPayments ? (paidPayments / totalPayments) * 100 : 0
    const averageDaysLate = latePayments
      ? paymentBatch.filter((p) => p.daysLate > 0).reduce((sum, p) => sum + p.daysLate, 0) / latePayments
      : 0
    const riskScore = Math.min(100, Math.max(0, 100 - onTimeRate + latePayments * 5 + unpaidPayments * 10))
    const consistencyScore = Math.max(0, Math.min(100, onTimeRate - latePayments * 2))

    await prisma.tenantScore.create({
      data: {
        tenantId: tenant.id,
        onTimePaymentRate: Math.round(onTimeRate * 10) / 10,
        latePaymentCount: latePayments,
        averageDaysLate: Math.round(averageDaysLate * 10) / 10,
        totalPayments,
        consistencyScore: Math.round(consistencyScore * 10) / 10,
        riskScore: Math.round(riskScore * 10) / 10,
        improving: latePayments <= 1,
        recentLateCount: Math.min(latePayments, 2),
      },
    })
  }

  let tenantIndex = 1
  for (const propertyItem of propertyRecords) {
    for (let unitIndex = 1; unitIndex <= 5; unitIndex++) {
      if (tenantIndex > tenantCount) break

      const rent = 1100 + unitIndex * 50 + tenantIndex * 10
      const unit = await prisma.unit.create({
        data: {
          name: `Unit ${unitIndex + 100}`,
          monthlyRent: rent,
          deposit: rent * 2,
          waterCost: 50,
          electricityCost: 80,
          levies: 100,
          propertyId: propertyItem.id,
        },
      })

      await createTenantWithPayments(tenantIndex, unit.id, rent)
      tenantIndex += 1
    }
  }

  console.log(`✅ Created ${tenantCount} additional tenants with units and payment history`)

  // Create two long-term tenants with 15-year history across multiple properties
  console.log('\n📋 Creating long-term multi-property tenants with 15-year history...\n')

  // Low-risk tenant - excellent payment history
  const lowRiskName = 'Michael Thompson'
  const lowRiskEmail = 'michael.thompson@example.com'
  const lowRiskPhone = '+27820001234'
  const lowRiskID = '7512015048881'
  const lowRiskPassport = 'SA0001234'

  const lowRiskTenant = await prisma.tenant.create({
    data: {
      fullName: lowRiskName,
      fullNameEncrypted: encrypt(lowRiskName),
      fullNameHash: hashForSearch(lowRiskName),
      phone: lowRiskPhone,
      phoneEncrypted: encrypt(lowRiskPhone),
      phoneHash: hashForSearch(lowRiskPhone),
      email: lowRiskEmail,
      emailEncrypted: encrypt(lowRiskEmail),
      emailHash: hashForSearch(lowRiskEmail),
      idNumber: lowRiskID,
      idNumberEncrypted: encrypt(lowRiskID),
      idNumberHash: hashForSearch(lowRiskID),
      passportNo: null,
      leaseStart: new Date('2010-01-15'),
      leaseEnd: new Date('2025-02-28'),
      rentDueDay: 15,
      status: 'ACTIVE',
      verificationEnabled: true,
      verificationCode: 'TEN-LOWRISK-001',
      unitId: (await prisma.unit.findFirst())!.id,
    },
  })

  // Create 15-year payment history for low-risk tenant (180 months of payments)
  const lowRiskPayments = []
  let totalLowRiskPayments = 0
  let lowRiskOnTimePayments = 0

  for (let year = 2010; year <= 2024; year++) {
    for (let month = 0; month < 12; month++) {
      // Skip incomplete periods
      if (year === 2010 && month < 0) continue
      if (year === 2025) continue

      const dueDate = new Date(year, month, 15)
      const rent = 1200 + year * 10

      lowRiskPayments.push({
        tenantId: lowRiskTenant.id,
        unitId: (await prisma.unit.findFirst())!.id,
        dueDate,
        paidDate: new Date(year, month, 15),
        amountDue: rent,
        amountPaid: rent,
        status: 'PAID' as const,
        daysLate: 0,
      })

      totalLowRiskPayments += 1
      lowRiskOnTimePayments += 1
    }
  }

  await prisma.payment.createMany({ data: lowRiskPayments })

  await prisma.tenantScore.create({
    data: {
      tenantId: lowRiskTenant.id,
      onTimePaymentRate: 100,
      latePaymentCount: 0,
      averageDaysLate: 0,
      totalPayments: totalLowRiskPayments,
      consistencyScore: 100,
      riskScore: 0,
      improving: true,
      recentLateCount: 0,
    },
  })

  console.log(`✅ Created low-risk tenant: ${lowRiskName}`)
  console.log(`   Email: ${lowRiskEmail}`)
  console.log(`   Phone: ${lowRiskPhone}`)
  console.log(`   ID: ${lowRiskID}`)
  console.log(`   Verification Code: TEN-LOWRISK-001`)
  console.log(`   Payment History: ${totalLowRiskPayments} months - 100% on-time`)
  console.log(`   Risk Score: 0 (Excellent)\n`)

  // High-risk tenant - poor payment history
  const highRiskName = 'David Martinez'
  const highRiskEmail = 'david.martinez@example.com'
  const highRiskPhone = '+27820005678'
  const highRiskPassport = 'SA0009876'

  const highRiskTenant = await prisma.tenant.create({
    data: {
      fullName: highRiskName,
      fullNameEncrypted: encrypt(highRiskName),
      fullNameHash: hashForSearch(highRiskName),
      phone: highRiskPhone,
      phoneEncrypted: encrypt(highRiskPhone),
      phoneHash: hashForSearch(highRiskPhone),
      email: highRiskEmail,
      emailEncrypted: encrypt(highRiskEmail),
      emailHash: hashForSearch(highRiskEmail),
      passportNo: highRiskPassport,
      passportNoEncrypted: encrypt(highRiskPassport),
      passportNoHash: hashForSearch(highRiskPassport),
      documentType: 'passport',
      leaseStart: new Date('2010-06-01'),
      leaseEnd: new Date('2025-02-28'),
      rentDueDay: 1,
      status: 'ACTIVE',
      verificationEnabled: true,
      verificationCode: 'TEN-HIGHRISK-001',
      unitId: (await prisma.unit.findFirst({ skip: 1 }))!.id,
    },
  })

  // Create 15-year payment history for high-risk tenant (180 months of payments)
  const highRiskPayments = []
  let totalHighRiskPayments = 0
  let highRiskOnTimePayments = 0
  let highRiskLatePayments = 0
  let highRiskUnpaidPayments = 0
  const lateDaysArray = []

  for (let year = 2010; year <= 2024; year++) {
    for (let month = 0; month < 12; month++) {
      if (year === 2010 && month < 5) continue
      if (year === 2025) continue

      const dueDate = new Date(year, month, 1)
      const rent = 1500 + year * 15

      // High-risk pattern: 30% on-time, 40% late, 30% unpaid
      const random = Math.random()
      let status: 'PAID' | 'LATE' | 'UNPAID'
      let daysLate = 0
      let paidDate = null
      let amountPaid = 0

      if (random < 0.3) {
        status = 'PAID'
        paidDate = new Date(year, month, 1)
        amountPaid = rent
        highRiskOnTimePayments += 1
      } else if (random < 0.7) {
        status = 'LATE'
        daysLate = Math.floor(Math.random() * 45) + 15
        paidDate = new Date(year, month, 1 + daysLate)
        amountPaid = rent
        highRiskLatePayments += 1
        lateDaysArray.push(daysLate)
      } else {
        status = 'UNPAID'
        daysLate = Math.floor(Math.random() * 120) + 30
        paidDate = null
        amountPaid = 0
        highRiskUnpaidPayments += 1
      }

      highRiskPayments.push({
        tenantId: highRiskTenant.id,
        unitId: (await prisma.unit.findFirst({ skip: 1 }))!.id,
        dueDate,
        paidDate,
        amountDue: rent,
        amountPaid,
        status,
        daysLate,
      })

      totalHighRiskPayments += 1
    }
  }

  await prisma.payment.createMany({ data: highRiskPayments })

  const highRiskOnTimeRate = (highRiskOnTimePayments / totalHighRiskPayments) * 100
  const highRiskAvgDaysLate = lateDaysArray.length > 0
    ? lateDaysArray.reduce((a, b) => a + b, 0) / lateDaysArray.length
    : 0
  const highRiskRiskScore = Math.min(100, 100 - highRiskOnTimeRate + highRiskLatePayments * 2 + highRiskUnpaidPayments * 5)

  await prisma.tenantScore.create({
    data: {
      tenantId: highRiskTenant.id,
      onTimePaymentRate: Math.round(highRiskOnTimeRate * 10) / 10,
      latePaymentCount: highRiskLatePayments,
      averageDaysLate: Math.round(highRiskAvgDaysLate * 10) / 10,
      totalPayments: totalHighRiskPayments,
      consistencyScore: Math.round(highRiskOnTimeRate * 10) / 10,
      riskScore: Math.round(highRiskRiskScore * 10) / 10,
      improving: false,
      recentLateCount: 8,
    },
  })

  console.log(`✅ Created high-risk tenant: ${highRiskName}`)
  console.log(`   Email: ${highRiskEmail}`)
  console.log(`   Phone: ${highRiskPhone}`)
  console.log(`   Passport: ${highRiskPassport}`)
  console.log(`   Verification Code: TEN-HIGHRISK-001`)
  console.log(`   Payment History: ${totalHighRiskPayments} months`)
  console.log(`   On-Time: ${highRiskOnTimePayments} (${highRiskOnTimeRate.toFixed(1)}%)`)
  console.log(`   Late: ${highRiskLatePayments} (avg ${highRiskAvgDaysLate.toFixed(1)} days late)`)
  console.log(`   Unpaid: ${highRiskUnpaidPayments}`)
  console.log(`   Risk Score: ${highRiskRiskScore.toFixed(1)} (Very High)\n`)

  // Multi-property tenant - 10 year history across 4 properties + currently at 5th
  console.log('📋 Creating multi-property tenant with 10-year history...\n')

  const multiPropertyName = 'Sarah Anderson'
  const multiPropertyEmail = 'sarah.anderson@example.com'
  const multiPropertyPhone = '+27821111234'
  const multiPropertyID = '8503125048881'
  const multiPropertyVerificationCode = 'TEN-MULTIPRP-001'

  // Get all 5 properties
  const allProperties = await prisma.property.findMany({ take: 5 })
  console.log(`Found ${allProperties.length} properties for multi-property tenant\n`)

  // Create tenant records at 4 properties (2016-2026) and 1 current (Feb 2026 onwards)
  const tenantHistories = [
    {
      propertyIndex: 0,
      propertyName: allProperties[0].name,
      leaseStart: new Date('2016-03-01'),
      leaseEnd: new Date('2018-02-28'),
      status: 'INACTIVE',
      rentDueDay: 1,
      months: 24,
    },
    {
      propertyIndex: 1,
      propertyName: allProperties[1].name,
      leaseStart: new Date('2018-03-15'),
      leaseEnd: new Date('2020-12-31'),
      status: 'INACTIVE',
      rentDueDay: 15,
      months: 34,
    },
    {
      propertyIndex: 2,
      propertyName: allProperties[2].name,
      leaseStart: new Date('2021-01-01'),
      leaseEnd: new Date('2023-08-31'),
      status: 'INACTIVE',
      rentDueDay: 1,
      months: 32,
    },
    {
      propertyIndex: 3,
      propertyName: allProperties[3].name,
      leaseStart: new Date('2023-09-01'),
      leaseEnd: new Date('2026-02-06'),
      status: 'INACTIVE',
      rentDueDay: 5,
      months: 29,
    },
    {
      propertyIndex: 4,
      propertyName: allProperties[4].name,
      leaseStart: new Date('2026-02-07'),
      leaseEnd: new Date('2027-02-06'),
      status: 'ACTIVE',
      rentDueDay: 7, // Payment due on Feb 7, 2026
      months: 12,
    },
  ]

  const multiPropertyTenants = []
  let totalMultiPropertyPayments = 0
  let multiPropertyOnTimePayments = 0

  for (const history of tenantHistories) {
    const unit = await prisma.unit.create({
      data: {
        name: `Unit ${history.propertyIndex + 1}01`,
        monthlyRent: 1300 + history.propertyIndex * 100,
        deposit: 2600 + history.propertyIndex * 200,
        waterCost: 50,
        electricityCost: 80,
        levies: 100,
        propertyId: allProperties[history.propertyIndex].id,
      },
    })

    const tenant = await prisma.tenant.create({
      data: {
        fullName: multiPropertyName,
        fullNameEncrypted: encrypt(multiPropertyName),
        fullNameHash: hashForSearch(multiPropertyName),
        phone: multiPropertyPhone,
        phoneEncrypted: encrypt(multiPropertyPhone),
        phoneHash: hashForSearch(multiPropertyPhone),
        email: multiPropertyEmail,
        emailEncrypted: encrypt(multiPropertyEmail),
        emailHash: hashForSearch(multiPropertyEmail),
        idNumber: multiPropertyID,
        idNumberEncrypted: encrypt(multiPropertyID),
        idNumberHash: hashForSearch(multiPropertyID),
        leaseStart: history.leaseStart,
        leaseEnd: history.leaseEnd,
        rentDueDay: history.rentDueDay,
        status: history.status as any, // 'ACTIVE' | 'INACTIVE' | 'EVICTED'
        verificationEnabled: true,
        verificationCode: `${multiPropertyVerificationCode}-${history.propertyIndex + 1}`,
        unitId: unit.id,
      },
    })

    multiPropertyTenants.push(tenant)

    // Create payment history for this lease
    const paymentBatch = []
    const rentAmount = 1300 + history.propertyIndex * 100

    let currentDate = new Date(history.leaseStart)
    while (currentDate < history.leaseEnd) {
      const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), history.rentDueDay)
      const isPaid = Math.random() > 0.1 // 90% paid
      const daysLate = isPaid && Math.random() > 0.8 ? Math.floor(Math.random() * 5) + 2 : 0
      const paidDate = isPaid ? new Date(dueDate.getTime() + daysLate * 24 * 60 * 60 * 1000) : null

      paymentBatch.push({
        tenantId: tenant.id,
        unitId: unit.id,
        dueDate,
        paidDate,
        amountDue: rentAmount,
        amountPaid: isPaid ? rentAmount : 0,
        status: isPaid ? (daysLate > 0 ? ('LATE' as const) : ('PAID' as const)) : ('UNPAID' as const),
        daysLate,
      })

      totalMultiPropertyPayments += 1
      if (isPaid && daysLate === 0) multiPropertyOnTimePayments += 1

      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    }

    // Add payment due on Feb 7, 2026 for current property
    if (history.status === 'ACTIVE') {
      paymentBatch.push({
        tenantId: tenant.id,
        unitId: unit.id,
        dueDate: new Date('2026-02-07'),
        paidDate: null,
        amountDue: 1300 + history.propertyIndex * 100,
        amountPaid: 0,
        status: 'UNPAID' as const,
        daysLate: 0,
      })
      totalMultiPropertyPayments += 1
    }

    await prisma.payment.createMany({ data: paymentBatch })
  }

  // Create score for multi-property tenant
  const multiPropertyOnTimeRate = (multiPropertyOnTimePayments / totalMultiPropertyPayments) * 100
  await prisma.tenantScore.create({
    data: {
      tenantId: multiPropertyTenants[multiPropertyTenants.length - 1].id,
      onTimePaymentRate: Math.round(multiPropertyOnTimeRate * 10) / 10,
      latePaymentCount: Math.floor((totalMultiPropertyPayments - multiPropertyOnTimePayments) * 0.2),
      averageDaysLate: 2.5,
      totalPayments: totalMultiPropertyPayments,
      consistencyScore: Math.round(multiPropertyOnTimeRate * 10) / 10,
      riskScore: 15,
      improving: true,
      recentLateCount: 0,
    },
  })

  console.log(`✅ Created multi-property tenant: ${multiPropertyName}`)
  console.log(`   Email: ${multiPropertyEmail}`)
  console.log(`   Phone: ${multiPropertyPhone}`)
  console.log(`   ID: ${multiPropertyID}`)
  console.log(`   Verification Code: ${multiPropertyVerificationCode}-1 to ${multiPropertyVerificationCode}-5`)
  console.log(`   Properties History (10 years):`)
  tenantHistories.forEach((h, i) => {
    console.log(`     ${i + 1}. ${h.propertyName} (${h.leaseStart.getFullYear()}-${h.leaseEnd.getFullYear()}) - ${h.status}`)
  })
  console.log(`   Total Payments: ${totalMultiPropertyPayments}`)
  console.log(`   On-Time Rate: ${multiPropertyOnTimeRate.toFixed(1)}%`)
  console.log(`   ⚠️  Payment Due: Feb 7, 2026 at ${allProperties[4].name}\n`)

  console.log(`
🎉 Seeding complete!

Demo Accounts:
--------------
Landlord:
  Email: landlord@demo.com
  Password: password123

Super Admin:
  Email: admin@demo.com
  Password: admin123

Demo Data:
----------
- 1 Property: Sunset Apartments
- 3 Units (101, 102, 201)
- 3 Tenants with payment histories
- Tenant scores calculated
- Notes and maintenance requests

Additional Demo Data:
---------------------
- 4 Properties
- 20 Units
- 20 Tenants with payment histories

You can now login and explore the system!`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
