import { jsPDF } from 'jspdf'

export interface InvoiceData {
  invoiceNumber: string
  tenantName: string
  propertyName: string
  unitName: string
  amountDue: number
  dueDate: Date
  paymentType: string
  status: string
  landlordName?: string
  landlordEmail?: string
  paidDate?: Date
  amountPaid?: number
}

/**
 * Generate a clean and simple PDF invoice
 */
export function generateInvoice(data: InvoiceData): Buffer {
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
  doc.text('INVOICE', pageWidth / 2, yPos, { align: 'center' })
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...textLight)
  doc.text('KinQuest Property Management', pageWidth / 2, yPos + 6, { align: 'center' })

  yPos = 40

  // Invoice Number and Date Box
  doc.setFillColor(249, 250, 251) // gray-50
  doc.rect(15, yPos - 5, pageWidth - 30, 25, 'F')
  
  doc.setTextColor(...textLight)
  doc.setFontSize(10)
  doc.text('Invoice Number', 20, yPos)
  doc.text('Due Date', pageWidth - 20, yPos, { align: 'right' })
  
  doc.setTextColor(...textDark)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text(data.invoiceNumber, 20, yPos + 8)
  
  const formattedDueDate = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(data.dueDate)
  doc.text(formattedDueDate, pageWidth - 20, yPos + 8, { align: 'right' })

  yPos += 35

  // Divider
  doc.setDrawColor(229, 231, 235) // gray-200
  doc.setLineWidth(0.5)
  doc.line(15, yPos, pageWidth - 15, yPos)

  yPos += 15

  // Landlord Information (if provided)
  if (data.landlordName) {
    doc.setTextColor(...primaryColor)
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text('FROM', 20, yPos)

    yPos += 8

    doc.setTextColor(...textDark)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(data.landlordName, 20, yPos)
    
    if (data.landlordEmail) {
      yPos += 6
      doc.setTextColor(...textLight)
      doc.setFontSize(9)
      doc.text(data.landlordEmail, 20, yPos)
    }

    yPos += 10
  }

  // Tenant Information Section
  doc.setTextColor(...primaryColor)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('BILL TO', 20, yPos)

  yPos += 8

  doc.setTextColor(...textDark)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  // Tenant details
  doc.text(data.tenantName, 20, yPos)
  yPos += 6
  doc.text(data.propertyName, 20, yPos)
  yPos += 6
  doc.text(data.unitName, 20, yPos)

  yPos += 15

  // Divider
  doc.setDrawColor(229, 231, 235)
  doc.line(15, yPos, pageWidth - 15, yPos)

  yPos += 15

  // Payment Details Section
  doc.setTextColor(...primaryColor)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('INVOICE DETAILS', 20, yPos)

  yPos += 12

  // Table header
  doc.setFillColor(249, 250, 251)
  doc.rect(15, yPos - 5, pageWidth - 30, 12, 'F')
  
  doc.setTextColor(...textLight)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Description', 20, yPos)
  doc.text('Amount', pageWidth - 20, yPos, { align: 'right' })

  yPos += 10

  // Invoice line item
  doc.setTextColor(...textDark)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  
  const paymentTypeLabel = data.paymentType === 'DEPOSIT' ? 'Security Deposit' : 
                           data.paymentType === 'RENT' ? 'Rent Payment' : 
                           data.paymentType.replace('_', ' ')
  
  doc.text(paymentTypeLabel, 20, yPos)
  
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(data.amountDue)
  
  doc.text(formattedAmount, pageWidth - 20, yPos, { align: 'right' })

  yPos += 10

  // Divider
  doc.setDrawColor(229, 231, 235)
  doc.setLineWidth(0.3)
  doc.line(15, yPos, pageWidth - 15, yPos)

  yPos += 10

  // Total Amount - Highlighted Box
  doc.setFillColor(254, 242, 242) // red-50
  doc.setDrawColor(...primaryColor)
  doc.setLineWidth(1)
  doc.rect(15, yPos - 5, pageWidth - 30, 30, 'FD')

  doc.setTextColor(...textLight)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('TOTAL AMOUNT DUE', pageWidth / 2, yPos + 3, { align: 'center' })

  doc.setTextColor(...primaryColor)
  doc.setFontSize(28)
  doc.setFont('helvetica', 'bold')
  doc.text(formattedAmount, pageWidth / 2, yPos + 16, { align: 'center' })

  yPos += 45

  // Status badge
  if (data.status === 'PAID') {
    doc.setFillColor(34, 197, 94) // green-500
    doc.roundedRect(pageWidth / 2 - 20, yPos, 40, 10, 3, 3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('✓ PAID', pageWidth / 2, yPos + 7, { align: 'center' })
    
    yPos += 15
    
    // Payment details if paid
    if (data.paidDate) {
      const formattedPaidDate = new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(data.paidDate)
      
      doc.setTextColor(...textLight)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(`Paid on ${formattedPaidDate}`, pageWidth / 2, yPos, { align: 'center' })
    }
  } else if (data.status === 'OVERDUE') {
    doc.setFillColor(220, 38, 38) // red-600
    doc.roundedRect(pageWidth / 2 - 25, yPos, 50, 10, 3, 3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('⚠ OVERDUE', pageWidth / 2, yPos + 7, { align: 'center' })
  } else {
    doc.setFillColor(251, 191, 36) // amber-400
    doc.roundedRect(pageWidth / 2 - 22, yPos, 44, 10, 3, 3, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('⏳ PENDING', pageWidth / 2, yPos + 7, { align: 'center' })
  }

  yPos += 30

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
  doc.text('This is an automatically generated invoice.', pageWidth / 2, yPos, { align: 'center' })
  doc.text('Please make payment by the due date listed above.', pageWidth / 2, yPos + 5, { align: 'center' })

  doc.setFontSize(8)
  doc.setTextColor(150, 150, 150)
  doc.text('KinQuest Property Management', pageWidth / 2, yPos + 15, { align: 'center' })

  // Convert to Buffer
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'))
  return pdfBuffer
}
