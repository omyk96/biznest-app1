export type SupportedLanguage = 'en' | 'hi';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  nav: {
    dashboard: string;
    website: string;
    products: string;
    qr: string;
    quotations: string;
    enquiries: string;
    settings: string;
  };
  actions: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    downloadPdf: string;
    downloadPng: string;
    copyLink: string;
    signOut: string;
  };
}

export const dictionaries: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brandName: 'BizNest',
    tagline: 'Your Business. Your Digital Presence.',
    nav: {
      dashboard: 'Dashboard',
      website: 'My Business Website',
      products: 'Products & Services',
      qr: 'QR Code Generator',
      quotations: 'Quotation Generator',
      enquiries: 'Customer Enquiries',
      settings: 'Business Settings',
    },
    actions: {
      save: 'Save Changes',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      downloadPdf: 'Download PDF',
      downloadPng: 'Download PNG',
      copyLink: 'Copy Link',
      signOut: 'Sign Out',
    },
  },
  hi: {
    brandName: 'BizNest',
    tagline: 'आपका व्यवसाय। आपकी डिजिटल पहचान।',
    nav: {
      dashboard: 'डैशबोर्ड',
      website: 'मेरी बिज़नेस वेबसाइट',
      products: 'उत्पाद और सेवाएँ',
      qr: 'QR कोड जनरेटर',
      quotations: 'कोटेशन जनरेटर',
      enquiries: 'ग्राहक पूछताछ',
      settings: 'बिज़नेस सेटिंग्स',
    },
    actions: {
      save: 'बदलाव सहेजें',
      cancel: 'रद्द करें',
      delete: 'हटाएँ',
      edit: 'संपादित करें',
      downloadPdf: 'PDF डाउनलोड करें',
      downloadPng: 'PNG डाउनलोड करें',
      copyLink: 'लिंक कॉपी करें',
      signOut: 'लॉग आउट',
    },
  },
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
