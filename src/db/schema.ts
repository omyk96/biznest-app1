import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default(''),
  passwordHash: text('password_hash'),
  preferredLang: text('preferred_lang').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const businesses = pgTable('businesses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Local Business'),
  description: text('description').notNull().default(''),
  logoUrl: text('logo_url').notNull().default(''),
  coverUrl: text('cover_url').notNull().default(''),
  primaryColor: text('primary_color').notNull().default('#0F172A'),
  accentColor: text('accent_color').notNull().default('#1D4ED8'),
  phone: text('phone').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  email: text('email').notNull().default(''),
  address: text('address').notNull().default(''),
  city: text('city').notNull().default(''),
  openingHours: text('opening_hours').notNull().default('Mon–Sat: 10:00 AM – 8:00 PM'),
  instagramUrl: text('instagram_url').notNull().default(''),
  facebookUrl: text('facebook_url').notNull().default(''),
  websiteUrl: text('website_url').notNull().default(''),
  isPublished: boolean('is_published').notNull().default(true),
  isDemo: boolean('is_demo').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Services'),
  description: text('description').notNull().default(''),
  price: doublePrecision('price').notNull().default(0),
  unit: text('unit').notNull().default('per service'),
  imageUrl: text('image_url').notNull().default(''),
  isAvailable: boolean('is_available').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quotations = pgTable('quotations', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  quotationNumber: text('quotation_number').notNull(),
  quotationDate: text('quotation_date').notNull(),
  customerName: text('customer_name').notNull(),
  customerContact: text('customer_contact').notNull(),
  itemsJson: text('items_json').notNull(),
  subtotal: doublePrecision('subtotal').notNull().default(0),
  discountPercent: doublePrecision('discount_percent').notNull().default(0),
  discountAmount: doublePrecision('discount_amount').notNull().default(0),
  gstPercent: doublePrecision('gst_percent').notNull().default(18),
  gstAmount: doublePrecision('gst_amount').notNull().default(0),
  totalAmount: doublePrecision('total_amount').notNull().default(0),
  notes: text('notes').notNull().default(''),
  paymentTerms: text('payment_terms').notNull().default('50% advance, balance on completion'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  productName: text('product_name').notNull().default(''),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerLocation: text('customer_location').notNull().default(''),
  rating: integer('rating').notNull().default(5),
  reviewText: text('review_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  businesses: many(businesses),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  owner: one(users, {
    fields: [businesses.userId],
    references: [users.id],
  }),
  products: many(products),
  quotations: many(quotations),
  enquiries: many(enquiries),
  testimonials: many(testimonials),
}));

export const productsRelations = relations(products, ({ one }) => ({
  business: one(businesses, {
    fields: [products.businessId],
    references: [businesses.id],
  }),
}));

export const quotationsRelations = relations(quotations, ({ one }) => ({
  business: one(businesses, {
    fields: [quotations.businessId],
    references: [businesses.id],
  }),
}));

export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  business: one(businesses, {
    fields: [enquiries.businessId],
    references: [businesses.id],
  }),
}));

export const testimonialsRelations = relations(testimonials, ({ one }) => ({
  business: one(businesses, {
    fields: [testimonials.businessId],
    references: [businesses.id],
  }),
}));
