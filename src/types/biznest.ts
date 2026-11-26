export interface User {
  id: number;
  uid: string;
  email: string;
  name: string;
  preferredLang: string;
}

export interface Business {
  id: number;
  userId?: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  logoUrl: string;
  coverUrl: string;
  primaryColor: string;
  accentColor: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  openingHours: string;
  instagramUrl: string;
  facebookUrl: string;
  websiteUrl: string;
  isPublished: boolean;
  isDemo: boolean;
  updatedAt?: string;
  createdAt?: string;
}

export interface Product {
  id: number;
  businessId: number;
  name: string;
  category: string;
  description: string;
  price: number;
  unit: string;
  imageUrl: string;
  isAvailable: boolean;
  createdAt?: string;
}

export interface QuotationItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Quotation {
  id: number;
  businessId: number;
  quotationNumber: string;
  quotationDate: string;
  customerName: string;
  customerContact: string;
  itemsJson: string;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  notes: string;
  paymentTerms: string;
  createdAt?: string;
}

export type EnquiryStatus = 'New' | 'Contacted' | 'Converted' | 'Closed';

export interface Enquiry {
  id: number;
  businessId: number;
  customerName: string;
  customerPhone: string;
  productName: string;
  message: string;
  status: EnquiryStatus;
  isDemo: boolean;
  createdAt: string;
}

export interface Testimonial {
  id: number;
  businessId: number;
  customerName: string;
  customerLocation: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface DashboardStats {
  completionPercent: number;
  productsCount: number;
  quotationsCount: number;
  enquiriesCount: number;
  newEnquiriesCount: number;
}

export interface DashboardData {
  user: User;
  business: Business | null;
  products: Product[];
  quotations: Quotation[];
  enquiries: Enquiry[];
  testimonials: Testimonial[];
  stats: DashboardStats;
}
