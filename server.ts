import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, gte, ilike, ne, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  adminUsers,
  blockedDates,
  blockedTimeSlots,
  bookingHistory,
  businessHours,
  contactInquiries,
  customerReviews,
  customers,
  galleryImages,
  serviceRequests,
  villageSearchLogs,
  villages,
  websiteSettings,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  requireAdmin,
  requireAuth,
  requireSuperAdminOrAdmin,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  formatSlotRangeLabel,
  generateTimeSlots,
  getCurrentMinutesIST,
  getDayOfWeekFromDateStr,
  getTodayIST,
  parseTimeToMinutes,
  slugifyVillage,
} from './src/lib/time.ts';
import { isSafeHttpUrl } from './src/lib/media.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));
app.use(
  '/uploads',
  express.static(uploadsDir, {
    dotfiles: 'ignore',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }),
);

// Simple in-memory rate limiter for public write endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function normalizePhone(input: string): string {
  return input.replace(/\D/g, '').slice(-10);
}

function generateBookingRef(): string {
  const year = getTodayIST().slice(0, 4);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `IND-${year}-${rand}`;
}

function isValidUrlOrEmpty(val: string): boolean {
  return val === '' || isSafeHttpUrl(val);
}

// Compute live slot availability for a date in Asia/Kolkata timezone
async function computeSlotAvailability(dateStr: string) {
  const todayIST = getTodayIST();
  const [settingsRow] = await db.select().from(websiteSettings).limit(1);
  const slotDuration = settingsRow?.slotDurationMinutes ?? 120;
  const maxPerSlot = settingsRow?.maxRequestsPerSlot ?? 8;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { isOpen: false, reason: 'Invalid date format.', slots: [], todayIST };
  }
  if (dateStr < todayIST) {
    return { isOpen: false, reason: 'Past dates are not available for booking.', slots: [], todayIST };
  }

  const [blockedDate] = await db
    .select()
    .from(blockedDates)
    .where(eq(blockedDates.blockedDate, dateStr))
    .limit(1);
  if (blockedDate) {
    return {
      isOpen: false,
      reason: blockedDate.reason || 'Agency closed on this date.',
      slots: [],
      todayIST,
    };
  }

  const dow = getDayOfWeekFromDateStr(dateStr);
  const [hoursRow] = await db
    .select()
    .from(businessHours)
    .where(eq(businessHours.dayOfWeek, dow))
    .limit(1);

  if (!hoursRow || !hoursRow.isOpen) {
    return {
      isOpen: false,
      reason: hoursRow?.specialNote || 'Agency is closed on this day.',
      slots: [],
      todayIST,
    };
  }

  const allSlots = generateTimeSlots(hoursRow.openTime, hoursRow.closeTime, slotDuration);
  const blockedSlotRows = await db
    .select()
    .from(blockedTimeSlots)
    .where(eq(blockedTimeSlots.blockedDate, dateStr));
  const blockedSet = new Set(blockedSlotRows.map((b) => b.slotTime));
  const blockedReasonMap = new Map(blockedSlotRows.map((b) => [b.slotTime, b.reason]));

  const activeBookings = await db
    .select({
      slot: serviceRequests.preferredSlot,
      cnt: sql<number>`count(*)::int`,
    })
    .from(serviceRequests)
    .where(
      and(
        eq(serviceRequests.preferredDate, dateStr),
        ne(serviceRequests.status, 'cancelled'),
      ),
    )
    .groupBy(serviceRequests.preferredSlot);

  const countMap = new Map(activeBookings.map((r) => [r.slot, r.cnt]));
  const currentMinsIST = dateStr === todayIST ? getCurrentMinutesIST() : -1;

  const slots = allSlots.map((time) => {
    const bookedCount = countMap.get(time) ?? 0;
    const slotEndMins = parseTimeToMinutes(time) + slotDuration;
    const isPastSlot = dateStr === todayIST && currentMinsIST >= slotEndMins - 15;
    const isBlocked = blockedSet.has(time);
    const isFull = bookedCount >= maxPerSlot;

    let reason: string | undefined;
    if (isPastSlot) reason = 'Time passed';
    else if (isBlocked) reason = blockedReasonMap.get(time) || 'Unavailable';
    else if (isFull) reason = 'Fully booked';

    return {
      time,
      label: formatSlotRangeLabel(time, slotDuration),
      bookedCount,
      capacity: maxPerSlot,
      available: !isPastSlot && !isBlocked && !isFull,
      reason,
    };
  });

  return {
    isOpen: true,
    openTime: hoursRow.openTime,
    closeTime: hoursRow.closeTime,
    slotDurationMinutes: slotDuration,
    maxRequestsPerSlot: maxPerSlot,
    todayIST,
    slots,
  };
}

