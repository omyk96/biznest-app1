export function normalizeWhatsAppNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppLink(rawPhone: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(rawPhone);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralBusinessWhatsAppMessage(businessName: string): string {
  return `Hello ${businessName}, I found your business on BizNest and would like to know more about your services.`;
}

export function buildProductWhatsAppMessage(
  businessName: string,
  productName: string,
  priceText?: string
): string {
  const priceSuffix = priceText ? ` (${priceText})` : '';
  return `Hello ${businessName}, I found "${productName}"${priceSuffix} on your BizNest page and would like to enquire about availability and booking.`;
}
