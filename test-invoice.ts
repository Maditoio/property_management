import { generateInvoice } from './src/lib/invoice-generator'
import * as fs from 'fs'
import * as path from 'path'

async function testInvoice() {
  console.log('🧪 Testing invoice generation...\n')

  const testData = {
    invoiceNumber: 'INV-TEST001',
    tenantName: 'John Doe',
    propertyName: 'Sunset Apartments',
    unitName: 'Unit 101',
    amountDue: 1500.00,
    dueDate: new Date(),
    paymentType: 'RENT',
    status: 'PENDING',
    landlordName: 'Jane Smith',
    landlordEmail: 'jane.smith@example.com',
  }

  try {
    console.log('Generating PDF invoice (PENDING status)...')
    const pdfBuffer = generateInvoice(testData)
    
    console.log(`✓ PDF generated successfully (${pdfBuffer.length} bytes)`)
    
    // Save to file for inspection
    const outputPath = path.join(__dirname, 'test-invoice-pending.pdf')
    fs.writeFileSync(outputPath, pdfBuffer)
    
    console.log(`✓ Invoice saved to: ${outputPath}`)
    
    // Test PAID invoice
    console.log('\nGenerating PDF invoice (PAID status)...')
    const paidData = {
      ...testData,
      status: 'PAID',
      paidDate: new Date(),
      amountPaid: 1500.00,
    }
    const paidPdfBuffer = generateInvoice(paidData)
    
    const paidOutputPath = path.join(__dirname, 'test-invoice-paid.pdf')
    fs.writeFileSync(paidOutputPath, paidPdfBuffer)
    console.log(`✓ Paid invoice saved to: ${paidOutputPath}`)
    
    // Test OVERDUE invoice
    console.log('\nGenerating PDF invoice (OVERDUE status)...')
    const overduePdfBuffer = generateInvoice({
      ...testData,
      status: 'OVERDUE',
    })
    
    const overdueOutputPath = path.join(__dirname, 'test-invoice-overdue.pdf')
    fs.writeFileSync(overdueOutputPath, overduePdfBuffer)
    console.log(`✓ Overdue invoice saved to: ${overdueOutputPath}`)
    
    console.log('\n✅ Invoice generation test passed!')
    console.log('\nYou can open the PDF files to inspect them.')
    
  } catch (error) {
    console.error('❌ Invoice generation failed:', error)
    process.exit(1)
  }
}

testInvoice()