// ---------- PUBLIC SEO ROUTES ----------
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml\n`,
  );
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    await ensureSeeded();
    const baseUrl = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(
      /\/$/,
      '',
    );
    const serviceableVillages = await db
      .select({ slug: villages.slug })
      .from(villages)
      .where(eq(villages.status, 'serviceable'))
      .orderBy(asc(villages.displayOrder));

    const staticPaths = [
      '',
      '/delivery',
      '/villages',
      '/book',
      '/reviews',
      '/gallery',
      '/about',
      '/contact',
      '/privacy-policy',
      '/terms',
      '/cancellation-policy',
    ];
    const allPaths = [
      ...staticPaths,
      ...serviceableVillages.map((v) => `/villages/${encodeURIComponent(v.slug)}`),
    ];
    const today = getTodayIST();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allPaths
      .map(
        (p) =>
          `  <url>\n    <loc>${baseUrl}${p}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${p === '' ? 'daily' : 'weekly'}</changefreq>\n    <priority>${p === '' ? '1.0' : p.startsWith('/villages/') ? '0.8' : '0.7'}</priority>\n  </url>`,
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    res.status(500).send('Unable to generate sitemap');
  }
});

// ---------- PUBLIC API ROUTES ----------
app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [settingsRows, hoursRows, villageRows, reviewRows, galleryRows, blockedRows] =
      await Promise.all([
        db.select().from(websiteSettings).limit(1),
        db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek)),
        db
          .select()
          .from(villages)
          .where(ne(villages.status, 'disabled'))
          .orderBy(asc(villages.displayOrder), asc(villages.name)),
        db
          .select()
          .from(customerReviews)
          .where(eq(customerReviews.status, 'approved'))
          .orderBy(desc(customerReviews.createdAt)),
        db
          .select()
          .from(galleryImages)
          .orderBy(asc(galleryImages.displayOrder), desc(galleryImages.createdAt)),
        db
          .select({ blockedDate: blockedDates.blockedDate, reason: blockedDates.reason })
          .from(blockedDates)
          .where(gte(blockedDates.blockedDate, getTodayIST()))
          .orderBy(asc(blockedDates.blockedDate)),
      ]);

    res.json({
      settings: settingsRows[0] ?? null,
      businessHours: hoursRows,
      villages: villageRows,
      reviews: reviewRows,
      gallery: galleryRows,
      upcomingBlockedDates: blockedRows,
      todayIST: getTodayIST(),
    });
  } catch (error) {
    console.error('Bootstrap failed:', error);
    res.status(500).json({ error: 'Unable to load agency information right now.' });
  }
});

app.get('/api/villages/search', async (req, res) => {
  try {
    await ensureSeeded();
    const rawQuery = typeof req.query['q'] === 'string' ? req.query['q'].trim().slice(0, 80) : '';
    const allVillages = await db
      .select()
      .from(villages)
      .where(ne(villages.status, 'disabled'))
      .orderBy(asc(villages.displayOrder), asc(villages.name));

    if (!rawQuery) {
      res.json({ villages: allVillages, query: '' });
      return;
    }

    const needle = rawQuery.toLowerCase();
    const matched = allVillages.filter((v) => {
      return (
        v.name.toLowerCase().includes(needle) ||
        v.slug.toLowerCase().includes(needle) ||
        v.aliases.toLowerCase().includes(needle)
      );
    });

    // Privacy-compliant anonymous search log (only terms >= 3 chars, no PII)
    if (rawQuery.length >= 3 && /^[a-zA-Z\s-]+$/.test(rawQuery)) {
      db.insert(villageSearchLogs)
        .values({ query: rawQuery.toLowerCase(), matchedCount: matched.length })
        .catch(() => {});
    }

    res.json({ villages: matched, query: rawQuery });
  } catch (error) {
    console.error('Village search failed:', error);
    res.status(500).json({ error: 'Unable to search villages right now.' });
  }
});

app.get('/api/availability', async (req, res) => {
  try {
    await ensureSeeded();
    const dateStr =
      typeof req.query['date'] === 'string' ? req.query['date'].trim() : getTodayIST();
    const result = await computeSlotAvailability(dateStr);
    res.json(result);
  } catch (error) {
    console.error('Availability lookup failed:', error);
    res.status(500).json({ error: 'Unable to check slot availability.' });
  }
});

const serviceRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  mobile: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number.'),
  alternateMobile: z
    .string()
    .trim()
    .optional()
    .default('')
    .transform((v) => (v ? normalizePhone(v) : ''))
    .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), 'Invalid alternate mobile number.'),
  email: z
    .string()
    .trim()
    .max(150)
    .optional()
    .default('')
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email address.'),
  address: z.string().trim().min(4, 'Please enter your house/street address.').max(400),
  villageName: z.string().trim().min(2, 'Please enter or select your village.').max(120),
  landmark: z.string().trim().max(200).optional().default(''),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code.')
    .default('815355'),
  preferredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a valid date.'),
  preferredSlot: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, 'Please select a valid time slot.'),
  requestType: z.string().trim().min(2).max(100),
  message: z.string().trim().max(1000).optional().default(''),
  consentGiven: z.literal(true, { message: 'Consent is required to submit.' }),
  websiteHp: z.string().max(0).optional(), // honeypot spam check
});

app.post('/api/requests', rateLimit(12, 60_000), async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = serviceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your request details.',
      });
      return;
    }

    const data = parsed.data;
    const availability = await computeSlotAvailability(data.preferredDate);
    if (!availability.isOpen) {
      res.status(409).json({
        error: availability.reason || 'Selected date is unavailable. Please choose another date.',
      });
      return;
    }
    const slotInfo = availability.slots.find((s) => s.time === data.preferredSlot);
    if (!slotInfo || !slotInfo.available) {
      res.status(409).json({
        error: slotInfo?.reason
          ? `Selected slot is unavailable (${slotInfo.reason}). Please choose another time slot.`
          : 'Selected time slot is not available.',
      });
      return;
    }

    // Check duplicate active request for same phone + date + slot
    const duplicateCheck = await db
      .select({ id: serviceRequests.id })
      .from(serviceRequests)
      .where(
        and(
          eq(serviceRequests.mobile, data.mobile),
          eq(serviceRequests.preferredDate, data.preferredDate),
          eq(serviceRequests.preferredSlot, data.preferredSlot),
          ne(serviceRequests.status, 'cancelled'),
        ),
      )
      .limit(1);
    if (duplicateCheck.length > 0) {
      res.status(409).json({
        error:
          'You already have an active request for this date and time slot. Call 9905381978 for changes.',
      });
      return;
    }

    // Match village record if available
    const [matchedVillage] = await db
      .select()
      .from(villages)
      .where(sql`lower(${villages.name}) = ${data.villageName.toLowerCase()}`)
      .limit(1);

    if (matchedVillage && matchedVillage.status === 'disabled') {
      res.status(409).json({
        error: `Service requests for ${matchedVillage.name} are currently paused. Please call 9905381978 for assistance.`,
      });
      return;
    }

    // Atomic customer upsert
    const [customer] = await db
      .insert(customers)
      .values({
        fullName: data.fullName,
        mobile: data.mobile,
        alternateMobile: data.alternateMobile,
        email: data.email,
        address: data.address,
        villageName: matchedVillage ? matchedVillage.name : data.villageName,
        landmark: data.landmark,
        pinCode: data.pinCode,
      })
      .onConflictDoUpdate({
        target: customers.mobile,
        set: {
          fullName: data.fullName,
          alternateMobile: data.alternateMobile,
          email: data.email,
          address: data.address,
          villageName: matchedVillage ? matchedVillage.name : data.villageName,
          landmark: data.landmark,
          pinCode: data.pinCode,
          updatedAt: new Date(),
        },
      })
      .returning();

    const referenceId = generateBookingRef();
    const [created] = await db
      .insert(serviceRequests)
      .values({
        referenceId,
        customerId: customer.id,
        fullName: data.fullName,
        mobile: data.mobile,
        alternateMobile: data.alternateMobile,
        email: data.email,
        address: data.address,
        villageId: matchedVillage ? matchedVillage.id : null,
        villageName: matchedVillage ? matchedVillage.name : data.villageName,
        landmark: data.landmark,
        pinCode: data.pinCode,
        preferredDate: data.preferredDate,
        preferredSlot: data.preferredSlot,
        requestType: data.requestType,
        message: data.message,
        consentGiven: true,
        status: 'pending',
      })
      .returning();

    await db.insert(bookingHistory).values({
      serviceRequestId: created.id,
      previousStatus: null,
      newStatus: 'pending',
      note: 'Service request submitted by customer.',
      changedBy: 'customer',
    });

    res.status(201).json({
      request: created,
      slotLabel: slotInfo.label,
      villageStatus: matchedVillage?.status ?? 'pending_confirmation',
    });
  } catch (error) {
    console.error('Create service request failed:', error);
    res.status(500).json({ error: 'Unable to save your service request. Please call 9905381978.' });
  }
});

const reviewSubmitSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name.').max(100),
  villageName: z.string().trim().max(100).optional().default(''),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(5, 'Please share a brief review message.').max(1000),
  photoUrl: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(isValidUrlOrEmpty, 'Please provide a valid http/https image URL.'),
});

app.post('/api/reviews', rateLimit(6, 60_000), async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = reviewSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review submission.' });
      return;
    }
    const [review] = await db
      .insert(customerReviews)
      .values({
        customerName: parsed.data.customerName,
        villageName: parsed.data.villageName,
        rating: parsed.data.rating,
        message: parsed.data.message,
        photoUrl: parsed.data.photoUrl,
        status: 'pending', // Always moderated before public display
      })
      .returning();
    res.status(201).json({
      review: { id: review.id, status: review.status },
      message: 'Thank you! Your review has been submitted and will appear once approved.',
    });
  } catch (error) {
    console.error('Review submit failed:', error);
    res.status(500).json({ error: 'Unable to submit review right now.' });
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  phone: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit mobile number.'),
  email: z
    .string()
    .trim()
    .max(150)
    .optional()
    .default('')
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email address.'),
  subject: z.string().trim().max(120).optional().default('General Inquiry'),
  message: z.string().trim().min(4, 'Please enter your message.').max(1500),
});

app.post('/api/contact', rateLimit(10, 60_000), async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid inquiry.' });
      return;
    }
    const [inquiry] = await db.insert(contactInquiries).values(parsed.data).returning();
    res.status(201).json({ inquiry: { id: inquiry.id }, message: 'Message received. We will contact you soon.' });
  } catch (error) {
    console.error('Contact inquiry failed:', error);
    res.status(500).json({ error: 'Unable to send your message right now.' });
  }
});

// ---------- PROTECTED ADMIN API ROUTES ----------
const adminRouter = express.Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/me', (req: AuthRequest, res) => {
  res.json({ admin: req.adminUser });
});

adminRouter.get('/overview', async (_req, res) => {
  try {
    const todayIST = getTodayIST();
    const [requests, customersCountRow, inquiriesCountRow, villageRows, reviewRows, searchRows] =
      await Promise.all([
        db.select().from(serviceRequests).orderBy(desc(serviceRequests.createdAt)),
        db.select({ count: sql<number>`count(*)::int` }).from(customers),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(contactInquiries)
          .where(eq(contactInquiries.status, 'new')),
        db.select().from(villages),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(customerReviews)
          .where(eq(customerReviews.status, 'pending')),
        db
          .select({
            query: villageSearchLogs.query,
            searches: sql<number>`count(*)::int`,
          })
          .from(villageSearchLogs)
          .groupBy(villageSearchLogs.query)
          .orderBy(desc(sql`count(*)`))
          .limit(8),
      ]);

    const statusCounts = {
      pending: 0,
      confirmed: 0,
      rescheduled: 0,
      completed: 0,
      cancelled: 0,
    };
    let todaysRequests = 0;
    let upcomingRequests = 0;
    const villageDemand = new Map<string, number>();

    for (const r of requests) {
      if (r.status in statusCounts) {
        statusCounts[r.status as keyof typeof statusCounts] += 1;
      }
      if (r.preferredDate === todayIST && r.status !== 'cancelled') todaysRequests += 1;
      if (r.preferredDate > todayIST && (r.status === 'pending' || r.status === 'confirmed' || r.status === 'rescheduled')) {
        upcomingRequests += 1;
      }
      villageDemand.set(r.villageName, (villageDemand.get(r.villageName) ?? 0) + 1);
    }

    const topVillages = Array.from(villageDemand.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    res.json({
      stats: {
        totalRequests: requests.length,
        todaysRequests,
        upcomingRequests,
        ...statusCounts,
        totalCustomers: customersCountRow[0]?.count ?? 0,
        newInquiries: inquiriesCountRow[0]?.count ?? 0,
        pendingReviews: reviewRows[0]?.count ?? 0,
        totalVillages: villageRows.length,
        serviceableVillages: villageRows.filter((v) => v.status === 'serviceable').length,
        featuredVillages: villageRows.filter((v) => v.isFeatured).length,
      },
      statusChart: [
        { name: 'Pending', value: statusCounts.pending },
        { name: 'Confirmed', value: statusCounts.confirmed },
        { name: 'Rescheduled', value: statusCounts.rescheduled },
        { name: 'Completed', value: statusCounts.completed },
        { name: 'Cancelled', value: statusCounts.cancelled },
      ],
      topVillages,
      recentRequests: requests.slice(0, 8),
      recentSearches: searchRows,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

// Requests Management
adminRouter.get('/requests', async (req, res) => {
  try {
    const statusFilter = typeof req.query['status'] === 'string' ? req.query['status'] : '';
    const dateFilter = typeof req.query['date'] === 'string' ? req.query['date'] : '';
    const search = typeof req.query['q'] === 'string' ? req.query['q'].trim() : '';

    const conditions = [];
    if (statusFilter && statusFilter !== 'all') conditions.push(eq(serviceRequests.status, statusFilter));
    if (dateFilter) conditions.push(eq(serviceRequests.preferredDate, dateFilter));
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(serviceRequests.fullName, pattern),
          ilike(serviceRequests.mobile, pattern),
          ilike(serviceRequests.villageName, pattern),
          ilike(serviceRequests.referenceId, pattern),
        ),
      );
    }

    const rows = conditions.length
      ? await db
          .select()
          .from(serviceRequests)
          .where(and(...conditions))
          .orderBy(desc(serviceRequests.createdAt))
      : await db.select().from(serviceRequests).orderBy(desc(serviceRequests.createdAt));

    res.json({ requests: rows });
  } catch (error) {
    console.error('Fetch requests failed:', error);
    res.status(500).json({ error: 'Unable to fetch service requests.' });
  }
});

adminRouter.get('/requests/:id/history', async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const rows = await db
      .select()
      .from(bookingHistory)
      .where(eq(bookingHistory.serviceRequestId, id))
      .orderBy(desc(bookingHistory.createdAt));
    res.json({ history: rows });
  } catch (error) {
    console.error('Fetch history failed:', error);
    res.status(500).json({ error: 'Unable to load booking history.' });
  }
});

const updateRequestSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'rescheduled', 'completed', 'cancelled']).optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  preferredSlot: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  internalNotes: z.string().max(1000).optional(),
  note: z.string().max(500).optional(),
});

adminRouter.patch('/requests/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const parsed = updateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update data.' });
      return;
    }
    const [existing] = await db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.id, id))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Service request not found.' });
      return;
    }

    const nextStatus = parsed.data.status ?? existing.status;
    const [updated] = await db
      .update(serviceRequests)
      .set({
        status: nextStatus,
        preferredDate: parsed.data.preferredDate ?? existing.preferredDate,
        preferredSlot: parsed.data.preferredSlot ?? existing.preferredSlot,
        internalNotes: parsed.data.internalNotes ?? existing.internalNotes,
        updatedAt: new Date(),
      })
      .where(eq(serviceRequests.id, id))
      .returning();

    await db.insert(bookingHistory).values({
      serviceRequestId: id,
      previousStatus: existing.status,
      newStatus: nextStatus,
      note:
        parsed.data.note ||
        (parsed.data.preferredDate && parsed.data.preferredDate !== existing.preferredDate
          ? `Rescheduled to ${parsed.data.preferredDate} ${parsed.data.preferredSlot ?? existing.preferredSlot}`
          : `Status updated to ${nextStatus}`),
      changedBy: req.adminUser?.email ?? 'admin',
    });

    res.json({ request: updated });
  } catch (error) {
    console.error('Update request failed:', error);
    res.status(500).json({ error: 'Unable to update service request.' });
  }
});

adminRouter.get('/requests/export.csv', async (_req, res) => {
  try {
    const rows = await db.select().from(serviceRequests).orderBy(desc(serviceRequests.createdAt));
    const headers = [
      'Reference ID',
      'Status',
      'Customer Name',
      'Mobile',
      'Alternate Mobile',
      'Email',
      'Village',
      'Address',
      'Landmark',
      'PIN Code',
      'Preferred Date',
      'Preferred Slot',
      'Request Type',
      'Message',
      'Internal Notes',
      'Created At',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.referenceId,
          r.status,
          r.fullName,
          r.mobile,
          r.alternateMobile,
          r.email,
          r.villageName,
          r.address,
          r.landmark,
          r.pinCode,
          r.preferredDate,
          r.preferredSlot,
          r.requestType,
          r.message,
          r.internalNotes,
          r.createdAt.toISOString(),
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="service-requests.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('CSV export failed:', error);
    res.status(500).json({ error: 'Unable to export CSV.' });
  }
});

// Customers Management
adminRouter.get('/customers', async (req, res) => {
  try {
    const search = typeof req.query['q'] === 'string' ? req.query['q'].trim() : '';
    const rows = await db.select().from(customers).orderBy(desc(customers.createdAt));
    const counts = await db
      .select({
        customerId: serviceRequests.customerId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(serviceRequests)
      .groupBy(serviceRequests.customerId);
    const countMap = new Map(counts.map((c) => [c.customerId, c.cnt]));

    const enriched = rows
      .map((c) => ({ ...c, requestCount: countMap.get(c.id) ?? 0 }))
      .filter((c) => {
        if (!search) return true;
        const n = search.toLowerCase();
        return (
          c.fullName.toLowerCase().includes(n) ||
          c.mobile.includes(n) ||
          c.villageName.toLowerCase().includes(n) ||
          c.email.toLowerCase().includes(n)
        );
      });
    res.json({ customers: enriched });
  } catch (error) {
    console.error('Fetch customers failed:', error);
    res.status(500).json({ error: 'Unable to fetch customers.' });
  }
});

adminRouter.patch('/customers/:id', async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid customer ID.' });
      return;
    }
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120).optional(),
      alternateMobile: z.string().trim().max(20).optional(),
      email: z.string().trim().max(150).optional(),
      address: z.string().trim().max(400).optional(),
      villageName: z.string().trim().max(120).optional(),
      landmark: z.string().trim().max(200).optional(),
      pinCode: z.string().trim().max(10).optional(),
      notes: z.string().trim().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid customer data.' });
      return;
    }
    const [updated] = await db
      .update(customers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    res.json({ customer: updated });
  } catch (error) {
    console.error('Update customer failed:', error);
    res.status(500).json({ error: 'Unable to update customer.' });
  }
});

adminRouter.get('/customers/export.csv', async (_req, res) => {
  try {
    const rows = await db.select().from(customers).orderBy(desc(customers.createdAt));
    const headers = [
      'Name',
      'Mobile',
      'Alternate Mobile',
      'Email',
      'Village',
      'Address',
      'Landmark',
      'PIN Code',
      'Notes',
      'Registered At',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((c) =>
        [
          c.fullName,
          c.mobile,
          c.alternateMobile,
          c.email,
          c.villageName,
          c.address,
          c.landmark,
          c.pinCode,
          c.notes,
          c.createdAt.toISOString(),
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="customers.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('Customer CSV export failed:', error);
    res.status(500).json({ error: 'Unable to export customers CSV.' });
  }
});

// Villages Coverage Management
adminRouter.get('/villages', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(villages)
      .orderBy(asc(villages.displayOrder), asc(villages.name));
    res.json({ villages: rows });
  } catch (error) {
    console.error('Fetch villages failed:', error);
    res.status(500).json({ error: 'Unable to load villages.' });
  }
});

const villageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  aliases: z.string().trim().max(400).optional().default(''),
  status: z.enum(['serviceable', 'pending_confirmation', 'disabled']).default('pending_confirmation'),
  isFeatured: z.boolean().default(false),
  distanceKm: z.number().int().min(0).max(100).nullable().optional().default(null),
  coverageNotes: z.string().trim().max(500).optional().default('Contact our agency to confirm availability.'),
  ctaEnabled: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(10000).optional().default(100),
});

adminRouter.post('/villages', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const parsed = villageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid village data.' });
      return;
    }
    const slug = slugifyVillage(parsed.data.name);
    const [created] = await db
      .insert(villages)
      .values({ ...parsed.data, slug })
      .returning();
    res.status(201).json({ village: created });
  } catch (error: unknown) {
    const msg =
      error instanceof Error && 'code' in error && (error as { code?: string }).code === '23505'
        ? 'A village with that name already exists.'
        : 'Unable to add village.';
    res.status(msg.includes('already exists') ? 409 : 500).json({ error: msg });
  }
});

adminRouter.patch('/villages/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid village ID.' });
      return;
    }
    const parsed = villageSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid village update data.' });
      return;
    }
    const patch: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
    if (parsed.data.name) patch['slug'] = slugifyVillage(parsed.data.name);

    const [updated] = await db.update(villages).set(patch).where(eq(villages.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Village not found.' });
      return;
    }
    res.json({ village: updated });
  } catch (error) {
    console.error('Update village failed:', error);
    res.status(500).json({ error: 'Unable to update village.' });
  }
});

adminRouter.delete('/villages/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid village ID.' });
      return;
    }
    await db.delete(villages).where(eq(villages.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete village failed:', error);
    res.status(500).json({ error: 'Unable to delete village.' });
  }
});

// Schedule: Business Hours & Blocked Dates / Slots
adminRouter.get('/schedule', async (_req, res) => {
  try {
    const [hours, dates, slots, settings] = await Promise.all([
      db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek)),
      db.select().from(blockedDates).orderBy(asc(blockedDates.blockedDate)),
      db.select().from(blockedTimeSlots).orderBy(asc(blockedTimeSlots.blockedDate), asc(blockedTimeSlots.slotTime)),
      db.select().from(websiteSettings).limit(1),
    ]);
    res.json({
      businessHours: hours,
      blockedDates: dates,
      blockedTimeSlots: slots,
      slotDurationMinutes: settings[0]?.slotDurationMinutes ?? 120,
      maxRequestsPerSlot: settings[0]?.maxRequestsPerSlot ?? 8,
    });
  } catch (error) {
    console.error('Fetch schedule failed:', error);
    res.status(500).json({ error: 'Unable to load schedule.' });
  }
});

adminRouter.put('/schedule/hours', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const schema = z.object({
      hours: z.array(
        z.object({
          dayOfWeek: z.number().int().min(0).max(6),
          isOpen: z.boolean(),
          openTime: z.string().regex(/^\d{2}:\d{2}$/),
          closeTime: z.string().regex(/^\d{2}:\d{2}$/),
          specialNote: z.string().max(200).optional().default(''),
        }),
      ),
      slotDurationMinutes: z.number().int().min(30).max(360).optional(),
      maxRequestsPerSlot: z.number().int().min(1).max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid schedule data.' });
      return;
    }

    for (const h of parsed.data.hours) {
      await db
        .update(businessHours)
        .set({
          isOpen: h.isOpen,
          openTime: h.openTime,
          closeTime: h.closeTime,
          specialNote: h.specialNote,
          updatedAt: new Date(),
        })
        .where(eq(businessHours.dayOfWeek, h.dayOfWeek));
    }

    if (parsed.data.slotDurationMinutes !== undefined || parsed.data.maxRequestsPerSlot !== undefined) {
      await db
        .update(websiteSettings)
        .set({
          ...(parsed.data.slotDurationMinutes !== undefined
            ? { slotDurationMinutes: parsed.data.slotDurationMinutes }
            : {}),
          ...(parsed.data.maxRequestsPerSlot !== undefined
            ? { maxRequestsPerSlot: parsed.data.maxRequestsPerSlot }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(websiteSettings.key, 'default'));
    }

    res.json({ ok: true });
  } catch (error) {
    console.error('Update hours failed:', error);
    res.status(500).json({ error: 'Unable to save business hours.' });
  }
});

adminRouter.post('/schedule/blocked-dates', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const schema = z.object({
      blockedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().trim().min(1).max(200).default('Closed'),
      isHoliday: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please select a valid date and reason.' });
      return;
    }
    const [created] = await db
      .insert(blockedDates)
      .values(parsed.data)
      .onConflictDoUpdate({
        target: blockedDates.blockedDate,
        set: { reason: parsed.data.reason, isHoliday: parsed.data.isHoliday },
      })
      .returning();
    res.status(201).json({ blockedDate: created });
  } catch (error) {
    console.error('Block date failed:', error);
    res.status(500).json({ error: 'Unable to block date.' });
  }
});

adminRouter.delete('/schedule/blocked-dates/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(blockedDates).where(eq(blockedDates.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Unblock date failed:', error);
    res.status(500).json({ error: 'Unable to remove blocked date.' });
  }
});

adminRouter.post('/schedule/blocked-slots', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const schema = z.object({
      blockedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      slotTime: z.string().regex(/^\d{2}:\d{2}$/),
      reason: z.string().trim().min(1).max(200).default('Unavailable'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid date or slot time.' });
      return;
    }
    const [created] = await db
      .insert(blockedTimeSlots)
      .values(parsed.data)
      .onConflictDoNothing()
      .returning();
    res.status(201).json({ blockedSlot: created });
  } catch (error) {
    console.error('Block slot failed:', error);
    res.status(500).json({ error: 'Unable to block time slot.' });
  }
});

adminRouter.delete('/schedule/blocked-slots/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(blockedTimeSlots).where(eq(blockedTimeSlots.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Unblock slot failed:', error);
    res.status(500).json({ error: 'Unable to remove blocked slot.' });
  }
});

// Reviews Moderation
adminRouter.get('/reviews', async (_req, res) => {
  try {
    const rows = await db.select().from(customerReviews).orderBy(desc(customerReviews.createdAt));
    res.json({ reviews: rows });
  } catch (error) {
    console.error('Fetch reviews failed:', error);
    res.status(500).json({ error: 'Unable to load reviews.' });
  }
});

adminRouter.patch('/reviews/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({
      status: z.enum(['pending', 'approved', 'rejected', 'hidden']).optional(),
      message: z.string().trim().min(1).max(1000).optional(),
      customerName: z.string().trim().min(1).max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review update.' });
      return;
    }
    const [updated] = await db
      .update(customerReviews)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(customerReviews.id, id))
      .returning();
    res.json({ review: updated });
  } catch (error) {
    console.error('Update review failed:', error);
    res.status(500).json({ error: 'Unable to update review.' });
  }
});

adminRouter.delete('/reviews/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(customerReviews).where(eq(customerReviews.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete review failed:', error);
    res.status(500).json({ error: 'Unable to delete review.' });
  }
});

// Gallery Management + Safe Image Upload
adminRouter.get('/gallery', async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.displayOrder), desc(galleryImages.createdAt));
    res.json({ gallery: rows });
  } catch (error) {
    console.error('Fetch gallery failed:', error);
    res.status(500).json({ error: 'Unable to load gallery.' });
  }
});

adminRouter.post('/gallery/upload', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const schema = z.object({
      filename: z.string().min(1).max(100),
      dataBase64: z.string().min(10).max(6_000_000),
      mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Only JPEG, PNG, or WebP images under 4MB are allowed.' });
      return;
    }
    const ext =
      parsed.data.mimeType === 'image/png'
        ? '.png'
        : parsed.data.mimeType === 'image/webp'
          ? '.webp'
          : '.jpg';
    const safeName = `gallery-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const resolved = path.resolve(uploadsDir, safeName);
    if (!resolved.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    const base64Clean = parsed.data.dataBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image file exceeds 4MB limit.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ imageUrl: `/uploads/${safeName}` });
  } catch (error) {
    console.error('Image upload failed:', error);
    res.status(500).json({ error: 'Unable to upload image.' });
  }
});

const gallerySchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional().default(''),
  imageUrl: z.string().trim().refine(isSafeHttpUrl, 'Invalid image URL.'),
  isFeatured: z.boolean().default(false),
  isIllustrative: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(10000).default(50),
});

adminRouter.post('/gallery', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const parsed = gallerySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid gallery item.' });
      return;
    }
    const [created] = await db.insert(galleryImages).values(parsed.data).returning();
    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Create gallery item failed:', error);
    res.status(500).json({ error: 'Unable to save gallery item.' });
  }
});

adminRouter.patch('/gallery/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const parsed = gallerySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid gallery update.' });
      return;
    }
    const [updated] = await db
      .update(galleryImages)
      .set(parsed.data)
      .where(eq(galleryImages.id, id))
      .returning();
    res.json({ item: updated });
  } catch (error) {
    console.error('Update gallery item failed:', error);
    res.status(500).json({ error: 'Unable to update gallery item.' });
  }
});

adminRouter.delete('/gallery/:id', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(galleryImages).where(eq(galleryImages.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete gallery item failed:', error);
    res.status(500).json({ error: 'Unable to delete gallery image.' });
  }
});

// Contact Inquiries
adminRouter.get('/inquiries', async (_req, res) => {
  try {
    const rows = await db.select().from(contactInquiries).orderBy(desc(contactInquiries.createdAt));
    res.json({ inquiries: rows });
  } catch (error) {
    console.error('Fetch inquiries failed:', error);
    res.status(500).json({ error: 'Unable to load inquiries.' });
  }
});

