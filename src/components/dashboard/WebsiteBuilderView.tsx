import React, { useEffect, useState } from 'react';
import { Check, Edit2, ExternalLink, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { ImageWithFallback } from '../../components/ImageWithFallback.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useRouter } from '../../lib/router.tsx';
import { Business, Testimonial } from '../../types/biznest.ts';
import { compressImageFile } from '../../utils/imageUpload.ts';

const CATEGORIES = [
  'Retail Shop & Kirana',
  'Hair & Beauty Salon',
  'Restaurant & Cafe',
  'Gym & Fitness Studio',
  'Freelancer & Consultant',
  'Home & Repair Services',
  'Clinic & Healthcare',
  'Coaching & Education',
  'Local Business',
];

const COLOR_PRESETS = [
  { name: 'Deep Navy & Royal Blue', primary: '#0F172A', accent: '#1D4ED8' },
  { name: 'Forest & Emerald', primary: '#064E3B', accent: '#15803D' },
  { name: 'Charcoal & Indigo', primary: '#1E293B', accent: '#4338CA' },
  { name: 'Espresso & Amber', primary: '#292524', accent: '#B45309' },
];

export function WebsiteBuilderView({
  business,
  testimonials,
  userEmail,
  onSaved,
}: {
  business: Business | null;
  testimonials: Testimonial[];
  userEmail: string;
  onSaved: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const { navigate } = useRouter();

  const [name, setName] = useState(business?.name || '');
  const [slug, setSlug] = useState(business?.slug || '');
  const [category, setCategory] = useState(business?.category || 'Local Business');
  const [description, setDescription] = useState(business?.description || '');
  const [logoUrl, setLogoUrl] = useState(business?.logoUrl || '');
  const [coverUrl, setCoverUrl] = useState(business?.coverUrl || '');
  const [primaryColor, setPrimaryColor] = useState(business?.primaryColor || '#0F172A');
  const [accentColor, setAccentColor] = useState(business?.accentColor || '#1D4ED8');
  const [phone, setPhone] = useState(business?.phone || '');
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp || '');
  const [email, setEmail] = useState(business?.email || userEmail || '');
  const [address, setAddress] = useState(business?.address || '');
  const [city, setCity] = useState(business?.city || '');
  const [openingHours, setOpeningHours] = useState(
    business?.openingHours || 'Mon–Sat: 10:00 AM – 8:00 PM'
  );
  const [instagramUrl, setInstagramUrl] = useState(business?.instagramUrl || '');
  const [facebookUrl, setFacebookUrl] = useState(business?.facebookUrl || '');
  const [websiteUrl, setWebsiteUrl] = useState(business?.websiteUrl || '');
  const [isPublished, setIsPublished] = useState(business?.isPublished ?? true);

  const [slugStatus, setSlugStatus] = useState<{ checking: boolean; msg: string; ok: boolean }>({
    checking: false,
    msg: '',
    ok: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Testimonials manager state
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Testimonial | null>(null);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerLocation, setReviewerLocation] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (business) {
      setName(business.name);
      setSlug(business.slug);
      setCategory(business.category);
      setDescription(business.description);
      setLogoUrl(business.logoUrl);
      setCoverUrl(business.coverUrl);
      setPrimaryColor(business.primaryColor);
      setAccentColor(business.accentColor);
      setPhone(business.phone);
      setWhatsapp(business.whatsapp);
      setEmail(business.email);
      setAddress(business.address);
      setCity(business.city);
      setOpeningHours(business.openingHours);
      setInstagramUrl(business.instagramUrl);
      setFacebookUrl(business.facebookUrl);
      setWebsiteUrl(business.websiteUrl);
      setIsPublished(business.isPublished);
    }
  }, [business]);

  const handleSlugCheck = async (val: string) => {
    const clean = val
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+/, '');
    setSlug(clean);
    if (clean.length < 3) {
      setSlugStatus({ checking: false, msg: 'Use at least 3 letters/numbers', ok: false });
      return;
    }
    setSlugStatus({ checking: true, msg: 'Checking availability...', ok: true });
    try {
      const res = await authFetch(`/api/business/check-slug?slug=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setSlugStatus({
        checking: false,
        msg: data.available ? 'Available' : data.reason || 'Unavailable',
        ok: Boolean(data.available),
      });
    } catch {
      setSlugStatus({ checking: false, msg: '', ok: true });
    }
  };

  const handleImageSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    maxWidth: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file, maxWidth, 0.82);
      setter(compressed);
    } catch (err: any) {
      setError(err.message || 'Could not process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice(false);
    if (name.trim().length < 2) {
      setError('Please enter your business name.');
      return;
    }

    setSaving(true);
    try {
      const res = await authFetch('/api/business', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          category,
          description: description.trim(),
          logoUrl,
          coverUrl,
          primaryColor,
          accentColor,
          phone: phone.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          email: email.trim(),
          address: address.trim(),
          city: city.trim(),
          openingHours: openingHours.trim(),
          instagramUrl: instagramUrl.trim(),
          facebookUrl: facebookUrl.trim(),
          websiteUrl: websiteUrl.trim(),
          isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save website settings.');
      await onSaved();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Could not save business profile.');
    } finally {
      setSaving(false);
    }
  };

  const openAddReview = () => {
    setEditingReview(null);
    setReviewerName('');
    setReviewerLocation('');
    setReviewRating(5);
    setReviewText('');
    setReviewError('');
    setReviewFormOpen(true);
  };

  const openEditReview = (t: Testimonial) => {
    setEditingReview(t);
    setReviewerName(t.customerName);
    setReviewerLocation(t.customerLocation || '');
    setReviewRating(t.rating);
    setReviewText(t.reviewText);
    setReviewError('');
    setReviewFormOpen(true);
  };

  const handleSaveReview = async () => {
    setReviewError('');
    if (reviewerName.trim().length < 2) {
      setReviewError('Customer name must be at least 2 characters.');
      return;
    }
    if (reviewText.trim().length < 5) {
      setReviewError('Please enter a review of at least 5 characters.');
      return;
    }

    setReviewSaving(true);
    try {
      const endpoint = editingReview
        ? `/api/testimonials/${editingReview.id}`
        : '/api/testimonials';
      const method = editingReview ? 'PUT' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify({
          customerName: reviewerName.trim(),
          customerLocation: reviewerLocation.trim(),
          rating: reviewRating,
          reviewText: reviewText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save testimonial.');
      setReviewFormOpen(false);
      await onSaved();
    } catch (err: any) {
      setReviewError(err.message || 'Failed to save testimonial.');
    } finally {
      setReviewSaving(false);
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      await authFetch(`/api/testimonials/${id}`, { method: 'DELETE' });
      await onSaved();
    } catch {
      // handled cleanly on refresh
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Business Website</h1>
          <p className="text-sm text-slate-600 mt-1">
            Customize your mini-website details, branding colours, and public page link.
          </p>
        </div>
        {business?.slug && (
          <button
            type="button"
            onClick={() => navigate(`/b/${business.slug}`)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Open Public Website
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4" />
          Your business website details have been saved and updated.
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          {/* Core Identity */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Business Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!business?.slug && !slug) {
                      const auto = e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '');
                      setSlug(auto);
                    }
                  }}
                  placeholder="e.g. Sharma Electronics"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Custom Public Page URL
              </label>
              <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
                <span
                  className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-xs font-mono-tabular text-slate-500 max-w-[180px] truncate shrink-0"
                  title={`${window.location.host}/b/`}
                >
                  {window.location.host}/b/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => handleSlugCheck(e.target.value)}
                  placeholder="your-business-name"
                  className="flex-1 px-3 py-2.5 text-sm font-mono-tabular focus:outline-none"
                />
              </div>
              {slugStatus.msg && (
                <p
                  className={`text-xs mt-1.5 ${
                    slugStatus.ok ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {slugStatus.msg}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you sell, specialties, and why local customers trust your business..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Contact & Hours */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Contact, Location & Hours</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  WhatsApp Number (for customer enquiries)
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Business Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@yourshop.in"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="Mon–Sat: 10:00 AM – 8:00 PM"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Street Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Shop 14, MG Road Market"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  City & State
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Pune, Maharashtra"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Media & Socials */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">Logo, Cover Image & Social Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Business Logo
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                    {logoUrl ? (
                      <ImageWithFallback
                        src={logoUrl}
                        alt="Logo preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold text-slate-400">Logo</span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageSelect(e, setLogoUrl, 400)}
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="block text-xs text-red-600 hover:underline"
                      >
                        Remove logo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Cover Banner Image
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                    <ImageWithFallback
                      src={coverUrl}
                      alt="Cover preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Cover
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageSelect(e, setCoverUrl, 1200)}
                      />
                    </label>
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => setCoverUrl('')}
                        className="block text-xs text-red-600 hover:underline"
                      >
                        Remove cover
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Instagram Link
                </label>
                <input
                  type="text"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="instagram.com/yourshop"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Facebook Link
                </label>
                <input
                  type="text"
                  value={facebookUrl}
                  onChange={(e) => setFacebookUrl(e.target.value)}
                  placeholder="facebook.com/yourshop"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  External Website
                </label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="yourshop.in"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Testimonials Section */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Customer Testimonials</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Showcase verified customer reviews and star ratings on your public website.
                </p>
              </div>
              {business && !reviewFormOpen && (
                <button
                  type="button"
                  onClick={openAddReview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Testimonial
                </button>
              )}
            </div>

            {!business ? (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-600">
                Save your Business Profile first using the &ldquo;Save &amp; Publish Changes&rdquo;
                button, then add customer testimonials here.
              </div>
            ) : (
              <>
                {reviewFormOpen && (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        {editingReview ? 'Edit Customer Review' : 'Add Customer Review'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setReviewFormOpen(false)}
                        className="p-1 text-slate-400 hover:text-slate-700"
                        aria-label="Close review form"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {reviewError && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                        {reviewError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Customer Name *
                        </label>
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          placeholder="e.g. Anjali Kulkarni"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          City or Role (Optional)
                        </label>
                        <input
                          type="text"
                          value={reviewerLocation}
                          onChange={(e) => setReviewerLocation(e.target.value)}
                          placeholder="e.g. Indiranagar · Regular Client"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Rating ({reviewRating} / 5)
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setReviewRating(starVal)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                            aria-label={`Rate ${starVal} out of 5 stars`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= reviewRating
                                  ? 'fill-[#D97706] text-[#D97706]'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Customer Review *
                      </label>
                      <textarea
                        rows={3}
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Share what the customer appreciated about your product or service..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewFormOpen(false)}
                        className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={reviewSaving}
                        onClick={handleSaveReview}
                        className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
                      >
                        {reviewSaving
                          ? 'Saving...'
                          : editingReview
                          ? 'Update Review'
                          : 'Save Review'}
                      </button>
                    </div>
                  </div>
                )}

                {testimonials.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No testimonials added yet. Add 2–3 reviews from happy customers to build trust
                    with new visitors.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {testimonials.map((t) => (
                      <div
                        key={t.id}
                        className="py-3.5 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= t.rating
                                      ? 'fill-[#D97706] text-[#D97706]'
                                      : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </span>
                            <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                              {t.rating} / 5
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="text-sm font-bold text-slate-900">
                              {t.customerName}
                            </span>
                            {t.customerLocation && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-xs text-slate-500">
                                  {t.customerLocation}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 leading-relaxed">{t.reviewText}</p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditReview(t)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                            aria-label={`Edit review by ${t.customerName}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(t.id)}
                            className="p-1.5 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                            aria-label={`Delete review by ${t.customerName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right column: Brand Colors, Visibility & Live Preview */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">Brand Colours & Visibility</h2>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">Curated Palettes</p>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setPrimaryColor(preset.primary);
                      setAccentColor(preset.accent);
                    }}
                    className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-left"
                  >
                    <span className="flex shrink-0">
                      <span
                        className="w-4 h-4 rounded-l"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="w-4 h-4 rounded-r"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </span>
                    <span className="text-xs text-slate-700 truncate">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Primary Colour
                </label>
                <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-2.5 py-1.5">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="text-xs font-mono-tabular text-slate-700">{primaryColor}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Accent Colour
                </label>
                <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-2.5 py-1.5">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="text-xs font-mono-tabular text-slate-700">{accentColor}</span>
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900">Publish Website Publicly</p>
                <p className="text-xs text-slate-500">
                  Customers can view your page without logging in.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8]"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving Website...' : 'Save & Publish Changes'}
            </button>
          </div>

          {/* Live Mini Preview Card */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              Live Card Preview
            </div>
            <div
              className="h-24 relative"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, ${accentColor} 100%)`,
              }}
            >
              {coverUrl && (
                <ImageWithFallback
                  src={coverUrl}
                  alt="Cover"
                  className="w-full h-full object-cover opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-[11px] text-slate-200">{category}</p>
                <p className="text-base font-bold truncate">{name || 'Your Business Name'}</p>
              </div>
            </div>
            <div className="p-4 space-y-2.5">
              <p className="text-xs text-slate-600 line-clamp-2">
                {description || 'Your business description will appear here for local customers.'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <span
                  className="px-3 py-1.5 rounded text-xs font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Send Enquiry
                </span>
                <span className="px-3 py-1.5 rounded text-xs font-semibold text-white bg-[#15803D]">
                  WhatsApp
                </span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
