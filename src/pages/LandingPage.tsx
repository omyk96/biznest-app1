import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  FileText,
  Globe,
  Inbox,
  Menu,
  MessageCircle,
  QrCode,
  ShoppingBag,
  X,
} from 'lucide-react';
import { BizNestLogo } from '../components/BizNestLogo.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../lib/router.tsx';

const FAQS = [
  {
    q: 'Do I need any technical or coding skills to use BizNest?',
    a: 'No. If you can fill out a simple form on your phone or computer, you can launch your business mini-website, upload product prices, generate QR codes, and download GST quotations in under ten minutes.',
  },
  {
    q: 'How does the WhatsApp enquiry button work without WhatsApp Business API?',
    a: 'BizNest uses official WhatsApp click-to-chat links. When a customer taps "Enquire on WhatsApp" on your page or on a specific product, WhatsApp opens directly on their phone with a pre-filled message containing your business or product name.',
  },
  {
    q: 'Can I print QR codes for my shop counter or visiting cards?',
    a: 'Yes. You can generate separate QR codes for your full mini-website, individual products, or direct WhatsApp chat, download them as crisp PNG images, or print a ready-to-frame counter standee layout.',
  },
  {
    q: 'Are quotations formatted with GST and Indian Rupees?',
    a: 'Yes. The Quotation Generator calculates subtotals, percentage discounts, GST (0%, 5%, 12%, 18%, or 28%), and final totals in INR (₹), and exports a clean PDF branded with your business logo and contact details.',
  },
  {
    q: 'Is my business data private from other users?',
    a: 'Yes. Every account has an isolated business workspace protected by authenticated API access. Only the public storefront page you choose to publish is visible to your customers.',
  },
];