adminRouter.patch('/inquiries/:id', async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({ status: z.enum(['new', 'read', 'resolved']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const [updated] = await db
      .update(contactInquiries)
      .set({ status: parsed.data.status })
      .where(eq(contactInquiries.id, id))
      .returning();
    res.json({ inquiry: updated });
  } catch (error) {
    console.error('Update inquiry failed:', error);
    res.status(500).json({ error: 'Unable to update inquiry.' });
  }
});

// Website Settings & Social Media
adminRouter.get('/settings', async (_req, res) => {
  try {
    const [settingsRows, admins] = await Promise.all([
      db.select().from(websiteSettings).limit(1),
      db
        .select({
          id: adminUsers.id,
          uid: adminUsers.uid,
          email: adminUsers.email,
          name: adminUsers.name,
          role: adminUsers.role,
          isActive: adminUsers.isActive,
          createdAt: adminUsers.createdAt,
        })
        .from(adminUsers)
        .orderBy(asc(adminUsers.id)),
    ]);
    res.json({ settings: settingsRows[0] ?? null, admins });
  } catch (error) {
    console.error('Fetch settings failed:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

adminRouter.put('/settings', requireSuperAdminOrAdmin, async (req, res) => {
  try {
    const schema = z.object({
      businessName: z.string().trim().min(2).max(160),
      ownerName: z.string().trim().min(2).max(120),
      addressLine1: z.string().trim().min(2).max(200),
      addressLine2: z.string().trim().min(2).max(200),
      pinCode: z.string().trim().regex(/^\d{6}$/),
      phone: z.string().trim().min(8).max(20),
      whatsapp: z.string().trim().min(8).max(20),
      email: z.string().trim().email(),
      coverageRadiusKm: z.number().int().min(1).max(100),
      facebookUrl: z.string().trim().refine(isValidUrlOrEmpty),
      instagramUrl: z.string().trim().refine(isValidUrlOrEmpty),
      facebookEnabled: z.boolean(),
      instagramEnabled: z.boolean(),
      googleMapsEmbedUrl: z.string().trim().refine(isValidUrlOrEmpty),
      googleBusinessUrl: z.string().trim().refine(isValidUrlOrEmpty),
      heroHeadline: z.string().trim().min(4).max(160),
      heroSubheadline: z.string().trim().min(4).max(300),
      disclaimerText: z.string().trim().min(4).max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
      return;
    }
    const [updated] = await db
      .update(websiteSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(websiteSettings.key, 'default'))
      .returning();
    res.json({ settings: updated });
  } catch (error) {
    console.error('Update settings failed:', error);
    res.status(500).json({ error: 'Unable to save settings.' });
  }
});

// Admin Role Management
adminRouter.post('/admins', async (req: AuthRequest, res) => {
  if (req.adminUser?.role !== 'super_admin') {
    res.status(403).json({ error: 'Only super admins can manage team access.' });
    return;
  }
  try {
    const schema = z.object({
      email: z.string().trim().email().transform((v) => v.toLowerCase()),
      name: z.string().trim().min(2).max(100),
      role: z.enum(['super_admin', 'admin', 'staff']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid admin user details.' });
      return;
    }
    const [created] = await db
      .insert(adminUsers)
      .values({ ...parsed.data, isActive: true })
      .onConflictDoUpdate({
        target: adminUsers.email,
        set: { name: parsed.data.name, role: parsed.data.role, isActive: true, updatedAt: new Date() },
      })
      .returning();
    res.status(201).json({ admin: created });
  } catch (error) {
    console.error('Add admin failed:', error);
    res.status(500).json({ error: 'Unable to add admin user.' });
  }
});

adminRouter.delete('/admins/:id', async (req: AuthRequest, res) => {
  if (req.adminUser?.role !== 'super_admin') {
    res.status(403).json({ error: 'Only super admins can remove team access.' });
    return;
  }
  const id = Number(req.params['id']);
  if (id === req.adminUser.id) {
    res.status(400).json({ error: 'You cannot remove your own account.' });
    return;
  }
  try {
    await db.delete(adminUsers).where(eq(adminUsers.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete admin failed:', error);
    res.status(500).json({ error: 'Unable to remove admin user.' });
  }
});

app.use('/api/admin', adminRouter);

// Serve Vite in dev, static dist in production
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
