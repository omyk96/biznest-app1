import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
  Star,
} from 'lucide-react';
import { BizNestLogo } from '../components/BizNestLogo.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { formatINR } from '../lib/i18n.ts';
import { useRouter } from '../lib/router.tsx';
import { Business, Product, Testimonial } from '../types/biznest.ts';
import {
  buildGeneralBusinessWhatsAppMessage,
  buildProductWhatsAppMessage,
  buildWhatsAppLink,
} from '../utils/whatsapp.ts';

export function PublicBusinessPage({ slug }: { slug: string }) {
  const { navigate, search } = useRouter();
  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Enquiry form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetch(`/api/public/business/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Business page not found.');
        return data;
      })
      .then((data) => {
        if (!active) return;
        const loadedProducts: Product[] = data.products || [];
        setBusiness(data.business);
        setProducts(loadedProducts);
        setTestimonials(data.testimonials || []);

        const params = new URLSearchParams(search);
        const itemParam = params.get('item');
        if (itemParam) {
          const matched = loadedProducts.find(
            (p) => p.name.toLowerCase() === itemParam.toLowerCase()
          );
          if (matched) {
            setSearchQuery(matched.name);
            setSelectedProduct(matched.name);
            setMessage(`I would like more details about "${matched.name}".`);
          } else {
            setSearchQuery(itemParam);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load this business page.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, search]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const handleEnquireClick = (productName: string) => {
    setSelectedProduct(productName);
    setMessage(`I would like more details about "${productName}".`);
    setSubmitSuccess(false);
    const el = document.getElementById('enquiry-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (customerName.trim().length < 2) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setSubmitError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (message.trim().length < 4) {
      setSubmitError('Please write a brief enquiry message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/business/${encodeURIComponent(slug)}/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          productName: selectedProduct,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit enquiry.');
      setSubmitSuccess(true);
      setCustomerName('');
      setCustomerPhone('');
      setSelectedProduct('');
      setMessage('');
    } catch (err: any) {
      setSubmitError(err.message || 'Could not submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-10 w-72 rounded-lg bg-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
            <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
            <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Business Page Unavailable</h1>
          <p className="text-sm text-slate-600 mb-6">
            {error || 'We could not find a published business page at this link.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to BizNest
          </button>
        </div>
      </div>
    );
  }

  const primaryColor = business.primaryColor || '#0F172A';
  const accentColor = business.accentColor || '#1D4ED8';
  const generalWaUrl = buildWhatsAppLink(
    business.whatsapp || business.phone,
    buildGeneralBusinessWhatsAppMessage(business.name)
  );
  const initials = business.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {business.isDemo && (
        <div className="bg-[#0F172A] text-slate-100 text-xs sm:text-sm py-2.5 px-4 border-b border-slate-800">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong className="font-semibold text-white">Sample Demo Storefront</strong> · Clearly
              labelled demonstration profile showing how a BizNest mini-website works.
            </span>
            <button
              onClick={() => navigate('/register')}
              className="text-xs font-semibold text-blue-300 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Create Your Own Free Page
            </button>
          </div>
        </div>
      )}

      {/* Top minimal navigation */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <BizNestLogo size="sm" />
          </button>

          <div className="flex items-center gap-3 shrink-0">
            {business.phone && (
              <a
                href={`tel:${business.phone}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Now
              </a>
            )}
            {generalWaUrl && (
              <a
                href={generalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Us
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Hero Cover + Business Header */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="relative h-56 sm:h-72 bg-slate-900 overflow-hidden">
            {business.coverUrl ? (
              <ImageWithFallback
                src={business.coverUrl}
                alt={`${business.name} storefront`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full"
                style={{
                  background: `linear-gradient(135deg, ${primaryColor} 0%, ${accentColor} 100%)`,
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {business.logoUrl ? (
                    <ImageWithFallback
                      src={business.logoUrl}
                      alt={`${business.name} logo`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span
                      className="text-xl sm:text-2xl font-display font-bold"
                      style={{ color: primaryColor }}
                    >
                      {initials || 'BN'}
                    </span>
                  )}
                </div>
                <div className="text-white">
                  <p className="text-xs sm:text-sm text-slate-200 font-medium">
                    {[business.category, business.city].filter(Boolean).join(' · ')}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                    {business.name}
                  </h1>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-5">
              {business.description && (
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 mb-2">About Us</h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                    {business.description}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {generalWaUrl && (
                  <a
                    href={generalWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enquire on WhatsApp
                  </a>
                )}
                <button
                  onClick={() => {
                    const el = document.getElementById('enquiry-form');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  Send Enquiry
                </button>
              </div>
            </div>

            <div className="border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-8 space-y-3.5 text-sm">
              <h2 className="font-semibold text-slate-900">Contact & Hours</h2>
              {business.openingHours && (
                <div className="flex items-start gap-2.5 text-slate-600">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{business.openingHours}</span>
                </div>
              )}
              {business.address && (
                <div className="flex items-start gap-2.5 text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {[business.address, business.city].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
              {business.phone && (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`tel:${business.phone}`} className="hover:text-slate-900 font-medium">
                    {business.phone}
                  </a>
                </div>
              )}
              {business.email && (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`mailto:${business.email}`} className="hover:text-slate-900 truncate">
                    {business.email}
                  </a>
                </div>
              )}

              {(business.instagramUrl || business.facebookUrl || business.websiteUrl) && (
                <div className="pt-2 flex flex-wrap gap-3 text-xs font-medium">
                  {business.instagramUrl && (
                    <a
                      href={business.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-700 underline underline-offset-4"
                    >
                      Instagram <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {business.facebookUrl && (
                    <a
                      href={business.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-700 underline underline-offset-4"
                    >
                      Facebook <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {business.websiteUrl && (
                    <a
                      href={business.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-700 underline underline-offset-4"
                    >
                      Website <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Products & Services Catalogue */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Products & Services
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Browse offerings and tap any item to enquire directly on WhatsApp.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search services or products..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-600">
                {products.length === 0
                  ? 'No products or services have been added yet.'
                  : 'No matching items found for your search filter.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((item) => {
                const productWa = buildWhatsAppLink(
                  business.whatsapp || business.phone,
                  buildProductWhatsAppMessage(business.name, item.name, formatINR(item.price))
                );
                return (
                  <article
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                        <ImageWithFallback
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackLabel={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="truncate">{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium shrink-0 ${
                              item.isAvailable ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {item.isAvailable ? 'Available' : 'Currently Unavailable'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-lg font-bold text-slate-900 tabular-nums">
                          {formatINR(item.price)}
                        </span>
                        <span className="text-xs text-slate-500">{item.unit}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {productWa && item.isAvailable && (
                          <a
                            href={productWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        )}
                        <button
                          onClick={() => handleEnquireClick(item.name)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Enquire
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Customer Testimonials */}
        {testimonials.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Customer Testimonials
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  What customers say about {business.name}.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Star className="w-4 h-4 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                <span className="font-bold font-mono-tabular text-slate-900">
                  {(
                    testimonials.reduce((sum, t) => sum + t.rating, 0) / testimonials.length
                  ).toFixed(1)}{' '}
                  / 5
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-slate-500 tabular-nums">
                  {testimonials.length} {testimonials.length === 1 ? 'review' : 'reviews'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <article
                  key={t.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= t.rating
                                ? 'fill-[#D97706] text-[#D97706]'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="text-xs font-mono-tabular font-semibold text-slate-600">
                        {t.rating} / 5
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      &ldquo;{t.reviewText}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <span className="font-bold text-slate-900 text-sm block">
                      {t.customerName}
                    </span>
                    {t.customerLocation && <span className="mt-0.5 block">{t.customerLocation}</span>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Customer Enquiry Form */}
        <section
          id="enquiry-form"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
        >
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold text-slate-900">Send a Customer Enquiry</h2>
            <p className="text-sm text-slate-600 mt-1 mb-6">
              Leave your contact details and requirement. {business.name} will get back to you
              shortly.
            </p>

            {submitSuccess ? (
              <div className="border border-emerald-200 bg-emerald-50 rounded-xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Enquiry sent to {business.name}</span>
                </div>
                <p className="text-sm text-emerald-700">
                  Your message has been saved in the business owner&apos;s inbox.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => setSubmitSuccess(false)}
                    className="px-4 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/50 transition-colors"
                  >
                    Send Another Enquiry
                  </button>
                  {generalWaUrl && (
                    <a
                      href={generalWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Also Chat on WhatsApp
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                {submitError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                </div>

                {products.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Product or Service (Optional)
                    </label>
                    <select
                      value={selectedProduct}
                      onChange={(e) => setSelectedProduct(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      <option value="">General Enquiry</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} ({formatINR(p.price)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Message / Requirement
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your preferred timing, quantity, or question..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Submit Enquiry'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {business.name} · Powered by{' '}
            <button
              onClick={() => navigate('/')}
              className="font-semibold text-slate-800 hover:underline"
            >
              BizNest
            </button>
          </span>
          <span>Your Business. Your Digital Presence.</span>
        </div>
      </footer>
    </div>
  );
}
