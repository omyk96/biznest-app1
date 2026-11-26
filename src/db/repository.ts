import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { businesses, enquiries, products, quotations, testimonials, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email.toLowerCase(),
        name: name || '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email.toLowerCase(),
          ...(name ? { name } : {}),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Database error while syncing user account.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in findUserByEmail:', error);
    throw new Error('Database error while looking up account.', { cause: error });
  }
}

export async function findUserById(id: number) {
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in findUserById:', error);
    throw new Error('Database error while verifying user.', { cause: error });
  }
}

export async function createPasswordUser(name: string, email: string, passwordHash: string) {
  try {
    const uid = `local_${crypto.randomUUID()}`;
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email.toLowerCase(),
        name,
        passwordHash,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed in createPasswordUser:', error);
    throw new Error('Could not create user account.', { cause: error });
  }
}

export async function updateUserPreferences(userId: number, data: { name?: string; preferredLang?: string }) {
  try {
    const result = await db
      .update(users)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.preferredLang !== undefined ? { preferredLang: data.preferredLang } : {}),
      })
      .where(eq(users.id, userId))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.error('Database query failed in updateUserPreferences:', error);
    throw new Error('Could not update user settings.', { cause: error });
  }
}

export async function getBusinessByUserId(userId: number) {
  try {
    const rows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.userId, userId))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in getBusinessByUserId:', error);
    throw new Error('Failed to load business profile.', { cause: error });
  }
}

export async function isSlugAvailable(slug: string, excludeBusinessId?: number) {
  try {
    const rows = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.slug, slug))
      .limit(1);
    if (!rows[0]) return true;
    if (excludeBusinessId !== undefined && rows[0].id === excludeBusinessId) return true;
    return false;
  } catch (error) {
    console.error('Database query failed in isSlugAvailable:', error);
    throw new Error('Failed to check page URL availability.', { cause: error });
  }
}

export interface UpsertBusinessInput {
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
}

