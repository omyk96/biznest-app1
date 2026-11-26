import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  createEnquiryForBusiness,
  createPasswordUser,
  createProduct,
  createQuotation,
  createTestimonial,
  deleteEnquiry,
  deleteProduct,
  deleteQuotation,
  deleteTestimonial,
  findUserByEmail,
  getBusinessByUserId,
  getEnquiriesByBusinessId,
  getProductsByBusinessId,
  getPublicBusinessBySlug,
  getQuotationsByBusinessId,
  getTestimonialsByBusinessId,
  isSlugAvailable,
  updateEnquiryStatus,
  updateProduct,
  updateTestimonial,
  updateUserPreferences,
  upsertBusinessForUser,
} from './src/db/repository.ts';
import { ensureUrbanSalonDemoSeeded } from './src/db/seed.ts';
import {
  AuthRequest,
  createAppToken,
  hashPassword,
  requireAuth,
  verifyPassword,
} from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_STATUSES = new Set(['New', 'Contacted', 'Converted', 'Closed']);

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 2_000_000 ? trimmed : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeExternalUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeColor(color: unknown, fallback: string): string {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
    return color.trim().toUpperCase();
  }
  return fallback;
}

function computeCompletionPercent(biz: Awaited<ReturnType<typeof getBusinessByUserId>>, productCount: number): number {
  if (!biz) return 0;
  const checks = [
    Boolean(biz.name.trim()),
    Boolean(biz.category.trim()),
    Boolean(biz.description.trim() && biz.description.trim().length >= 15),
    Boolean(biz.phone.trim()),
    Boolean(biz.whatsapp.trim()),
    Boolean(biz.email.trim()),
    Boolean(biz.address.trim()),
    Boolean(biz.openingHours.trim()),
    Boolean(biz.logoUrl.trim() || biz.coverUrl.trim()),
    productCount > 0,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'biznest' });
  });

  // --- Auth Endpoints ---
  app.post('/api/auth/register', async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const businessName =
        typeof req.body?.businessName === 'string' ? req.body.businessName.trim() : '';

      if (!name || name.length < 2) {
        return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      if (!password || password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }

      const existing = await findUserByEmail(email);
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      }

      const passwordHash = await hashPassword(password);
      const user = await createPasswordUser(name, email, passwordHash);

      if (businessName) {
        const baseSlug = sanitizeSlug(businessName) || `biz-${user.id}`;
        const available = await isSlugAvailable(baseSlug);
        const slug = available ? baseSlug : `${baseSlug}-${user.id}`;
        await upsertBusinessForUser(user.id, {
          slug,
          name: businessName,
          category: 'Local Business',
          description: '',
          logoUrl: '',
          coverUrl: '',
          primaryColor: '#0F172A',
          accentColor: '#1D4ED8',
          phone: '',
          whatsapp: '',
          email,
          address: '',
          city: '',
          openingHours: 'Mon–Sat: 10:00 AM – 8:00 PM',
          instagramUrl: '',
          facebookUrl: '',
          websiteUrl: '',
          isPublished: true,
        });
      }

      const token = createAppToken(user);
      return res.status(201).json({
        token,
        user: {
          id: user.id,
          uid: user.uid,
          email: user.email,
          name: user.name,
          preferredLang: user.preferredLang,
        },
      });
    } catch (error: any) {
      console.error('Register error:', error);
      return res.status(500).json({ error: 'Could not complete registration. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const user = await findUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({
          error: 'Invalid email or password. If you signed up with Google, use Google Sign-In.',
        });
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = createAppToken(user);
      return res.json({
        token,
        user: {
          id: user.id,
          uid: user.uid,
          email: user.email,
          name: user.name,
          preferredLang: user.preferredLang,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    return res.json({ user: req.authUser });
  });

  app.patch('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : undefined;
      const preferredLang =
        req.body?.preferredLang === 'hi' || req.body?.preferredLang === 'en'
          ? req.body.preferredLang
          : undefined;
      const updated = await updateUserPreferences(req.authUser!.id, { name, preferredLang });
      if (!updated) return res.status(404).json({ error: 'Account not found.' });
      return res.json({
        user: {
          id: updated.id,
          uid: updated.uid,
          email: updated.email,
          name: updated.name,
          preferredLang: updated.preferredLang,
        },
      });
    } catch (error) {
      console.error('Update user error:', error);
      return res.status(500).json({ error: 'Failed to update profile preferences.' });
    }
  });

  // --- Protected Dashboard & Business Routes ---
  app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) {
        return res.json({
          user: req.authUser,
          business: null,
          products: [],
          quotations: [],
          enquiries: [],
          testimonials: [],
          stats: {
            completionPercent: 0,
            productsCount: 0,
            quotationsCount: 0,
            enquiriesCount: 0,
            newEnquiriesCount: 0,
          },
        });
      }

      const [bizProducts, bizQuotations, bizEnquiries, bizTestimonials] = await Promise.all([
        getProductsByBusinessId(business.id),
        getQuotationsByBusinessId(business.id),
        getEnquiriesByBusinessId(business.id),
        getTestimonialsByBusinessId(business.id),
      ]);

      return res.json({
        user: req.authUser,
        business,
        products: bizProducts,
        quotations: bizQuotations,
        enquiries: bizEnquiries,
        testimonials: bizTestimonials,
        stats: {
          completionPercent: computeCompletionPercent(business, bizProducts.length),
          productsCount: bizProducts.length,
          quotationsCount: bizQuotations.length,
          enquiriesCount: bizEnquiries.length,
          newEnquiriesCount: bizEnquiries.filter((e) => e.status === 'New').length,
        },
      });
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      return res.status(500).json({ error: 'Failed to load dashboard data.' });
    }
  });

  app.get('/api/business/check-slug', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rawSlug = typeof req.query.slug === 'string' ? req.query.slug : '';
      const slug = sanitizeSlug(rawSlug);
      if (!slug || slug.length < 3) {
        return res.json({ available: false, slug, reason: 'URL handle must be at least 3 characters.' });
      }
      if (slug === 'urban-salon') {
        return res.json({ available: false, slug, reason: 'Reserved for sample demo showcase.' });
      }
      const current = await getBusinessByUserId(req.authUser!.id);
      const available = await isSlugAvailable(slug, current?.id);
      return res.json({
        available,
        slug,
        reason: available ? '' : 'This business URL is already taken.',
      });
    } catch (error) {
      console.error('Check slug error:', error);
      return res.status(500).json({ error: 'Could not verify URL availability.' });
    }
  });

  app.put('/api/business', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length < 2) {
        return res.status(400).json({ error: 'Business name is required (at least 2 characters).' });
      }

      const existing = await getBusinessByUserId(req.authUser!.id);
      const rawSlug = typeof req.body?.slug === 'string' && req.body.slug.trim() ? req.body.slug : name;
      let slug = sanitizeSlug(rawSlug);
      if (!slug || slug.length < 3) {
        slug = `biz-${req.authUser!.id}`;
      }
      if (slug === 'urban-salon') {
        return res.status(400).json({ error: 'The URL "urban-salon" is reserved for the sample demo.' });
      }

      const available = await isSlugAvailable(slug, existing?.id);
      if (!available) {
        return res.status(409).json({ error: `The page link "/b/${slug}" is already in use. Choose another.` });
      }

      const business = await upsertBusinessForUser(req.authUser!.id, {
        slug,
        name,
        category: typeof req.body?.category === 'string' ? req.body.category.trim() || 'Local Business' : 'Local Business',
        description: typeof req.body?.description === 'string' ? req.body.description.trim() : '',
        logoUrl: sanitizeImageUrl(req.body?.logoUrl),
        coverUrl: sanitizeImageUrl(req.body?.coverUrl),
        primaryColor: sanitizeColor(req.body?.primaryColor, '#0F172A'),
        accentColor: sanitizeColor(req.body?.accentColor, '#1D4ED8'),
        phone: typeof req.body?.phone === 'string' ? req.body.phone.trim() : '',
        whatsapp: typeof req.body?.whatsapp === 'string' ? req.body.whatsapp.trim() : '',
        email: typeof req.body?.email === 'string' ? req.body.email.trim() : '',
        address: typeof req.body?.address === 'string' ? req.body.address.trim() : '',
        city: typeof req.body?.city === 'string' ? req.body.city.trim() : '',
        openingHours:
          typeof req.body?.openingHours === 'string' && req.body.openingHours.trim()
            ? req.body.openingHours.trim()
            : 'Mon–Sat: 10:00 AM – 8:00 PM',
        instagramUrl: sanitizeExternalUrl(req.body?.instagramUrl),
        facebookUrl: sanitizeExternalUrl(req.body?.facebookUrl),
        websiteUrl: sanitizeExternalUrl(req.body?.websiteUrl),
        isPublished: req.body?.isPublished !== false,
      });

      return res.json({ business });
    } catch (error) {
      console.error('Upsert business error:', error);
      return res.status(500).json({ error: 'Failed to save business website details.' });
    }
  });

  // --- Products & Services CRUD ---
  app.post('/api/products', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) {
        return res.status(400).json({ error: 'Please set up your Business Website details first.' });
      }
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const price = Number(req.body?.price);
      if (!name) return res.status(400).json({ error: 'Product or service name is required.' });
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ error: 'Please enter a valid price (0 or higher).' });
      }

      const product = await createProduct(business.id, {
        name,
        category: typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim() : 'Services',
        description: typeof req.body?.description === 'string' ? req.body.description.trim() : '',
        price,
        unit: typeof req.body?.unit === 'string' && req.body.unit.trim() ? req.body.unit.trim() : 'per unit',
        imageUrl: sanitizeImageUrl(req.body?.imageUrl),
        isAvailable: req.body?.isAvailable !== false,
      });

      return res.status(201).json({ product });
    } catch (error) {
      console.error('Create product error:', error);
      return res.status(500).json({ error: 'Failed to add product or service.' });
    }
  });

  app.put('/api/products/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: 'Invalid product ID.' });
      }

      const patch: Parameters<typeof updateProduct>[2] = {};
      if (typeof req.body?.name === 'string') {
        const name = req.body.name.trim();
        if (!name) return res.status(400).json({ error: 'Product name cannot be empty.' });
        patch.name = name;
      }
      if (typeof req.body?.category === 'string') patch.category = req.body.category.trim() || 'Services';
      if (typeof req.body?.description === 'string') patch.description = req.body.description.trim();
      if (req.body?.price !== undefined) {
        const price = Number(req.body.price);
        if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Invalid price.' });
        patch.price = price;
      }
      if (typeof req.body?.unit === 'string') patch.unit = req.body.unit.trim() || 'per unit';
      if (req.body?.imageUrl !== undefined) patch.imageUrl = sanitizeImageUrl(req.body.imageUrl);
      if (typeof req.body?.isAvailable === 'boolean') patch.isAvailable = req.body.isAvailable;

      const updated = await updateProduct(productId, business.id, patch);
      if (!updated) return res.status(404).json({ error: 'Product not found.' });
      return res.json({ product: updated });
    } catch (error) {
      console.error('Update product error:', error);
      return res.status(500).json({ error: 'Failed to update product.' });
    }
  });

  app.delete('/api/products/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: 'Invalid product ID.' });
      }
      const deleted = await deleteProduct(productId, business.id);
      if (!deleted) return res.status(404).json({ error: 'Product not found.' });
      return res.json({ deletedId: productId });
    } catch (error) {
      console.error('Delete product error:', error);
      return res.status(500).json({ error: 'Failed to delete product.' });
    }
  });

  // --- Quotations CRUD ---
  app.post('/api/quotations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) {
        return res.status(400).json({ error: 'Please save your Business Website details before creating quotations.' });
      }

      const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const customerContact =
        typeof req.body?.customerContact === 'string' ? req.body.customerContact.trim() : '';
      const quotationNumber =
        typeof req.body?.quotationNumber === 'string' ? req.body.quotationNumber.trim() : '';
      const quotationDate =
        typeof req.body?.quotationDate === 'string' ? req.body.quotationDate.trim() : '';

      if (!customerName || !customerContact || !quotationNumber || !quotationDate) {
        return res.status(400).json({
          error: 'Customer name, contact, quotation number, and date are required.',
        });
      }

      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
      const cleanItems = rawItems
        .map((item: any) => ({
          name: typeof item?.name === 'string' ? item.name.trim() : '',
          quantity: Number(item?.quantity),
          unitPrice: Number(item?.unitPrice),
        }))
        .filter((i: any) => i.name && Number.isFinite(i.quantity) && i.quantity > 0 && Number.isFinite(i.unitPrice) && i.unitPrice >= 0);

      if (cleanItems.length === 0) {
        return res.status(400).json({ error: 'Add at least one valid product or service line item.' });
      }

      const discountPercent = Math.min(100, Math.max(0, Number(req.body?.discountPercent) || 0));
      const gstPercent = Math.min(100, Math.max(0, Number(req.body?.gstPercent) || 0));

      const subtotal = cleanItems.reduce((sum: number, i: any) => sum + i.quantity * i.unitPrice, 0);
      const discountAmount = (subtotal * discountPercent) / 100;
      const taxableAmount = Math.max(0, subtotal - discountAmount);
      const gstAmount = (taxableAmount * gstPercent) / 100;
      const totalAmount = taxableAmount + gstAmount;

      const quotation = await createQuotation(business.id, {
        quotationNumber,
        quotationDate,
        customerName,
        customerContact,
        itemsJson: JSON.stringify(cleanItems),
        subtotal,
        discountPercent,
        discountAmount,
        gstPercent,
        gstAmount,
        totalAmount,
        notes: typeof req.body?.notes === 'string' ? req.body.notes.trim() : '',
        paymentTerms: typeof req.body?.paymentTerms === 'string' ? req.body.paymentTerms.trim() : '',
      });

      return res.status(201).json({ quotation });
    } catch (error) {
      console.error('Create quotation error:', error);
      return res.status(500).json({ error: 'Failed to save quotation.' });
    }
  });

  app.delete('/api/quotations/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const quotationId = Number(req.params.id);
      if (!Number.isInteger(quotationId) || quotationId <= 0) {
        return res.status(400).json({ error: 'Invalid quotation ID.' });
      }
      const deleted = await deleteQuotation(quotationId, business.id);
      if (!deleted) return res.status(404).json({ error: 'Quotation not found.' });
      return res.json({ deletedId: quotationId });
    } catch (error) {
      console.error('Delete quotation error:', error);
      return res.status(500).json({ error: 'Failed to delete quotation.' });
    }
  });

  // --- Customer Enquiries Management ---
  app.patch('/api/enquiries/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const enquiryId = Number(req.params.id);
      if (!Number.isInteger(enquiryId) || enquiryId <= 0) {
        return res.status(400).json({ error: 'Invalid enquiry ID.' });
      }
      const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
      if (!ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid status. Must be New, Contacted, Converted, or Closed.' });
      }

      const updated = await updateEnquiryStatus(enquiryId, business.id, status);
      if (!updated) return res.status(404).json({ error: 'Enquiry not found.' });
      return res.json({ enquiry: updated });
    } catch (error) {
      console.error('Update enquiry status error:', error);
      return res.status(500).json({ error: 'Failed to update enquiry status.' });
    }
  });

  app.delete('/api/enquiries/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const enquiryId = Number(req.params.id);
      if (!Number.isInteger(enquiryId) || enquiryId <= 0) {
        return res.status(400).json({ error: 'Invalid enquiry ID.' });
      }
      const deleted = await deleteEnquiry(enquiryId, business.id);
      if (!deleted) return res.status(404).json({ error: 'Enquiry not found.' });
      return res.json({ deletedId: enquiryId });
    } catch (error) {
      console.error('Delete enquiry error:', error);
      return res.status(500).json({ error: 'Failed to delete enquiry.' });
    }
  });

  // --- Testimonials CRUD ---
  app.post('/api/testimonials', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) {
        return res.status(400).json({ error: 'Please save your Business Website details first.' });
      }

      const customerName =
        typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const customerLocation =
        typeof req.body?.customerLocation === 'string' ? req.body.customerLocation.trim() : '';
      const reviewText =
        typeof req.body?.reviewText === 'string' ? req.body.reviewText.trim() : '';
      const rating = Math.round(Number(req.body?.rating));

      if (!customerName || customerName.length < 2) {
        return res.status(400).json({ error: 'Customer name is required (at least 2 characters).' });
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      }
      if (!reviewText || reviewText.length < 5) {
        return res.status(400).json({ error: 'Please enter a review message (at least 5 characters).' });
      }

      const testimonial = await createTestimonial(business.id, {
        customerName,
        customerLocation,
        rating,
        reviewText,
      });

      return res.status(201).json({ testimonial });
    } catch (error) {
      console.error('Create testimonial error:', error);
      return res.status(500).json({ error: 'Failed to save customer testimonial.' });
    }
  });

  app.put('/api/testimonials/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const testimonialId = Number(req.params.id);
      if (!Number.isInteger(testimonialId) || testimonialId <= 0) {
        return res.status(400).json({ error: 'Invalid testimonial ID.' });
      }

      const patch: Parameters<typeof updateTestimonial>[2] = {};
      if (typeof req.body?.customerName === 'string') {
        const customerName = req.body.customerName.trim();
        if (customerName.length < 2) {
          return res.status(400).json({ error: 'Customer name must be at least 2 characters.' });
        }
        patch.customerName = customerName;
      }
      if (typeof req.body?.customerLocation === 'string') {
        patch.customerLocation = req.body.customerLocation.trim();
      }
      if (req.body?.rating !== undefined) {
        const rating = Math.round(Number(req.body.rating));
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
        }
        patch.rating = rating;
      }
      if (typeof req.body?.reviewText === 'string') {
        const reviewText = req.body.reviewText.trim();
        if (reviewText.length < 5) {
          return res.status(400).json({ error: 'Review text must be at least 5 characters.' });
        }
        patch.reviewText = reviewText;
      }

      const updated = await updateTestimonial(testimonialId, business.id, patch);
      if (!updated) return res.status(404).json({ error: 'Testimonial not found.' });
      return res.json({ testimonial: updated });
    } catch (error) {
      console.error('Update testimonial error:', error);
      return res.status(500).json({ error: 'Failed to update testimonial.' });
    }
  });

  app.delete('/api/testimonials/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const business = await getBusinessByUserId(req.authUser!.id);
      if (!business) return res.status(404).json({ error: 'Business profile not found.' });
      const testimonialId = Number(req.params.id);
      if (!Number.isInteger(testimonialId) || testimonialId <= 0) {
        return res.status(400).json({ error: 'Invalid testimonial ID.' });
      }
      const deleted = await deleteTestimonial(testimonialId, business.id);
      if (!deleted) return res.status(404).json({ error: 'Testimonial not found.' });
      return res.json({ deletedId: testimonialId });
    } catch (error) {
      console.error('Delete testimonial error:', error);
      return res.status(500).json({ error: 'Failed to delete testimonial.' });
    }
  });

  // --- Public Business Storefront Routes (No Auth Required) ---
  app.get('/api/public/business/:slug', async (req, res) => {
    try {
      const slug = sanitizeSlug(req.params.slug || '');
      if (!slug) return res.status(404).json({ error: 'Business page not found.' });

      if (slug === 'urban-salon') {
        await ensureUrbanSalonDemoSeeded();
      }

      const data = await getPublicBusinessBySlug(slug);
      if (!data) {
        return res.status(404).json({ error: 'This business page does not exist or is currently offline.' });
      }

      const { userId: _omitUserId, ...publicBusiness } = data.business;
      return res.json({
        business: publicBusiness,
        products: data.products,
        testimonials: data.testimonials,
      });
    } catch (error) {
      console.error('Public business load error:', error);
      return res.status(500).json({ error: 'Failed to load business page.' });
    }
  });

  app.post('/api/public/business/:slug/enquiries', async (req, res) => {
    try {
      const slug = sanitizeSlug(req.params.slug || '');
      if (!slug) return res.status(404).json({ error: 'Business page not found.' });

      if (slug === 'urban-salon') {
        await ensureUrbanSalonDemoSeeded();
      }

      const data = await getPublicBusinessBySlug(slug);
      if (!data) {
        return res.status(404).json({ error: 'Business page not found.' });
      }

      const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim() : '';
      const productName = typeof req.body?.productName === 'string' ? req.body.productName.trim() : '';
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

      if (!customerName || customerName.length < 2) {
        return res.status(400).json({ error: 'Please enter your name.' });
      }
      if (!customerPhone || customerPhone.length < 7) {
        return res.status(400).json({ error: 'Please enter a valid contact phone or WhatsApp number.' });
      }
      if (!message || message.length < 4) {
        return res.status(400).json({ error: 'Please enter a brief enquiry message.' });
      }

      const enquiry = await createEnquiryForBusiness(data.business.id, {
        customerName,
        customerPhone,
        productName,
        message,
        isDemo: data.business.isDemo,
      });

      return res.status(201).json({ enquiry });
    } catch (error) {
      console.error('Public enquiry submit error:', error);
      return res.status(500).json({ error: 'Could not submit your enquiry. Please try again.' });
    }
  });

  // --- Vite / Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BizNest server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
