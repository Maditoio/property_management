import { generateReceipt } from './src/lib/receipt-generator'
import * as fs from 'fs'
import * as path from 'path'

async function testReceipt() {
  console.log('🧪 Testing receipt generation...\n')

  const testData = {
    receiptNumber: 'REC-TEST001',
    tenantName: 'John Doe',
    tenantEmail: 'john.doe@example.com',
    propertyName: 'Sunset Apartments',
    unitName: 'Unit 101',
    amountPaid: 1500.00,
    paidDate: new Date(),
    paymentType: 'RENT',
    paymentMethod: 'Bank Transfer',
    landlordName: 'Jane Smith',
  }

  try {
    console.log('Generating PDF receipt...')
    const pdfBuffer = generateReceipt(testData)
    
    console.log(`✓ PDF generated successfully (${pdfBuffer.length} bytes)`)
    
    // Save to file for inspection
    const outputPath = path.join(__dirname, 'test-receipt.pdf')
    fs.writeFileSync(outputPath, pdfBuffer)
    
    console.log(`✓ Receipt saved to: ${outputPath}`)
    console.log('\n✅ Receipt generation test passed!')
    console.log('\nYou can open the PDF file to inspect it.')
    
  } catch (error) {
    console.error('❌ Receipt generation failed:', error)
    process.exit(1)
  }
}

testReceipt()