export function LandingPage() {
  const { navigate } = useRouter();
  const { user } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryDestination = user ? '/dashboard' : '/register';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A]">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button onClick={() => navigate('/')} className="focus:outline-none">
            <BizNestLogo />
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                navigate('#features');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                navigate('#how-it-works');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#demo-preview"
              onClick={(e) => {
                e.preventDefault();
                navigate('#demo-preview');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Live Demo
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                navigate('#faq');
              }}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
            <button
              onClick={() => navigate(user ? '/dashboard' : '/login')}
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Dashboard' : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => navigate(primaryDestination)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Create Free Page'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('#features');
                }}
                className="text-left py-1.5"
              >
                Features
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('#how-it-works');
                }}
                className="text-left py-1.5"
              >
                How It Works
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/b/urban-salon');
                }}
                className="text-left py-1.5"
              >
                View Sample Storefront
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(user ? '/dashboard' : '/login');
                }}
                className="text-left py-1.5"
              >
                {user ? 'Dashboard' : 'Sign In'}
              </button>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(primaryDestination);
              }}
              className="w-full py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold"
            >
              {user ? 'Open Dashboard' : 'Create Your Free Business Page'}
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-semibold text-[#1D4ED8] tracking-tight">
              Built for Indian Local Businesses · Shops · Salons · Clinics · Consultants
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[#0F172A] leading-[1.08] [text-wrap:balance]">
              Your Business Deserves to Be Online.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Launch a clean mini-website, showcase your products and services, turn visitors into
              WhatsApp enquiries, print counter QR codes, and send GST-ready PDF quotations — without
              hiring a developer.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate(primaryDestination)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Create Your Free Business Page
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('#features')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Explore Features
              </button>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Free starter workspace · Ready in under 10 minutes · Works smoothly on mobile
            </p>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <ImageWithFallback
                src="/src/assets/images/hero_biznest_workspace_1795536948991.jpg"
                alt="Local Indian boutique and studio counter running BizNest digital storefront"
                className="w-full h-full min-h-[300px] lg:min-h-[420px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase (Asymmetric Bento Grid) */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-2xl mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Everything a local business needs to sell and respond faster
          </h2>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            No complex plugins or website builders. Six focused tools built specifically for shop
            owners, salons, gyms, restaurants, and service professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#1D4ED8]">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                01. Custom Mini-Website with Shareable Link
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Publish your dedicated storefront at a clean address like{' '}
                <span className="font-mono-tabular text-slate-800 font-medium">
                  /b/your-business
                </span>{' '}
                with your logo, brand colours, cover photo, opening hours, address, and social links.
              </p>
            </div>
            <div className="pt-6 text-xs font-medium text-slate-500">
              Mobile-first layout · Zero coding required
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-[#15803D]">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">02. Instant WhatsApp Enquiries</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Customers tap once to chat on WhatsApp with a pre-filled message naming the exact
              service or product they want. No paid WhatsApp API needed.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-[#0F172A]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">03. Products & Services Catalogue</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Upload photos, set prices in INR, group items by category, and toggle availability in
              one tap whenever stock or slots change.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-center text-[#1D4ED8]">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">04. Print-Ready QR Codes</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Download crisp PNG QR codes for your shop counter, menu, or brochure — pointing to
              your website, individual products, or WhatsApp chat.
            </p>
          </div>

          <div className="bg-[#0F172A] text-white rounded-2xl p-7 space-y-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center text-blue-300">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">05. GST Quotation PDFs</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Build itemised quotes with discounts and GST percentages, calculate totals
              automatically, and download branded PDFs for clients.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section id="how-it-works" className="bg-[#F8FAFC] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Go live in three straightforward steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8]">
                Step 01
              </span>
              <h3 className="text-lg font-bold text-slate-900">Set up your business profile</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Enter your business name, WhatsApp number, opening hours, address, and upload your
                logo or storefront photo.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8]">
                Step 02
              </span>
              <h3 className="text-lg font-bold text-slate-900">Add products & print QR code</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                List your products or services with prices. Download your counter QR code or share
                your custom link on WhatsApp and Instagram.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8]">
                Step 03
              </span>
              <h3 className="text-lg font-bold text-slate-900">Convert enquiries into quotes</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Track incoming customer requests inside your inbox, reply directly on WhatsApp, and
                send crisp GST quotation PDFs in seconds.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Example Business Website Preview */}
      <section id="demo-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide uppercase">
              Live Sample Storefront
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              See how &ldquo;The Urban Salon&rdquo; looks on BizNest
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Explore a complete sample storefront built with BizNest — featuring service cards,
              category filters, INR pricing, pre-filled WhatsApp enquiries, and a live customer
              contact form.
            </p>
            <div className="space-y-2 text-sm text-slate-700 pt-1">
              <p>Sample URL: <span className="font-mono-tabular font-medium text-slate-900">/b/urban-salon</span></p>
              <p>Included services: 6 salon & grooming packages with photos</p>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                onClick={() => navigate('/b/urban-salon')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Open Live Demo Page
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate(primaryDestination)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Build Yours Free
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono-tabular truncate">
                  {window.location.host}/b/urban-salon
                </span>
                <span>Sample Demo Preview</span>
              </div>
              <div className="relative h-52 sm:h-64 overflow-hidden bg-slate-900">
                <ImageWithFallback
                  src="/src/assets/images/urban_salon_cover_1795536950483.jpg"
                  alt="The Urban Salon sample storefront preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-200">Hair & Beauty Salon · Bengaluru</p>
                    <p className="text-xl font-bold">The Urban Salon</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold whitespace-nowrap">
                    WhatsApp Us
                  </span>
                </div>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F8FAFC]">
                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="/src/assets/images/salon_haircut_service_1795536949992.jpg"
                      alt="Signature Haircut"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Signature Haircut & Blow-Dry
                  </p>
                  <p className="text-xs font-semibold text-slate-700 tabular-nums">₹850</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="/src/assets/images/salon_spa_treatment_1795536950238.jpg"
                      alt="Keratin Scalp Spa"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Keratin & Botanical Scalp Spa
                  </p>
                  <p className="text-xs font-semibold text-slate-700 tabular-nums">₹2,400</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="/src/assets/images/salon_bridal_package_1795536951632.jpg"
                      alt="Bridal Package"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Bridal Lounge Package
                  </p>
                  <p className="text-xs font-semibold text-slate-700 tabular-nums">₹14,500</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-[#F8FAFC] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <Inbox className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className="text-base font-bold text-slate-900">Never miss a customer lead</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every enquiry from your page is stored safely with status tracking (New, Contacted,
                Converted, Closed) so follow-ups stay organised.
              </p>
            </div>
            <div className="space-y-2">
              <FileText className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className="text-base font-bold text-slate-900">Look established from day one</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Share clean digital catalogues and professional GST PDF estimates instead of
                forwarding scattered photos and plain-text totals.
              </p>
            </div>
            <div className="space-y-2">
              <QrCode className="w-5 h-5 text-[#1D4ED8]" />
              <h3 className="text-base font-bold text-slate-900">Connect offline to online</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Place your BizNest QR code at your billing desk or packaging so walk-in customers can
                save your catalogue and message you anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-8">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-base font-semibold text-slate-900">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F172A] text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <BizNestLogo light />
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Your Business. Your Digital Presence. Built to help local Indian businesses launch
              their online storefront, WhatsApp enquiry desk, and quotation workflow.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Platform</p>
            <div className="flex flex-col space-y-1.5 text-slate-400">
              <button onClick={() => navigate('#features')} className="text-left hover:text-white">
                Features
              </button>
              <button
                onClick={() => navigate('/b/urban-salon')}
                className="text-left hover:text-white"
              >
                Sample Storefront
              </button>
              <button onClick={() => navigate('/register')} className="text-left hover:text-white">
                Create Free Account
              </button>
              <button onClick={() => navigate('/login')} className="text-left hover:text-white">
                Sign In
              </button>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white">Support</p>
            <p className="text-slate-400">support@biznest.in</p>
            <p className="text-slate-400">Bengaluru · Mumbai · Delhi NCR</p>
          </div>
        </div>
        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} BizNest Digital Assistant. All rights reserved.</span>
            <span>English · Architecture ready for regional languages</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
