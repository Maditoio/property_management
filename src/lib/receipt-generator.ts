import { jsPDF } from 'jspdf'

export interface ReceiptData {
  receiptNumber: string
  tenantName: string
  tenantEmail: string
  propertyName: string
  unitName: string
  amountPaid: number
  paidDate: Date
  paymentType: string
  paymentMethod?: string
  landlordName?: string
}

/**
 * Generate a clean and simple PDF receipt for a payment
 */
export function generateReceipt(data: ReceiptData): Buffer {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  
  // Colors
  const primaryColor: [number, number, number] = [220, 38, 38] // red-600
  const textDark: [number, number, number] = [31, 41, 55] // gray-800
  const textLight: [number, number, number] = [107, 114, 128] // gray-500
  
  let yPos = 20

  // Simple header
  doc.setTextColor(...textDark)
  doc.setFontSize(24)
  doc.setFont('helvetica', 'bold')
  doc.text('PAYMENT RECEIPT', pageWidth / 2, yPos, { align: 'center' })
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...textLight)
  doc.text('KinQuest Property Management', pageWidth / 2, yPos + 6, { align: 'center' })

  yPos = 40

  // Receipt Number and Date Box
  doc.setFillColor(249, 250, 251) // gray-50
  doc.rect(15, yPos - 5, pageWidth - 30, 25, 'F')
  
  doc.setTextColor(...textLight)
  doc.setFontSize(10)
  doc.text('Receipt Number', 20, yPos)
  doc.text('Payment Date', pageWidth - 20, yPos, { align: 'right' })
  
  doc.setTextColor(...textDark)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(data.receiptNumber, 20, yPos + 8)
  
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(data.paidDate)
  doc.text(formattedDate, pageWidth - 20, yPos + 8, { align: 'right' })

  yPos += 35

  // Divider
  doc.setDrawColor(229, 231, 235) // gray-200
  doc.setLineWidth(0.5)
  doc.line(15, yPos, pageWidth - 15, yPos)

  yPos += 15

  // Tenant Information Section
  doc.setTextColor(...primaryColor)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('TENANT INFORMATION', 20, yPos)

  yPos += 10

  doc.setTextColor(...textDark)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  // Tenant details
  const tenantDetails = [
    { label: 'Name:', value: data.tenantName },
    { label: 'Email:', value: data.tenantEmail },
    { label: 'Property:', value: data.propertyName },
    { label: 'Unit:', value: data.unitName },
  ]

  tenantDetails.forEach((detail) => {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...textLight)
    doc.text(detail.label, 20, yPos)
    
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...textDark)
    doc.text(detail.value, 55, yPos)
    yPos += 7
  })

  yPos += 8

  // Divider
  doc.setDrawColor(229, 231, 235)
  doc.line(15, yPos, pageWidth - 15, yPos)

  yPos += 15

  // Payment Details Section
  doc.setTextColor(...primaryColor)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('PAYMENT DETAILS', 20, yPos)

  yPos += 10

  doc.setTextColor(...textDark)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  // Payment type
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...textLight)
  doc.text('Payment Type:', 20, yPos)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...textDark)
  doc.text(data.paymentType.replace('_', ' '), 55, yPos)
  
  yPos += 7

  // Payment method if provided
  if (data.paymentMethod) {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...textLight)
    doc.text('Payment Method:', 20, yPos)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...textDark)
    doc.text(data.paymentMethod, 55, yPos)
    yPos += 7
  }

  yPos += 8

  // Amount Paid - Highlighted Box
  doc.setFillColor(254, 242, 242) // red-50
  doc.setDrawColor(...primaryColor)
  doc.setLineWidth(1)
  doc.rect(15, yPos - 5, pageWidth - 30, 30, 'FD')

  doc.setTextColor(...textLight)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('AMOUNT PAID', pageWidth / 2, yPos + 3, { align: 'center' })

  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(data.amountPaid)

  doc.setTextColor(...primaryColor)
  doc.setFontSize(28)
  doc.setFont('helvetica', 'bold')
  doc.text(formattedAmount, pageWidth / 2, yPos + 16, { align: 'center' })

  yPos += 45

  // Status badge
  doc.setFillColor(34, 197, 94) // green-500
  doc.roundedRect(pageWidth / 2 - 20, yPos, 40, 10, 3, 3, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('✓ PAID', pageWidth / 2, yPos + 7, { align: 'center' })

  yPos += 25

  // Divider
  doc.setDrawColor(229, 231, 235)
  doc.setLineWidth(0.5)
  doc.line(15, yPos, pageWidth - 15, yPos)

  // Footer
  yPos = pageHeight - 35

  doc.setFillColor(249, 250, 251) // gray-50
  doc.rect(0, yPos - 10, pageWidth, 50, 'F')

  doc.setTextColor(...textLight)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('This is an automatically generated receipt.', pageWidth / 2, yPos, { align: 'center' })
  doc.text('Please keep this for your records.', pageWidth / 2, yPos + 5, { align: 'center' })

  if (data.landlordName) {
    doc.setFontSize(8)
    doc.text(`Issued by: ${data.landlordName}`, pageWidth / 2, yPos + 15, { align: 'center' })
  }

  doc.setFontSize(8)
  doc.setTextColor(150, 150, 150)
  doc.text('KinQuest Property Management', pageWidth / 2, yPos + 22, { align: 'center' })

  // Convert to Buffer
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'))
  return pdfBuffer
}

/**
 * Generate receipts for multiple payments
 */
export function generateBatchReceipts(payments: ReceiptData[]): Buffer[] {
  return payments.map((payment) => generateReceipt(payment))
}