export async function upsertBusinessForUser(userId: number, input: UpsertBusinessInput) {
  try {
    const existing = await getBusinessByUserId(userId);
    if (existing) {
      const updated = await db
        .update(businesses)
        .set({
          ...input,
          updatedAt: new Date(),
        })
        .where(and(eq(businesses.id, existing.id), eq(businesses.userId, userId)))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(businesses)
      .values({
        userId,
        ...input,
        isDemo: false,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in upsertBusinessForUser:', error);
    throw new Error('Failed to save business profile.', { cause: error });
  }
}

export async function getPublicBusinessBySlug(slug: string) {
  try {
    const rows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.slug, slug))
      .limit(1);
    const biz = rows[0];
    if (!biz || !biz.isPublished) return null;

    const [bizProducts, bizTestimonials] = await Promise.all([
      db
        .select()
        .from(products)
        .where(eq(products.businessId, biz.id))
        .orderBy(desc(products.createdAt)),
      db
        .select()
        .from(testimonials)
        .where(eq(testimonials.businessId, biz.id))
        .orderBy(desc(testimonials.createdAt)),
    ]);

    return { business: biz, products: bizProducts, testimonials: bizTestimonials };
  } catch (error) {
    console.error('Database query failed in getPublicBusinessBySlug:', error);
    throw new Error('Failed to load public business page.', { cause: error });
  }
}

export async function getProductsByBusinessId(businessId: number) {
  try {
    return await db
      .select()
      .from(products)
      .where(eq(products.businessId, businessId))
      .orderBy(desc(products.createdAt));
  } catch (error) {
    console.error('Database query failed in getProductsByBusinessId:', error);
    throw new Error('Failed to fetch products.', { cause: error });
  }
}

export async function createProduct(
  businessId: number,
  data: {
    name: string;
    category: string;
    description: string;
    price: number;
    unit: string;
    imageUrl: string;
    isAvailable: boolean;
  }
) {
  try {
    const inserted = await db
      .insert(products)
      .values({
        businessId,
        ...data,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createProduct:', error);
    throw new Error('Failed to add product.', { cause: error });
  }
}

export async function updateProduct(
  productId: number,
  businessId: number,
  data: Partial<{
    name: string;
    category: string;
    description: string;
    price: number;
    unit: string;
    imageUrl: string;
    isAvailable: boolean;
  }>
) {
  try {
    const updated = await db
      .update(products)
      .set(data)
      .where(and(eq(products.id, productId), eq(products.businessId, businessId)))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Database query failed in updateProduct:', error);
    throw new Error('Failed to update product.', { cause: error });
  }
}

export async function deleteProduct(productId: number, businessId: number) {
  try {
    const deleted = await db
      .delete(products)
      .where(and(eq(products.id, productId), eq(products.businessId, businessId)))
      .returning();
    return deleted[0] || null;
  } catch (error) {
    console.error('Database query failed in deleteProduct:', error);
    throw new Error('Failed to delete product.', { cause: error });
  }
}

export async function getQuotationsByBusinessId(businessId: number) {
  try {
    return await db
      .select()
      .from(quotations)
      .where(eq(quotations.businessId, businessId))
      .orderBy(desc(quotations.createdAt));
  } catch (error) {
    console.error('Database query failed in getQuotationsByBusinessId:', error);
    throw new Error('Failed to load quotations.', { cause: error });
  }
}

export async function createQuotation(
  businessId: number,
  data: {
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
  }
) {
  try {
    const inserted = await db
      .insert(quotations)
      .values({
        businessId,
        ...data,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createQuotation:', error);
    throw new Error('Failed to save quotation.', { cause: error });
  }
}

export async function deleteQuotation(quotationId: number, businessId: number) {
  try {
    const deleted = await db
      .delete(quotations)
      .where(and(eq(quotations.id, quotationId), eq(quotations.businessId, businessId)))
      .returning();
    return deleted[0] || null;
  } catch (error) {
    console.error('Database query failed in deleteQuotation:', error);
    throw new Error('Failed to delete quotation.', { cause: error });
  }
}

export async function getEnquiriesByBusinessId(businessId: number) {
  try {
    return await db
      .select()
      .from(enquiries)
      .where(eq(enquiries.businessId, businessId))
      .orderBy(desc(enquiries.createdAt));
  } catch (error) {
    console.error('Database query failed in getEnquiriesByBusinessId:', error);
    throw new Error('Failed to load customer enquiries.', { cause: error });
  }
}

export async function createEnquiryForBusiness(
  businessId: number,
  data: {
    customerName: string;
    customerPhone: string;
    productName: string;
    message: string;
    isDemo?: boolean;
  }
) {
  try {
    const inserted = await db
      .insert(enquiries)
      .values({
        businessId,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        productName: data.productName,
        message: data.message,
        status: 'New',
        isDemo: Boolean(data.isDemo),
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createEnquiryForBusiness:', error);
    throw new Error('Failed to submit enquiry.', { cause: error });
  }
}

export async function updateEnquiryStatus(
  enquiryId: number,
  businessId: number,
  status: string
) {
  try {
    const updated = await db
      .update(enquiries)
      .set({ status })
      .where(and(eq(enquiries.id, enquiryId), eq(enquiries.businessId, businessId)))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Database query failed in updateEnquiryStatus:', error);
    throw new Error('Failed to update enquiry status.', { cause: error });
  }
}

export async function deleteEnquiry(enquiryId: number, businessId: number) {
  try {
    const deleted = await db
      .delete(enquiries)
      .where(and(eq(enquiries.id, enquiryId), eq(enquiries.businessId, businessId)))
      .returning();
    return deleted[0] || null;
  } catch (error) {
    console.error('Database query failed in deleteEnquiry:', error);
    throw new Error('Failed to delete enquiry.', { cause: error });
  }
}

export async function getTestimonialsByBusinessId(businessId: number) {
  try {
    return await db
      .select()
      .from(testimonials)
      .where(eq(testimonials.businessId, businessId))
      .orderBy(desc(testimonials.createdAt));
  } catch (error) {
    console.error('Database query failed in getTestimonialsByBusinessId:', error);
    throw new Error('Failed to load testimonials.', { cause: error });
  }
}

export async function createTestimonial(
  businessId: number,
  data: {
    customerName: string;
    customerLocation: string;
    rating: number;
    reviewText: string;
  }
) {
  try {
    const inserted = await db
      .insert(testimonials)
      .values({
        businessId,
        ...data,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createTestimonial:', error);
    throw new Error('Failed to add testimonial.', { cause: error });
  }
}

export async function updateTestimonial(
  testimonialId: number,
  businessId: number,
  data: Partial<{
    customerName: string;
    customerLocation: string;
    rating: number;
    reviewText: string;
  }>
) {
  try {
    const updated = await db
      .update(testimonials)
      .set(data)
      .where(and(eq(testimonials.id, testimonialId), eq(testimonials.businessId, businessId)))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Database query failed in updateTestimonial:', error);
    throw new Error('Failed to update testimonial.', { cause: error });
  }
}

export async function deleteTestimonial(testimonialId: number, businessId: number) {
  try {
    const deleted = await db
      .delete(testimonials)
      .where(and(eq(testimonials.id, testimonialId), eq(testimonials.businessId, businessId)))
      .returning();
    return deleted[0] || null;
  } catch (error) {
    console.error('Database query failed in deleteTestimonial:', error);
    throw new Error('Failed to delete testimonial.', { cause: error });
  }
}
