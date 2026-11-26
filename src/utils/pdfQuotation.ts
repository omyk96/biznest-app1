import { jsPDF } from 'jspdf';
import { Business, QuotationItem } from '../types/biznest.ts';

export interface QuotationPdfInput {
  business: Business;
  quotationNumber: string;
  quotationDate: string;
  customerName: string;
  customerContact: string;
  items: QuotationItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  notes: string;
  paymentTerms: string;
}

function formatPdfMoney(value: number): string {
  return `INR ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

export function downloadQuotationPdf(data: QuotationPdfInput) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  // Header band
  doc.setFillColor(15, 23, 42); // #0F172A Deep Navy
  doc.rect(0, 0, pageWidth, 108, 'F');

  // Optional logo on top left
  let textStartX = margin;
  if (data.business.logoUrl && data.business.logoUrl.startsWith('data:image/')) {
    try {
      doc.addImage(data.business.logoUrl, 'JPEG', margin, 26, 56, 56);
      textStartX = margin + 70;
    } catch {
      // Skip invalid embedded image gracefully
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(data.business.name || 'Business Quotation', textStartX, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  const contactLine = [data.business.phone, data.business.email, data.business.city]
    .filter(Boolean)
    .join('  |  ');
  if (contactLine) {
    doc.text(contactLine, textStartX, 66);
  }
  if (data.business.address) {
    const addrLines = doc.splitTextToSize(data.business.address, 300);
    doc.text(addrLines[0] || '', textStartX, 82);
  }

  // Right side QUOTATION title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('QUOTATION', pageWidth - margin, 48, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(191, 219, 254);
  doc.text(`No: ${data.quotationNumber}`, pageWidth - margin, 66, { align: 'right' });
  doc.text(`Date: ${data.quotationDate}`, pageWidth - margin, 82, { align: 'right' });

  y = 140;

  // Customer info box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 68, 6, 6, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('PREPARED FOR', margin + 16, y + 20);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(data.customerName, margin + 16, y + 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Contact: ${data.customerContact}`, margin + 16, y + 54);

  y += 94;

  // Table header
  const colItem = margin + 12;
  const colQty = margin + contentWidth - 220;
  const colUnit = margin + contentWidth - 135;
  const colTotal = margin + contentWidth - 12;

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 28, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y + 28, margin + contentWidth, y + 28);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ITEM / SERVICE', colItem, y + 18);
  doc.text('QTY', colQty, y + 18, { align: 'right' });
  doc.text('UNIT PRICE', colUnit, y + 18, { align: 'right' });
  doc.text('AMOUNT', colTotal, y + 18, { align: 'right' });

  y += 28;

  // Table rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  data.items.forEach((item, index) => {
    const lineTotal = item.quantity * item.unitPrice;
    const wrappedName = doc.splitTextToSize(item.name, contentWidth - 265);
    const rowHeight = Math.max(30, wrappedName.length * 14 + 14);

    if (y + rowHeight > 700) {
      doc.addPage();
      y = 48;
    }

    if (index % 2 === 1) {
      doc.setFillColor(250, 251, 253);
      doc.rect(margin, y, contentWidth, rowHeight, 'F');
    }

    doc.setTextColor(15, 23, 42);
    doc.text(wrappedName, colItem, y + 19);
    doc.text(String(item.quantity), colQty, y + 19, { align: 'right' });
    doc.text(formatPdfMoney(item.unitPrice), colUnit, y + 19, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoney(lineTotal), colTotal, y + 19, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);
    y += rowHeight;
  });

  y += 20;

  // Summary block aligned right
  const summaryX = margin + contentWidth - 230;
  const summaryRight = margin + contentWidth - 12;

  const drawSummaryRow = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11.5 : 10);
    doc.setTextColor(bold ? 15 : 71, bold ? 23 : 85, bold ? 42 : 105);
    doc.text(label, summaryX, y);
    doc.text(val, summaryRight, y, { align: 'right' });
    y += 20;
  };

  drawSummaryRow('Subtotal', formatPdfMoney(data.subtotal));
  if (data.discountPercent > 0) {
    drawSummaryRow(`Discount (${data.discountPercent}%)`, `- ${formatPdfMoney(data.discountAmount)}`);
  }
  drawSummaryRow(`GST (${data.gstPercent}%)`, formatPdfMoney(data.gstAmount));

  doc.setDrawColor(203, 213, 225);
  doc.line(summaryX, y - 6, summaryRight, y - 6);
  y += 10;

  doc.setFillColor(239, 246, 255);
  doc.roundedRect(summaryX - 10, y - 16, 242, 30, 4, 4, 'F');
  doc.setTextColor(29, 78, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Total Payable', summaryX, y + 3);
  doc.text(formatPdfMoney(data.totalAmount), summaryRight, y + 3, { align: 'right' });

  y += 44;

  // Payment terms & notes
  if (data.paymentTerms) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Payment Terms', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const termsLines = doc.splitTextToSize(data.paymentTerms, contentWidth);
    doc.text(termsLines, margin, y);
    y += termsLines.length * 14 + 14;
  }

  if (data.notes) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Additional Notes', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(data.notes, contentWidth);
    doc.text(noteLines, margin, y);
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 792, margin + contentWidth, 792);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated via BizNest · ${data.business.name}`,
    margin,
    808
  );
  doc.text('Thank you for your business', margin + contentWidth, 808, { align: 'right' });

  const safeFile = data.quotationNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeFile}_Quotation.pdf`);
}
