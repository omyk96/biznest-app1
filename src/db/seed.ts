import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { businesses, enquiries, products, testimonials, users } from './schema.ts';

let demoSeededInProcess = false;

export async function ensureUrbanSalonDemoSeeded() {
  if (demoSeededInProcess) return;
  try {
    const existing = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.slug, 'urban-salon'))
      .limit(1);

    if (existing[0]) {
      const existingReviews = await db
        .select({ id: testimonials.id })
        .from(testimonials)
        .where(eq(testimonials.businessId, existing[0].id))
        .limit(1);
      if (!existingReviews[0]) {
        await db.insert(testimonials).values([
          {
            businessId: existing[0].id,
            customerName: 'Meera Nair (Demo)',
            customerLocation: 'Indiranagar, Bengaluru',
            rating: 5,
            reviewText:
              'Booked the Keratin & Botanical Scalp Spa before a family wedding. Calm studio, zero rush, and my hair stayed smooth for weeks.',
          },
          {
            businessId: existing[0].id,
            customerName: 'Vikramaditya Joshi (Demo)',
            customerLocation: 'Domlur',
            rating: 5,
            reviewText:
              'Consistent precision cuts and punctual appointments. Being able to confirm slots directly on WhatsApp makes booking effortless.',
          },
          {
            businessId: existing[0].id,
            customerName: 'Sneha Deshmukh (Demo)',
            customerLocation: 'Koramangala',
            rating: 4,
            reviewText:
              'Booked the Bridal Lounge trial package for my sister. Transparent pricing upfront and attentive senior stylists.',
          },
        ]);
      }
      demoSeededInProcess = true;
      return;
    }

    const demoUserResult = await db
      .insert(users)
      .values({
        uid: 'demo_system_urban_salon',
        email: 'demo-showcase@biznest.in',
        name: 'The Urban Salon (Sample Demo)',
        passwordHash: null,
        preferredLang: 'en',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { name: 'The Urban Salon (Sample Demo)' },
      })
      .returning();

    const demoUser = demoUserResult[0];

    const insertedBiz = await db
      .insert(businesses)
      .values({
        userId: demoUser.id,
        slug: 'urban-salon',
        name: 'The Urban Salon',
        category: 'Hair & Beauty Salon',
        description:
          'Sample Demo Profile — Contemporary unisex hair, skin, and grooming studio in Indiranagar, Bengaluru. Precision haircuts, botanical keratin rituals, and bespoke bridal styling crafted by senior stylists.',
        logoUrl: '',
        coverUrl: '/src/assets/images/urban_salon_cover_1795536950483.jpg',
        primaryColor: '#0F172A',
        accentColor: '#1D4ED8',
        phone: '+91 98450 00001',
        whatsapp: '919845000001',
        email: 'demo-contact@urbansalon.example.in',
        address: '42, 100 Feet Road, HAL 2nd Stage, Indiranagar (Demo Address)',
        city: 'Bengaluru, Karnataka 560038',
        openingHours: 'Tue–Sun: 10:00 AM – 8:30 PM · Monday Closed',
        instagramUrl: 'https://instagram.com',
        facebookUrl: 'https://facebook.com',
        websiteUrl: '',
        isPublished: true,
        isDemo: true,
      })
      .onConflictDoNothing({ target: businesses.slug })
      .returning();

    const biz = insertedBiz[0];
    if (!biz) {
      demoSeededInProcess = true;
      return;
    }

    await db.insert(products).values([
      {
        businessId: biz.id,
        name: 'Signature Haircut & Blow-Dry',
        category: 'Hair Styling',
        description:
          'Personalised consultation, precision cut by a senior stylist, nourishing wash, and signature blow-dry finish.',
        price: 850,
        unit: 'per session',
        imageUrl: '/src/assets/images/salon_haircut_service_1795536949992.jpg',
        isAvailable: true,
      },
      {
        businessId: biz.id,
        name: 'Keratin & Botanical Scalp Spa',
        category: 'Hair Care',
        description:
          'Deep conditioning rosemary and argan botanical infusion with steam therapy for frizz-free gloss.',
        price: 2400,
        unit: 'per treatment',
        imageUrl: '/src/assets/images/salon_spa_treatment_1795536950238.jpg',
        isAvailable: true,
      },
      {
        businessId: biz.id,
        name: 'Bridal & Grooming Lounge Package',
        category: 'Bridal & Events',
        description:
          'Complete pre-bridal skin prep, trial look, HD makeup, hair styling, and saree/lehenga draping.',
        price: 14500,
        unit: 'per package',
        imageUrl: '/src/assets/images/salon_bridal_package_1795536951632.jpg',
        isAvailable: true,
      },
      {
        businessId: biz.id,
        name: 'Beard Sculpt & Hot Towel Shave',
        category: 'Grooming',
        description:
          'Sharp razor line-up, eucalyptus steam towel compress, and soothing sandalwood balm finish.',
        price: 550,
        unit: 'per session',
        imageUrl: '/src/assets/images/salon_haircut_service_1795536949992.jpg',
        isAvailable: true,
      },
      {
        businessId: biz.id,
        name: 'Botanical Hair Serum (100ml)',
        category: 'Retail Products',
        description:
          'Lightweight cold-pressed rosemary and argan oil blend for daily heat protection and shine.',
        price: 1250,
        unit: 'per bottle',
        imageUrl: '/src/assets/images/salon_spa_treatment_1795536950238.jpg',
        isAvailable: true,
      },
      {
        businessId: biz.id,
        name: 'Festive Party Look & Hair Styling',
        category: 'Bridal & Events',
        description:
          'Soft glam evening makeup and structured waves tailored for sangeet and cocktail evenings.',
        price: 4800,
        unit: 'per look',
        imageUrl: '/src/assets/images/salon_bridal_package_1795536951632.jpg',
        isAvailable: false,
      },
    ]);

    await db.insert(enquiries).values([
      {
        businessId: biz.id,
        customerName: 'Ananya Rao (Demo)',
        customerPhone: '+91 98000 11223',
        productName: 'Bridal & Grooming Lounge Package',
        message: 'Looking for bridal trial slots in December second week.',
        status: 'New',
        isDemo: true,
      },
      {
        businessId: biz.id,
        customerName: 'Rohan Kulkarni (Demo)',
        customerPhone: '+91 98000 44556',
        productName: 'Signature Haircut & Blow-Dry',
        message: 'Do you have Saturday 4 PM availability with a senior stylist?',
        status: 'Contacted',
        isDemo: true,
      },
    ]);

    await db.insert(testimonials).values([
      {
        businessId: biz.id,
        customerName: 'Meera Nair (Demo)',
        customerLocation: 'Indiranagar, Bengaluru',
        rating: 5,
        reviewText:
          'Booked the Keratin & Botanical Scalp Spa before a family wedding. Calm studio, zero rush, and my hair stayed smooth for weeks.',
      },
      {
        businessId: biz.id,
        customerName: 'Vikramaditya Joshi (Demo)',
        customerLocation: 'Domlur',
        rating: 5,
        reviewText:
          'Consistent precision cuts and punctual appointments. Being able to confirm slots directly on WhatsApp makes booking effortless.',
      },
      {
        businessId: biz.id,
        customerName: 'Sneha Deshmukh (Demo)',
        customerLocation: 'Koramangala',
        rating: 4,
        reviewText:
          'Booked the Bridal Lounge trial package for my sister. Transparent pricing upfront and attentive senior stylists.',
      },
    ]);

    demoSeededInProcess = true;
  } catch (error) {
    console.error('Demo seeding failed:', error);
  }
}
