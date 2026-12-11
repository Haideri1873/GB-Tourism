import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  destinations as staticDestinations,
  hotels as staticHotels,
  tourPackages as staticTours,
  testimonials as staticTestimonials,
} from "@/data/tourismData";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "exploregb.db");

export const DEFAULT_CMS_SETTINGS = {
  siteName: "ExploreGB",
  tagline: "Explore • Stay • Discover",
  logoUrl: "",
  faviconUrl: "/favicon.ico",
  heroTitleLine1: "Discover the Beauty of",
  heroTitleLine2: "Gilgit-Baltistan",
  heroSubtitle:
    "Find beautiful destinations, comfortable stays, and unforgettable travel experiences.",
  heroImage: "/images/hero-gb.jpg",
  heroBadgeTop: "Explore",
  heroBadgeBottom: "Pakistan",
  whyChooseTitle: "Why Choose ExploreGB?",
  partnerCtaLabel: "Become a Partner",
  partnerCtaSubtext: "Grow Your Business with Us",
  newsletterTitle: "Subscribe to Our Newsletter",
  newsletterSubtitle: "Get the latest travel updates, special offers and more.",
  aboutTitle: "Built by Local Hosts for Dependable Travel in the North",
  aboutParagraph1:
    "Gilgit-Baltistan spans five 8,000-meter peaks, 700-year-old fortresses, and high-altitude valleys connected by dramatic mountain roads. Planning a trip here used to mean scattered phone calls, unclear seasonal availability, and last-minute room surprises.",
  aboutParagraph2:
    "ExploreGB brings together family-run hotels, 4x4 operators, and regional guides from Hunza, Skardu, and Gilgit with clear PKR rates and direct ground support when weather or road plans shift.",
  contactEmail: "concierge@exploregb.pk",
  contactPhone: "+92 5811 450920 • +92 300 8492011",
  gilgitAddress: "River View Avenue, Jutial, Gilgit, Gilgit-Baltistan",
  skarduAddress: "Yadgar Chowk, Main Bazaar Road, Skardu",
  officeHours: "Mon – Sun: 8:00 AM – 10:00 PM PKT",
  footerCopyright: "© 2026 ExploreGB. All rights reserved.",
  footerNote:
    "Mountain stays, local lodges, and overland trips across Gilgit-Baltistan.",
  socialFacebook: "https://facebook.com",
  socialYoutube: "https://youtube.com",
  socialInstagram: "https://instagram.com",
  socialWhatsapp: "/contact",
  services: [
    {
      title: "Explore Stunning Destinations",
      description:
        "Mountain valleys, glacial lakes, and historic forts across all 10 districts of GB.",
    },
    {
      title: "Trusted Hotels & Partners",
      description:
        "Hand-verified mountain lodges, heritage inns, and lakeside chalets.",
    },
    {
      title: "Secure Bookings & Payments",
      description:
        "Transparent PKR pricing, instant confirmations, and flexible rescheduling.",
    },
    {
      title: "24/7 Customer Support",
      description:
        "Dedicated Gilgit & Skardu ground teams on call throughout your journey.",
    },
  ],
  faqs: [
    {
      q: "What is the best time to visit Hunza and Skardu?",
      a: "Spring (April–May) brings apricot blossoms, summer (June–August) opens high passes like Deosai and Khunjerab, and autumn (October–November) brings crisp weather and autumn colors across the valleys.",
    },
    {
      q: "Are flights to Skardu and Gilgit included in packages?",
      a: "Our tour packages start upon arrival at Gilgit or Skardu airports, or via private Karakoram Highway overland transfer from Islamabad. Our concierge can assist with PIA/Airblue domestic ticketing on request.",
    },
    {
      q: "How can my hotel or guesthouse join ExploreGB as a partner?",
      a: "Switch the form tab to 'Become a Partner', share your property location and room count, and our regional quality team in Gilgit or Skardu will schedule an onboarding visit within 48 hours.",
    },
    {
      q: "Can I customize a family or corporate group itinerary?",
      a: "Yes! Every itinerary on ExploreGB can be tailored for private families, honeymooners, photography groups, or corporate retreats.",
    },
  ],
  seo: {
    siteTitle: "ExploreGB — Discover the Beauty of Gilgit-Baltistan",
    metaDescription:
      "Explore Gilgit-Baltistan destinations, book trusted mountain hotels, and find tour packages across Skardu, Hunza, Khaplu, Gilgit, Passu, and Astore.",
    ogImage: "/images/hero-gb.jpg",
    canonicalBase: "http://localhost:3123",
    robotsAllowAll: true,
  },
};

export const DEFAULT_PAYMENT_GATEWAY_SETTINGS = {
  currency: "PKR",
  stripeEnabled: true,
  bankTransferEnabled: true,
  bankName: "HBL (Habib Bank Limited)",
  bankAccountTitle: "ExploreGB Tourism",
  bankAccountNumber: "",
  bankIban: "",
  bankInstructions:
    "Transfer the exact PKR payable amount and include your Booking Reference in the transfer remarks.",
  jazzcashEnabled: true,
  jazzcashTitle: "ExploreGB Official",
  jazzcashNumber: "",
  easypaisaEnabled: true,
  easypaisaTitle: "ExploreGB Official",
  easypaisaNumber: "",
  payOnArrivalEnabled: true,
  taxPercent: 0,
};

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string
) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      permissions_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role_id TEXT NOT NULL REFERENCES roles(id) ON UPDATE CASCADE,
      is_active INTEGER NOT NULL DEFAULT 1,
      email_verified INTEGER NOT NULL DEFAULT 1,
      verification_token TEXT,
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      two_factor_secret TEXT,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      ip_address TEXT,
      user_agent TEXT,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);

    CREATE TABLE IF NOT EXISTS login_history (
      id TEXT PRIMARY KEY,
      admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      email TEXT NOT NULL,
      success INTEGER NOT NULL,
      suspicious INTEGER NOT NULL DEFAULT 0,
      ip_address TEXT,
      user_agent TEXT,
      reason TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_login_history_created ON login_history(created_at DESC);

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      city TEXT,
      country TEXT DEFAULT 'Pakistan',
      password_hash TEXT,
      notes TEXT,
      last_activity_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('tour', 'blog')),
      description TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS destinations (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT,
      country TEXT NOT NULL DEFAULT 'Pakistan',
      region TEXT NOT NULL,
      city_or_valley TEXT,
      elevation TEXT,
      best_season TEXT,
      travel_time TEXT,
      coordinates TEXT,
      image TEXT,
      description TEXT NOT NULL,
      travel_guide TEXT,
      highlights_json TEXT NOT NULL DEFAULT '[]',
      rating REAL NOT NULL DEFAULT 4.8,
      featured_on_home INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      seo_title TEXT,
      seo_description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hotels (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      destination_slug TEXT,
      rating REAL NOT NULL DEFAULT 4.7,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      price_per_night INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      image TEXT,
      address TEXT,
      amenities_json TEXT NOT NULL DEFAULT '[]',
      room_types_json TEXT NOT NULL DEFAULT '[]',
      description TEXT,
      featured_on_home INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tours (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      duration TEXT NOT NULL,
      days INTEGER NOT NULL DEFAULT 3,
      price INTEGER NOT NULL CHECK (price >= 0),
      discount_price INTEGER,
      destination TEXT NOT NULL,
      destination_slug TEXT,
      category_slug TEXT DEFAULT 'cultural-adventure',
      difficulty TEXT NOT NULL DEFAULT 'Easy',
      group_size TEXT,
      available_seats INTEGER NOT NULL DEFAULT 12,
      departure_date TEXT,
      return_date TEXT,
      hotel_details TEXT,
      transport_details TEXT,
      image TEXT,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      inclusions_json TEXT NOT NULL DEFAULT '[]',
      exclusions_json TEXT NOT NULL DEFAULT '[]',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.8,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      featured_on_home INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      seo_title TEXT,
      seo_description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tour_itineraries (
      id TEXT PRIMARY KEY,
      tour_id TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      UNIQUE(tour_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      reference_code TEXT NOT NULL UNIQUE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
      booking_type TEXT NOT NULL CHECK (booking_type IN ('tour', 'hotel')),
      tour_id TEXT REFERENCES tours(id) ON DELETE SET NULL,
      hotel_id TEXT REFERENCES hotels(id) ON DELETE SET NULL,
      item_title TEXT NOT NULL,
      travelers INTEGER NOT NULL DEFAULT 1 CHECK (travelers > 0),
      nights INTEGER NOT NULL DEFAULT 1,
      travel_date TEXT NOT NULL,
      total_price INTEGER NOT NULL CHECK (total_price >= 0),
      booking_status TEXT NOT NULL DEFAULT 'Pending' CHECK (booking_status IN ('Pending', 'Confirmed', 'Cancelled', 'Completed')),
      payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid', 'Paid', 'Refunded', 'Failed')),
      admin_notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status);
    CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at DESC);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      transaction_ref TEXT NOT NULL UNIQUE,
      amount INTEGER NOT NULL CHECK (amount >= 0),
      currency TEXT NOT NULL DEFAULT 'PKR',
      payment_method TEXT NOT NULL DEFAULT 'Bank Transfer / Pay on Arrival',
      payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
      refund_status TEXT NOT NULL DEFAULT 'None' CHECK (refund_status IN ('None', 'Requested', 'Processed')),
      gateway_provider TEXT,
      webhook_verified INTEGER NOT NULL DEFAULT 0,
      paid_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      location TEXT,
      trip_title TEXT,
      tour_id TEXT REFERENCES tours(id) ON DELETE SET NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      quote TEXT NOT NULL,
      avatar TEXT,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Reported')),
      featured_testimonial INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      inquiry_type TEXT NOT NULL DEFAULT 'traveler' CHECK (inquiry_type IN ('traveler', 'partner')),
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      valley TEXT,
      property_name TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      reply_status TEXT NOT NULL DEFAULT 'Open' CHECK (reply_status IN ('Open', 'Replied', 'Closed')),
      internal_notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      featured_image TEXT,
      category TEXT NOT NULL DEFAULT 'Travel Guides',
      tags_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Scheduled')),
      published_at TEXT,
      author_name TEXT NOT NULL DEFAULT 'ExploreGB Editorial',
      seo_title TEXT,
      seo_description TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      file_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      folder TEXT NOT NULL DEFAULT 'general',
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      url TEXT NOT NULL UNIQUE,
      alt_text TEXT,
      uploaded_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      admin_email TEXT,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT,
      details_json TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS page_views (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL,
      referrer TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_page_views_created ON page_views(created_at DESC);

    CREATE TABLE IF NOT EXISTS email_logs (
      id TEXT PRIMARY KEY,
      recipient_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      template_type TEXT NOT NULL,
      related_ref TEXT,
      status TEXT NOT NULL CHECK (status IN ('sent', 'logged_unconfigured', 'failed')),
      provider TEXT NOT NULL,
      error_message TEXT,
      html_preview TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_email_logs_created ON email_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS places (
      id TEXT PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id) ON UPDATE CASCADE ON DELETE CASCADE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Cultural Places',
      short_intro TEXT,
      description TEXT NOT NULL,
      address TEXT,
      latitude REAL,
      longitude REAL,
      coordinates TEXT,
      featured_image TEXT,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      amenities_json TEXT NOT NULL DEFAULT '[]',
      activities_json TEXT NOT NULL DEFAULT '[]',
      price_per_night INTEGER,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Published' CHECK (status IN ('Published', 'Draft')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_places_destination ON places(destination_id);
    CREATE INDEX IF NOT EXISTS idx_places_category ON places(category);
    CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);

    CREATE TABLE IF NOT EXISTS place_content_sections (
      id TEXT PRIMARY KEY,
      place_id TEXT NOT NULL REFERENCES places(id) ON UPDATE CASCADE ON DELETE CASCADE,
      heading TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT,
      image_caption TEXT,
      section_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_place_sections_place ON place_content_sections(place_id, section_order);

    CREATE TABLE IF NOT EXISTS place_images (
      id TEXT PRIMARY KEY,
      place_id TEXT NOT NULL REFERENCES places(id) ON UPDATE CASCADE ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      thumbnail_url TEXT,
      caption TEXT,
      alt_text TEXT,
      is_cover INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_place_images_place ON place_images(place_id, display_order);
  `);

  // Non-destructive column upgrades for existing databases
  ensureColumn(db, "places", "best_time_to_visit", "TEXT");
  ensureColumn(db, "places", "visitor_information", "TEXT");
  ensureColumn(db, "destinations", "short_intro", "TEXT");
  ensureColumn(db, "destinations", "gallery_json", "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, "destinations", "display_order", "INTEGER NOT NULL DEFAULT 100");
  ensureColumn(db, "hotels", "destination_id", "TEXT REFERENCES destinations(id) ON UPDATE CASCADE ON DELETE SET NULL");
  ensureColumn(db, "payments", "gateway_session_id", "TEXT");
  ensureColumn(db, "payments", "sender_account", "TEXT");
  ensureColumn(db, "payments", "customer_reference", "TEXT");
  ensureColumn(db, "payments", "proof_url", "TEXT");
  ensureColumn(
    db,
    "payments",
    "verification_status",
    "TEXT NOT NULL DEFAULT 'Unverified'"
  );
}

function seedIfEmpty(db: DatabaseSync) {
  const now = new Date().toISOString();

  // 1. Seed RBAC Roles
  const roleSeeds = [
    {
      id: "super_admin",
      name: "Super Admin",
      description: "Full system access including security, admins, backups, and payments.",
      permissions: ["*"],
    },
    {
      id: "manager",
      name: "Manager",
      description: "Manage tours, destinations, bookings, payments, customers, and reports.",
      permissions: [
        "overview:read",
        "tours:write",
        "destinations:write",
        "bookings:write",
        "customers:read",
        "customers:write",
        "payments:write",
        "reports:read",
        "notifications:read",
        "media:write",
      ],
    },
    {
      id: "editor",
      name: "Editor",
      description: "Manage website CMS, blogs, destinations, reviews, media, and SEO.",
      permissions: [
        "overview:read",
        "cms:write",
        "blogs:write",
        "destinations:write",
        "reviews:write",
        "media:write",
        "seo:write",
        "notifications:read",
      ],
    },
    {
      id: "support_staff",
      name: "Support Staff",
      description: "Manage contact inquiries, customer support notes, and booking statuses.",
      permissions: [
        "overview:read",
        "inquiries:write",
        "bookings:read",
        "bookings:status",
        "customers:read",
        "reviews:write",
        "notifications:read",
      ],
    },
  ];

  const insertRole = db.prepare(
    `INSERT OR IGNORE INTO roles (id, name, description, permissions_json) VALUES (?, ?, ?, ?)`
  );
  for (const r of roleSeeds) {
    insertRole.run(r.id, r.name, r.description, JSON.stringify(r.permissions));
  }

  // 2. Seed Categories
  const catSeeds = [
    { slug: "cultural-adventure", name: "Cultural & Adventure", kind: "tour", desc: "Multi-day valley & heritage itineraries" },
    { slug: "alpine-trekking", name: "Alpine Trekking", kind: "tour", desc: "Meadow, glacier & basecamp treks" },
    { slug: "lake-escapes", name: "Lakes & Valleys", kind: "tour", desc: "Scenic lakeside and valley tours" },
    { slug: "travel-guides", name: "Travel Guides", kind: "blog", desc: "Seasonal road and packing guides for GB" },
    { slug: "heritage-stories", name: "Heritage & Culture", kind: "blog", desc: "Forts, mosques, and Balti/Burusho heritage" },
  ];
  const insertCat = db.prepare(
    `INSERT OR IGNORE INTO categories (id, slug, name, kind, description, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const c of catSeeds) {
    insertCat.run(crypto.randomUUID(), c.slug, c.name, c.kind, c.desc, now);
  }

  // 3. Seed Destinations from existing staticDestinations (preserve existing content)
  const destCount = (db.prepare(`SELECT COUNT(*) as c FROM destinations`).get() as { c: number }).c;
  if (destCount === 0) {
    const insertDest = db.prepare(`
      INSERT OR IGNORE INTO destinations (
        id, slug, name, tagline, country, region, city_or_valley, elevation,
        best_season, travel_time, coordinates, image, description, travel_guide,
        highlights_json, rating, featured_on_home, is_published, seo_title, seo_description,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'Pakistan', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
    `);
    for (const d of staticDestinations) {
      insertDest.run(
        crypto.randomUUID(),
        d.slug,
        d.name,
        d.tagline,
        d.region,
        d.name,
        d.elevation,
        d.bestSeason,
        d.travelTime,
        d.coordinates,
        d.image,
        d.description,
        `Accessible via ${d.travelTime}. Recommended visiting window: ${d.bestSeason}.`,
        JSON.stringify(d.highlights),
        d.rating,
        d.featuredOnHome ? 1 : 0,
        `${d.name} Travel Guide — ExploreGB`,
        d.description.slice(0, 155),
        now,
        now
      );
    }
  }

  // 4. Seed Hotels from existing staticHotels
  const hotelCount = (db.prepare(`SELECT COUNT(*) as c FROM hotels`).get() as { c: number }).c;
  if (hotelCount === 0) {
    const insertHotel = db.prepare(`
      INSERT OR IGNORE INTO hotels (
        id, slug, name, location, destination_slug, rating, reviews_count,
        price_per_night, badge, image, address, amenities_json, room_types_json,
        description, featured_on_home, is_published, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const h of staticHotels) {
      insertHotel.run(
        crypto.randomUUID(),
        h.slug,
        h.name,
        h.location,
        h.destinationSlug,
        h.rating,
        h.reviewsCount,
        h.pricePerNight,
        h.badge,
        h.image,
        h.address,
        JSON.stringify(h.amenities),
        JSON.stringify(h.roomTypes),
        h.description,
        h.featuredOnHome ? 1 : 0,
        now,
        now
      );
    }
  } else {
    const checkRoomStmt = db.prepare(
      `SELECT room_types_json FROM hotels WHERE slug = ?`
    );
    const updRoomStmt = db.prepare(
      `UPDATE hotels SET room_types_json = ?, updated_at = ? WHERE slug = ?`
    );
    for (const h of staticHotels) {
      const existing = checkRoomStmt.get(h.slug) as
        | { room_types_json: string }
        | undefined;
      if (existing && !existing.room_types_json.includes('"image"')) {
        updRoomStmt.run(JSON.stringify(h.roomTypes), now, h.slug);
      }
    }
  }

  // 5. Seed Tour Packages & Itineraries from existing staticTours
  const tourCount = (db.prepare(`SELECT COUNT(*) as c FROM tours`).get() as { c: number }).c;
  if (tourCount === 0) {
    const insertTour = db.prepare(`
      INSERT OR IGNORE INTO tours (
        id, slug, title, duration, days, price, discount_price, destination,
        destination_slug, category_slug, difficulty, group_size, available_seats,
        departure_date, return_date, hotel_details, transport_details, image,
        gallery_json, inclusions_json, exclusions_json, highlights_json,
        description, rating, reviews_count, view_count, featured_on_home,
        is_published, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 12, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?, ?, ?, ?)
    `);
    const insertItin = db.prepare(`
      INSERT OR IGNORE INTO tour_itineraries (id, tour_id, day_number, title, summary)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const t of staticTours) {
      const tourId = crypto.randomUUID();
      insertTour.run(
        tourId,
        t.slug,
        t.title,
        t.duration,
        t.days,
        t.price,
        t.destination,
        t.destinationSlug,
        t.difficulty === "Adventure" ? "alpine-trekking" : "cultural-adventure",
        t.difficulty,
        t.groupSize,
        "Verified mountain hotels & lodges (twin/double occupancy)",
        "Private 4x4 Prado / AC HiAce with experienced mountain driver",
        t.image,
        JSON.stringify([t.image]),
        JSON.stringify(t.inclusions),
        JSON.stringify([
          "Domestic airfare (optional add-on)",
          "Personal trekking equipment & medical insurance",
          "Meals not explicitly listed in inclusions",
        ]),
        JSON.stringify(t.highlights),
        t.description,
        t.rating,
        t.reviewsCount,
        t.featuredOnHome ? 1 : 0,
        `${t.title} — ${t.duration} | ExploreGB`,
        t.description.slice(0, 155),
        now,
        now
      );
      for (const step of t.itinerary) {
        insertItin.run(crypto.randomUUID(), tourId, step.day, step.title, step.summary);
      }
    }
  }

  // 6. Seed Approved Testimonials from existing staticTestimonials
  const revCount = (db.prepare(`SELECT COUNT(*) as c FROM reviews`).get() as { c: number }).c;
  if (revCount === 0) {
    const insertReview = db.prepare(`
      INSERT OR IGNORE INTO reviews (
        id, customer_name, location, trip_title, tour_id, rating, quote, avatar,
        status, featured_testimonial, created_at
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 'Approved', 1, ?)
    `);
    for (const r of staticTestimonials) {
      insertReview.run(
        crypto.randomUUID(),
        r.name,
        r.location,
        r.trip,
        r.rating,
        r.quote,
        r.avatar ?? null,
        now
      );
    }
  }

  // 7. Seed Default Website CMS Settings
  const settingsExist = db
    .prepare(`SELECT key FROM website_settings WHERE key = 'cms'`)
    .get();
  if (!settingsExist) {
    db.prepare(
      `INSERT INTO website_settings (key, value_json, updated_at) VALUES ('cms', ?, ?)`
    ).run(JSON.stringify(DEFAULT_CMS_SETTINGS), now);
  }

  // 8. Seed Existing Local Public Images into Media Library
  const mediaCount = (db.prepare(`SELECT COUNT(*) as c FROM media`).get() as { c: number }).c;
  if (mediaCount === 0) {
    const imgDir = path.join(process.cwd(), "public", "images");
    if (fs.existsSync(imgDir)) {
      const insertMedia = db.prepare(`
        INSERT OR IGNORE INTO media (id, file_name, original_name, folder, mime_type, size_bytes, url, alt_text, uploaded_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
      `);
      for (const fname of fs.readdirSync(imgDir)) {
        if (!/\.(jpe?g|png|webp)$/i.test(fname)) continue;
        const stat = fs.statSync(path.join(imgDir, fname));
        const folder = fname.startsWith("hotel-")
          ? "hotels"
          : fname.startsWith("dest-")
            ? "destinations"
            : "general";
        insertMedia.run(
          crypto.randomUUID(),
          fname,
          fname,
          folder,
          "image/jpeg",
          stat.size,
          `/images/${fname}`,
          fname.replace(/[-_]/g, " ").replace(/\.[^.]+$/, ""),
          now
        );
      }
    }
  }

  // 9. Ensure Main Geographical Destinations Exist (non-destructive)
  const mainDestinationHubs = [
    {
      slug: "khaplu",
      name: "Khaplu",
      tagline: "Balti Royal Heritage & Shyok Valley",
      region: "Ghanche District",
      elevation: "2,600 m",
      bestSeason: "April – October",
      travelTime: "2.5 hrs drive from Skardu",
      coordinates: "35.1611, 76.3372",
      image: "/images/dest-khaplu.jpg",
      description:
        "Historic seat of the Yabgo dynasty in Ghanche, known for Khaplu Palace, 14th-century Chaqchan Mosque, Saling orchards, and granite peaks along the Shyok River.",
      featured: 1,
      order: 1,
    },
    {
      slug: "skardu",
      name: "Skardu",
      tagline: "Emerald Lakes, Alpine Valleys & Karakoram Base",
      region: "Baltistan Division",
      elevation: "2,228 m",
      bestSeason: "April – October",
      travelTime: "1 hr flight from Islamabad / KKH-S1 road",
      coordinates: "35.2971, 75.6333",
      image: "/images/dest-skardu.jpg",
      description:
        "Gateway to K2 and Baltistan's lake basin, home to Upper & Lower Kachura, Shangrila Resort, Satpara Lake, Manthokha Waterfall, and Deosai Plains.",
      featured: 1,
      order: 2,
    },
    {
      slug: "shigar",
      name: "Shigar",
      tagline: "Shigar Fort, Cold Desert & K2 Trailhead",
      region: "Shigar District",
      elevation: "2,260 m",
      bestSeason: "May – October",
      travelTime: "1 hr drive from Skardu",
      coordinates: "35.4258, 75.7364",
      image: "/images/testimonial-fort.jpg",
      description:
        "Fertile Balti river valley linking Sarfaranga Cold Desert dunes, 17th-century Shigar Fort (Fong-Khar), Ambriq Mosque, and the Askole approach to K2.",
      featured: 1,
      order: 3,
    },
    {
      slug: "gilgit",
      name: "Gilgit",
      tagline: "Regional Crossroads, Kargah & Naltar",
      region: "Gilgit Division",
      elevation: "1,500 m",
      bestSeason: "March – November",
      travelTime: "1 hr flight from Islamabad / KKH",
      coordinates: "35.9208, 74.3144",
      image: "/images/dest-gilgit.jpg",
      description:
        "Administrative capital of Gilgit-Baltistan bridging the Gilgit and Hunza rivers, close to Kargah Buddha rock carving, Danyore Bridge, and Naltar Valley.",
      featured: 1,
      order: 4,
    },
    {
      slug: "hunza",
      name: "Hunza",
      tagline: "Forts, Attabad Turquoise Water & Passu Cones",
      region: "Gilgit Division",
      elevation: "2,438 m",
      bestSeason: "March – November",
      travelTime: "2 hrs drive north of Gilgit on KKH",
      coordinates: "36.3167, 74.6500",
      image: "/images/dest-hunza.jpg",
      description:
        "Terraced apricot valley beneath Ultar Sar and Rakaposhi featuring UNESCO-recognized Baltit and Altit forts, Attabad Lake, Passu Cones, and Hussaini Bridge.",
      featured: 1,
      order: 5,
    },
    {
      slug: "nagar",
      name: "Nagar",
      tagline: "Rakaposhi Slopes, Hopar & Rush Glaciers",
      region: "Nagar District",
      elevation: "2,688 m",
      bestSeason: "April – October",
      travelTime: "1.5 hrs drive from Gilgit on KKH",
      coordinates: "36.2692, 74.7361",
      image: "/images/dest-passu.jpg",
      description:
        "Neighboring Hunza across the river, Nagar hosts Rakaposhi Base Camp at Minapin, Hopar (Bualtar) Glacier, and alpine treks to Rush Lake.",
      featured: 1,
      order: 6,
    },
    {
      slug: "astore",
      name: "Astore",
      tagline: "Rama Meadows, Rupal Valley & Deosai Link",
      region: "Diamer Division",
      elevation: "2,546 m",
      bestSeason: "May – October",
      travelTime: "3 hrs drive south of Gilgit",
      coordinates: "35.3667, 74.8500",
      image: "/images/dest-astore.jpg",
      description:
        "Lush alpine pine district leading to Rama Meadows, Rama Lake, the dramatic Rupal Face of Nanga Parbat, and the western ascent into Deosai.",
      featured: 0,
      order: 7,
    },
    {
      slug: "ghizer",
      name: "Ghizer",
      tagline: "Phander Emerald Lakes & Shandur Polo",
      region: "Ghizer District",
      elevation: "2,900 m",
      bestSeason: "May – October",
      travelTime: "4 hrs west of Gilgit",
      coordinates: "36.1714, 72.9469",
      image: "/images/hotel-lake-view.jpg",
      description:
        "Known as the Land of Lakes, Ghizer stretches from Gupis and Khalti Lake to Phander Valley and the Shandur Top polo grounds.",
      featured: 0,
      order: 8,
    },
    {
      slug: "ghanche",
      name: "Ghanche",
      tagline: "Masherbrum, Hushe & Eastern Glaciers",
      region: "Ghanche District",
      elevation: "2,700 m",
      bestSeason: "May – October",
      travelTime: "3 hrs east of Skardu",
      coordinates: "35.3200, 76.3900",
      image: "/images/hero-gb.jpg",
      description:
        "Easternmost district of Gilgit-Baltistan encompassing Hushe Valley, Masherbrum Base Camp, and historic Balti villages along the Shyok basin.",
      featured: 0,
      order: 9,
    },
    {
      slug: "diamer",
      name: "Diamer",
      tagline: "Fairy Meadows, Nanga Parbat & Babusar",
      region: "Diamer District",
      elevation: "3,300 m",
      bestSeason: "May – October",
      travelTime: "2.5 hrs south of Gilgit via Raikot",
      coordinates: "35.4214, 74.5964",
      image: "/images/dest-fairy-meadows.jpg",
      description:
        "Home to Chilas rock carvings along the Indus, Babusar Pass (4,173 m), Raikot Bridge, and the famed meadow camps of Fairy Meadows facing Nanga Parbat.",
      featured: 0,
      order: 10,
    },
    {
      slug: "other-destinations",
      name: "Other Destinations",
      tagline: "Kharmang, Shimshal & Off-Beat Valleys",
      region: "Gilgit-Baltistan",
      elevation: "2,800 m",
      bestSeason: "May – October",
      travelTime: "Overland 4x4 routes",
      coordinates: "35.9500, 75.5000",
      image: "/images/dest-fairy-meadows.jpg",
      description:
        "Remote frontier valleys across Kharmang, Shimshal, and Chapursan featuring waterfalls, high mountain passes, and traditional Pamiri & Balti settlements.",
      featured: 0,
      order: 11,
    },
  ];

  const insertHub = db.prepare(`
    INSERT OR IGNORE INTO destinations (
      id, slug, name, tagline, country, region, city_or_valley, elevation,
      best_season, travel_time, coordinates, image, short_intro, description, travel_guide,
      highlights_json, gallery_json, rating, featured_on_home, is_published, display_order,
      seo_title, seo_description, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'Pakistan', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, 4.8, ?, 1, ?, ?, ?, ?, ?)
  `);
  const updateOrderStmt = db.prepare(
    `UPDATE destinations SET display_order = COALESCE(NULLIF(display_order, 100), ?) WHERE slug = ?`
  );

  for (const hub of mainDestinationHubs) {
    insertHub.run(
      crypto.randomUUID(),
      hub.slug,
      hub.name,
      hub.tagline,
      hub.region,
      hub.name,
      hub.elevation,
      hub.bestSeason,
      hub.travelTime,
      hub.coordinates,
      hub.image,
      hub.tagline,
      hub.description,
      `Access: ${hub.travelTime}. Best season: ${hub.bestSeason}.`,
      JSON.stringify([hub.image]),
      hub.featured,
      hub.order,
      `${hub.name} Destination Guide — ExploreGB`,
      hub.description.slice(0, 155),
      now,
      now
    );
    updateOrderStmt.run(hub.order, hub.slug);
  }

  // Link existing hotels cleanly to their matching destination_id where NULL
  db.exec(`
    UPDATE hotels
    SET destination_id = (
      SELECT d.id FROM destinations d
      WHERE lower(d.slug) = lower(hotels.destination_slug)
         OR lower(d.name) = lower(hotels.location)
      LIMIT 1
    )
    WHERE destination_id IS NULL;
  `);

  // 10. Seed Initial Relational Places mapped to destination_id (only when places table is empty)
  const placeCount = (db.prepare(`SELECT COUNT(*) as c FROM places`).get() as { c: number }).c;
  if (placeCount === 0) {
    const destIdBySlug = (slug: string): string | null => {
      const row = db
        .prepare(`SELECT id FROM destinations WHERE slug = ? LIMIT 1`)
        .get(slug) as { id: string } | undefined;
      return row ? row.id : null;
    };

    const seedPlaces: {
      destSlug: string;
      slug: string;
      name: string;
      category: string;
      shortIntro: string;
      description: string;
      address: string;
      lat: number;
      lng: number;
      image: string;
      gallery: string[];
      featured?: number;
    }[] = [
      // Khaplu
      {
        destSlug: "khaplu",
        slug: "khaplu-palace",
        name: "Khaplu Palace",
        category: "Historical Places",
        shortIntro: "19th-century royal residence of the Yabgo Rajas of Khaplu.",
        description:
          "Built in 1840, Khaplu Palace (Yabgo Khar) combines Tibetan, Kashmiri, and Balti timber-and-stone craftsmanship and serves as a heritage museum overlooking the Shyok River.",
        address: "Palace Road, Khaplu, Ghanche, Gilgit-Baltistan",
        lat: 35.1586,
        lng: 76.3358,
        image: "/images/dest-khaplu.jpg",
        gallery: ["/images/dest-khaplu.jpg", "/images/testimonial-fort.jpg"],
        featured: 1,
      },
      {
        destSlug: "khaplu",
        slug: "chaqchan-mosque-khaplu",
        name: "Chaqchan Mosque",
        category: "Cultural Places",
        shortIntro: "14th-century wooden mosque attributed to Mir Sayyid Ali Hamadani.",
        description:
          "Dating back to 1370 CE, Chaqchan Mosque is one of the oldest surviving mosques in Baltistan, featuring intricate carved walnut pillars and mud-brick architecture.",
        address: "Old Town, Khaplu, Gilgit-Baltistan",
        lat: 35.1619,
        lng: 76.3389,
        image: "/images/testimonial-fort.jpg",
        gallery: ["/images/testimonial-fort.jpg", "/images/dest-khaplu.jpg"],
        featured: 1,
      },
      {
        destSlug: "khaplu",
        slug: "saling-village-khaplu",
        name: "Saling",
        category: "Cultural Places",
        shortIntro: "Terraced orchard village overlooking the Shyok & Saltoro confluence.",
        description:
          "Positioned opposite Khaplu across the Shyok River suspension bridge, Saling offers apricot orchards, fish-breeding ponds, and unobstructed panoramas of K6 and Masherbrum peaks.",
        address: "Saling Road, Khaplu Valley, Ghanche",
        lat: 35.1842,
        lng: 76.3105,
        image: "/images/hotel-hunza-horizon.jpg",
        gallery: ["/images/hotel-hunza-horizon.jpg", "/images/dest-khaplu.jpg"],
      },
      {
        destSlug: "khaplu",
        slug: "thoqsi-khar-khaplu",
        name: "Thoqsi Khar",
        category: "Historical Places",
        shortIntro: "Elevated fortress viewpoint watching over the Khaplu plain.",
        description:
          "Perched above Khaplu Palace along granite cliffs, Thoqsi Khar commands sweeping views of the Shyok river valley, traditional villages, and surrounding mountains.",
        address: "Upper Khaplu Ridge, Ghanche, Gilgit-Baltistan",
        lat: 35.1544,
        lng: 76.3341,
        image: "/images/dest-khaplu.jpg",
        gallery: ["/images/dest-khaplu.jpg"],
      },
      {
        destSlug: "khaplu",
        slug: "haldi-cones-khaplu",
        name: "Haldi Cones",
        category: "Mountains",
        shortIntro: "Jagged granite spires rising dramatically above Hushe & Haldi.",
        description:
          "Iconic needle-sharp granite formations visible along the Shyok and Hushe road east of Khaplu, favored by mountaineers and landscape photographers.",
        address: "Haldi, East of Khaplu, Ghanche District",
        lat: 35.2078,
        lng: 76.4012,
        image: "/images/dest-passu.jpg",
        gallery: ["/images/dest-passu.jpg", "/images/hero-gb.jpg"],
        featured: 1,
      },
      // Skardu
      {
        destSlug: "skardu",
        slug: "shangrila-resort-skardu",
        name: "Shangrila Resort",
        category: "Hotels",
        shortIntro: "Iconic red-roofed lakeside cottages at Lower Kachura.",
        description:
          "Set around heart-shaped Lower Kachura Lake with fruit orchards, boating piers, and landscaped gardens surrounded by granite cliffs.",
        address: "Lower Kachura, Skardu, Gilgit-Baltistan",
        lat: 35.4267,
        lng: 75.4547,
        image: "/images/hotel-lake-view.jpg",
        gallery: ["/images/hotel-lake-view.jpg", "/images/dest-skardu.jpg"],
        featured: 1,
      },
      {
        destSlug: "skardu",
        slug: "upper-kachura-lake",
        name: "Upper Kachura Lake",
        category: "Lakes",
        shortIntro: "Deep emerald alpine lake ringed by wild orchards and pine hills.",
        description:
          "Accessed via a scenic footpath above Lower Kachura, Upper Kachura offers boating, trout dining, and clear mountain reflections in summer.",
        address: "Upper Kachura Village, Skardu, Gilgit-Baltistan",
        lat: 35.4461,
        lng: 75.4442,
        image: "/images/dest-skardu.jpg",
        gallery: ["/images/dest-skardu.jpg", "/images/hotel-lake-view.jpg"],
        featured: 1,
      },
      {
        destSlug: "skardu",
        slug: "lower-kachura-lake",
        name: "Lower Kachura Lake",
        category: "Lakes",
        shortIntro: "Accessible turquoise lake beside Shangrila Gardens in Skardu.",
        description:
          "One of Skardu's best-known freshwater lakes fed by mountain streams, ideal for family walks, photography, and lakeside tea.",
        address: "Kachura Road, Skardu, Gilgit-Baltistan",
        lat: 35.4272,
        lng: 75.4551,
        image: "/images/hotel-lake-view.jpg",
        gallery: ["/images/hotel-lake-view.jpg"],
      },
      {
        destSlug: "skardu",
        slug: "deosai-national-park",
        name: "Deosai National Park",
        category: "Adventure Activities",
        shortIntro: "4,114m high-altitude plateau of wildflowers and Sheosar Lake.",
        description:
          "Known as the Land of Giants, Deosai spans a sweeping summer meadow plateau between Skardu and Astore, famed for Himalayan brown bears and Sheosar Lake.",
        address: "Deosai Road via Sadpara, Skardu, Gilgit-Baltistan",
        lat: 35.0289,
        lng: 75.4856,
        image: "/images/hero-gb.jpg",
        gallery: ["/images/hero-gb.jpg", "/images/dest-astore.jpg"],
        featured: 1,
      },
      {
        destSlug: "skardu",
        slug: "satpara-lake-skardu",
        name: "Satpara Lake",
        category: "Lakes",
        shortIntro: "Glacial reservoir supplying freshwater to Skardu valley.",
        description:
          "Surrounded by rugged granite mountains 20 minutes south of Skardu bazaar on the road leading toward Deosai National Park.",
        address: "Satpara Road, Skardu, Gilgit-Baltistan",
        lat: 35.2389,
        lng: 75.6303,
        image: "/images/dest-skardu.jpg",
        gallery: ["/images/dest-skardu.jpg"],
      },
      {
        destSlug: "skardu",
        slug: "manthoka-waterfall",
        name: "Manthoka Waterfall",
        category: "Waterfalls",
        shortIntro: "180-foot cascading waterfall in Kharmang gorge near Skardu.",
        description:
          "Popular full-day excursion from Skardu featuring towering glacial cascades, trout restaurants, and green picnic terraces.",
        address: "Madhupur, Kharmang Road via Skardu",
        lat: 35.0725,
        lng: 75.9875,
        image: "/images/dest-astore.jpg",
        gallery: ["/images/dest-astore.jpg", "/images/dest-skardu.jpg"],
        featured: 1,
      },
      // Shigar
      {
        destSlug: "shigar",
        slug: "shigar-fort-fong-khar",
        name: "Shigar Fort",
        category: "Historical Places",
        shortIntro: "17th-century Balti palace restored into a heritage museum & lodge.",
        description:
          "Built by the Raja of the Amacha Dynasty in the 17th century atop a massive boulder in Shigar Valley, showcasing stone-and-timber architecture.",
        address: "Fong-Khar, Shigar District, Gilgit-Baltistan",
        lat: 35.4258,
        lng: 75.7364,
        image: "/images/testimonial-fort.jpg",
        gallery: ["/images/testimonial-fort.jpg", "/images/dest-khaplu.jpg"],
        featured: 1,
      },
      {
        destSlug: "shigar",
        slug: "sarfaranga-cold-desert",
        name: "Sarfaranga Cold Desert",
        category: "Adventure Activities",
        shortIntro: "High-altitude sand dunes along the Shigar river basin.",
        description:
          "Wind-swept dunes at over 2,200 meters offering desert jeep rallies, paragliding events, sunset horseback rides, and dramatic snow-peak backdrops.",
        address: "Sarfaranga Road, Shigar Valley, Gilgit-Baltistan",
        lat: 35.3497,
        lng: 75.7242,
        image: "/images/dest-skardu.jpg",
        gallery: ["/images/dest-skardu.jpg", "/images/hero-gb.jpg"],
        featured: 1,
      },
      {
        destSlug: "shigar",
        slug: "ambriq-mosque-shigar",
        name: "Ambriq Mosque",
        category: "Cultural Places",
        shortIntro: "14th-century wooden mosque recognized by UNESCO heritage awards.",
        description:
          "Historic walnut-timber mosque in Shigar Valley famous for intricate latticework and peaceful riverside surroundings.",
        address: "Shigar Town, Shigar District",
        lat: 35.4222,
        lng: 75.7392,
        image: "/images/dest-khaplu.jpg",
        gallery: ["/images/dest-khaplu.jpg"],
      },
      // Hunza
      {
        destSlug: "hunza",
        slug: "altit-fort-hunza",
        name: "Altit Fort",
        category: "Historical Places",
        shortIntro: "Over 900-year-old ancestral fortress rising above the Hunza River.",
        description:
          "Restored ancient seat of the Mirs of Hunza overlooking sheer canyon cliffs above the Hunza River, paired with the Kha Basi royal orchard garden.",
        address: "Altit Village, Karimabad, Hunza",
        lat: 36.3156,
        lng: 74.6828,
        image: "/images/testimonial-fort.jpg",
        gallery: ["/images/testimonial-fort.jpg", "/images/dest-hunza.jpg"],
        featured: 1,
      },
      {
        destSlug: "hunza",
        slug: "baltit-fort-hunza",
        name: "Baltit Fort",
        category: "Historical Places",
        shortIntro: "UNESCO-tentative palace above Karimabad overlooking Rakaposhi.",
        description:
          "Eight-century-foundation Tibetan-style fortress perched above Karimabad Bazaar, now a preserved cultural museum showcasing Hunza royal history.",
        address: "Karimabad, Hunza Valley, Gilgit-Baltistan",
        lat: 36.3256,
        lng: 74.6697,
        image: "/images/dest-hunza.jpg",
        gallery: ["/images/dest-hunza.jpg", "/images/testimonial-fort.jpg"],
        featured: 1,
      },
      {
        destSlug: "hunza",
        slug: "attabad-lake-hunza",
        name: "Attabad Lake",
        category: "Lakes",
        shortIntro: "Deep turquoise mountain lake along Upper Hunza (Gojal).",
        description:
          "Formed in 2010 in Gojal Valley, Attabad Lake is famous for bright turquoise water, boating, jet-skiing, and waterfront lodges along the Karakoram Highway.",
        address: "Attabad, Gojal, Hunza District",
        lat: 36.3328,
        lng: 74.8522,
        image: "/images/hotel-lake-view.jpg",
        gallery: ["/images/hotel-lake-view.jpg", "/images/dest-passu.jpg"],
        featured: 1,
      },
      {
        destSlug: "hunza",
        slug: "passu-cones-hunza",
        name: "Passu Cones",
        category: "Mountains",
        shortIntro: "Iconic jagged cathedral peaks framing Upper Hunza on KKH.",
        description:
          "Rising to 6,106 meters, the Passu Cathedral peaks stand directly beside Passu village and the Batura Glacier corridor.",
        address: "Passu Village, Gojal, Hunza District",
        lat: 36.4694,
        lng: 74.8825,
        image: "/images/dest-passu.jpg",
        gallery: ["/images/dest-passu.jpg", "/images/hero-gb.jpg"],
        featured: 1,
      },
      {
        destSlug: "hunza",
        slug: "hussaini-suspension-bridge",
        name: "Hussaini Suspension Bridge",
        category: "Adventure Activities",
        shortIntro: "Famed cable-and-plank footbridge crossing the Hunza River.",
        description:
          "One of the region's best-known crossing experiences above surging glacial waters of the Hunza River with the Passu Cones directly behind it.",
        address: "Hussaini Village, Gojal, Hunza District",
        lat: 36.4258,
        lng: 74.8806,
        image: "/images/dest-passu.jpg",
        gallery: ["/images/dest-passu.jpg", "/images/dest-hunza.jpg"],
        featured: 1,
      },
      // Gilgit
      {
        destSlug: "gilgit",
        slug: "kargah-buddha-gilgit",
        name: "Kargah Buddha",
        category: "Historical Places",
        shortIntro: "7th-century 50-foot rock-carved Buddha overlooking Kargah Nullah.",
        description:
          "Carved high into granite rock at the mouth of Kargah Valley west of Gilgit city, marking Gilgit's Silk Road Buddhist heritage.",
        address: "Kargah Valley Road, Gilgit",
        lat: 35.9103,
        lng: 74.2414,
        image: "/images/dest-gilgit.jpg",
        gallery: ["/images/dest-gilgit.jpg"],
        featured: 1,
      },
      {
        destSlug: "gilgit",
        slug: "naltar-lakes-gilgit",
        name: "Naltar Lakes",
        category: "Lakes",
        shortIntro: "Three colorful alpine lakes nestled in pine forests north of Gilgit.",
        description:
          "Satrangi, Blue Lake, and Pari Lake sit above Naltar Bala in dense pine woods, famous for vivid mineral waters in summer and skiing in winter.",
        address: "Naltar Valley, Gilgit District",
        lat: 36.1783,
        lng: 74.1731,
        image: "/images/dest-astore.jpg",
        gallery: ["/images/dest-astore.jpg", "/images/dest-gilgit.jpg"],
        featured: 1,
      },
      // Nagar
      {
        destSlug: "nagar",
        slug: "hopar-glacier-nagar",
        name: "Hopar Glacier",
        category: "Adventure Activities",
        shortIntro: "Dramatic accessible valley glacier in Hopar, Nagar.",
        description:
          "Also known as Bualtar Glacier, Hopar offers guided ice walks, views of Rush Peak, and green terraced settlements right alongside the icefield.",
        address: "Hopar Valley, Nagar District",
        lat: 36.2089,
        lng: 74.7775,
        image: "/images/dest-passu.jpg",
        gallery: ["/images/dest-passu.jpg", "/images/dest-hunza.jpg"],
        featured: 1,
      },
      // Astore
      {
        destSlug: "astore",
        slug: "rama-lake-meadows-astore",
        name: "Rama Meadows & Lake",
        category: "Lakes",
        shortIntro: "Fragrant cedar forest meadows and tranquil lake beneath Chongra Peak.",
        description:
          "Rama Meadow sits above Astore valley surrounded by thick pine forests, leading up to serene glacial Rama Lake facing Nanga Parbat's eastern flank.",
        address: "Rama Valley, Astore District",
        lat: 35.3358,
        lng: 74.7908,
        image: "/images/dest-astore.jpg",
        gallery: ["/images/dest-astore.jpg"],
        featured: 1,
      },
      // Ghizer
      {
        destSlug: "ghizer",
        slug: "phander-lake-ghizer",
        name: "Phander Lake",
        category: "Lakes",
        shortIntro: "Emerald river-meadow lake framed by willow trees in Ghizer.",
        description:
          "Famed as Little Kashmir, Phander Valley features calm emerald streams winding across grassy meadows and calm turquoise Phander Lake.",
        address: "Phander Valley, Ghizer District",
        lat: 36.1742,
        lng: 72.9311,
        image: "/images/hotel-lake-view.jpg",
        gallery: ["/images/hotel-lake-view.jpg", "/images/hero-gb.jpg"],
        featured: 1,
      },
      // Ghanche
      {
        destSlug: "ghanche",
        slug: "hushe-valley-ghanche",
        name: "Hushe Valley",
        category: "Mountains",
        shortIntro: "Alpine village gateway to Masherbrum, K6, K7, and Gondogoro La.",
        description:
          "One of Pakistan's premier high-mountain climbing valleys, located northeast of Khaplu in Ghanche District.",
        address: "Hushe, Ghanche District, Gilgit-Baltistan",
        lat: 35.4394,
        lng: 76.3653,
        image: "/images/hero-gb.jpg",
        gallery: ["/images/hero-gb.jpg", "/images/dest-khaplu.jpg"],
        featured: 1,
      },
      // Diamer
      {
        destSlug: "diamer",
        slug: "fairy-meadows-diamer",
        name: "Fairy Meadows",
        category: "Mountains",
        shortIntro: "Iconic 3,300m alpine pasture directly facing Nanga Parbat.",
        description:
          "Accessed via 4x4 jeep from Raikot Bridge and a forested trail, Fairy Meadows offers unforgettable front-row sunrise views of Nanga Parbat (8,126 m).",
        address: "Fairy Meadows, Diamer District",
        lat: 35.3883,
        lng: 74.5767,
        image: "/images/dest-fairy-meadows.jpg",
        gallery: ["/images/dest-fairy-meadows.jpg", "/images/hero-gb.jpg"],
        featured: 1,
      },
      // Other Destinations
      {
        destSlug: "other-destinations",
        slug: "shimshal-valley",
        name: "Shimshal Valley",
        category: "Cultural Places",
        shortIntro: "High-altitude Pamiri mountaineering village in northernmost GB.",
        description:
          "Reached via a dramatic gorge road off the Karakoram Highway near Passu, Shimshal is home to Wakhi mountaineers and alpine yak pastures.",
        address: "Shimshal, Upper Hunza / GB Border",
        lat: 36.4408,
        lng: 75.3358,
        image: "/images/dest-passu.jpg",
        gallery: ["/images/dest-passu.jpg"],
        featured: 1,
      },
    ];

    const insertPlace = db.prepare(`
      INSERT OR IGNORE INTO places (
        id, destination_id, name, slug, category, short_intro, description,
        address, latitude, longitude, coordinates, featured_image, gallery_json,
        is_featured, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Published', ?, ?)
    `);

    for (const p of seedPlaces) {
      const destId = destIdBySlug(p.destSlug);
      if (!destId) continue;
      insertPlace.run(
        crypto.randomUUID(),
        destId,
        p.name,
        p.slug,
        p.category,
        p.shortIntro,
        p.description,
        p.address,
        p.lat,
        p.lng,
        `${p.lat}, ${p.lng}`,
        p.image,
        JSON.stringify(p.gallery),
        p.featured ? 1 : 0,
        now,
        now
      );
    }
  }

  // 11. Normalize clean place slugs & non-destructively backfill place_images and place_content_sections
  const slugUpgrades: Array<[string, string]> = [
    ["chaqchan-mosque-khaplu", "chaqchan-mosque"],
    ["saling-village-khaplu", "saling"],
    ["thoqsi-khar-khaplu", "thoqsi-khar"],
    ["haldi-cones-khaplu", "haldi-cones"],
    ["shangrila-resort-skardu", "shangrila-resort"],
    ["satpara-lake-skardu", "satpara-lake"],
    ["shigar-fort-fong-khar", "shigar-fort"],
    ["ambriq-mosque-shigar", "ambriq-mosque"],
    ["altit-fort-hunza", "altit-fort"],
    ["baltit-fort-hunza", "baltit-fort"],
    ["attabad-lake-hunza", "attabad-lake"],
    ["passu-cones-hunza", "passu-cones"],
    ["kargah-buddha-gilgit", "kargah-buddha"],
    ["naltar-lakes-gilgit", "naltar-lakes"],
    ["hopar-glacier-nagar", "hopar-glacier"],
    ["rama-lake-meadows-astore", "rama-meadows-lake"],
    ["phander-lake-ghizer", "phander-lake"],
    ["hushe-valley-ghanche", "hushe-valley"],
    ["fairy-meadows-diamer", "fairy-meadows"],
  ];
  const checkSlugExists = db.prepare(`SELECT id FROM places WHERE slug = ?`);
  const updateSlugStmt = db.prepare(`UPDATE places SET slug = ? WHERE slug = ?`);
  for (const [oldSlug, newSlug] of slugUpgrades) {
    if (!checkSlugExists.get(newSlug)) {
      updateSlugStmt.run(newSlug, oldSlug);
    }
  }

  const allPlacesRows = db
    .prepare(
      `SELECT p.*, d.name AS destination_name FROM places p LEFT JOIN destinations d ON d.id = p.destination_id`
    )
    .all() as Array<Record<string, unknown>>;

  const countImagesStmt = db.prepare(`SELECT COUNT(*) AS cnt FROM place_images WHERE place_id = ?`);
  const insertPlaceImage = db.prepare(`
    INSERT INTO place_images (
      id, place_id, image_url, thumbnail_url, caption, alt_text, is_cover, display_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const countSectionsStmt = db.prepare(`SELECT COUNT(*) AS cnt FROM place_content_sections WHERE place_id = ?`);
  const insertPlaceSection = db.prepare(`
    INSERT INTO place_content_sections (
      id, place_id, heading, content, image_url, image_caption, section_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const richPlaceDefaults: Record<
    string,
    {
      bestTime: string;
      visitorInfo: string;
      sections: Array<{
        heading: string;
        content: string;
        imageUrl?: string;
        imageCaption?: string;
      }>;
    }
  > = {
    "chaqchan-mosque": {
      bestTime: "April to October (Apricot blossom in April; golden foliage in October).",
      visitorInfo:
        "Modest attire is requested when entering the mosque grounds. Shoes must be removed outside the prayer hall. Morning light offers the clearest architectural photography of the wooden facade. Located within walking distance of Khaplu town center.",
      sections: [
        {
          heading: "Historical Background",
          content:
            "<p>Built in <strong>1370 CE (772 AH)</strong>, Chaqchan Mosque marks the historic transition of Baltistan from Buddhism to Islam and is traditionally attributed to the revered Sufi scholar <strong>Mir Sayyid Ali Hamadani (Shah-e-Hamadan)</strong>.</p><p>Standing for more than six centuries in the heart of Khaplu, the structure preserves early Islamic wooden mosque traditions blended cleanly with indigenous Tibetan and Kashmir craft idioms.</p>",
          imageUrl: "/images/testimonial-fort.jpg",
          imageCaption: "Timber stonework & historic façade in Baltistan heritage style",
        },
        {
          heading: "Architecture & Craftsmanship",
          content:
            "<p>Constructed using hand-dressed stone slabs, sundried mud bricks, and seasoned cedar and walnut timber, Chaqchan Mosque features a multi-column hypostyle prayer hall supporting heavy carved beams without iron nails.</p><ul><li><strong>Carved Capitals & Latticework:</strong> Geometric floral motifs adorn the pillars and jali screens.</li><li><strong>Winter Prayer Chamber:</strong> Thick adobe walls provide natural insulation through harsh Himalayan winters.</li></ul>",
        },
        {
          heading: "Cultural Importance & Facts",
          content:
            "<p>Chaqchan Mosque remains an active congregational sanctuary and architectural cornerstone of Ghanche District. Conservation teams have carefully stabilized its structural timber and mud plaster while preserving authentic historic joinery.</p>",
        },
      ],
    },
    "khaplu-palace": {
      bestTime: "March to November; clearest Karakoram views appear September–October.",
      visitorInfo:
        "Open daily for heritage tours and boutique dining. Modest footwear recommended for ascending the timber staircases and courtyards. Approximately 2.5 hours east of Skardu along the scenic Shyok River valley.",
      sections: [
        {
          heading: "Historical Background",
          content:
            "<p>Completed in <strong>1840 CE</strong> under Raja Daulat Ali Khan of the <strong>Yabgo Dynasty</strong>, Khaplu Palace (Yabgo Khar) served as the administrative and royal seat of the Khaplu kingdom.</p><p>Its fortified position overlooking the confluence of the Shyok River plain made it one of Baltistan's most prestigious nineteenth-century residences.</p>",
          imageUrl: "/images/dest-khaplu.jpg",
          imageCaption: "Khaplu Palace rising above the surrounding valley orchards",
        },
        {
          heading: "Architecture & Heritage",
          content:
            "<p>Four terraced stories showcase Kashmiri wooden balconies (<em>pinjrakari</em>), Tibetan stone foundations, and Central Asian painted ceilings. Restored by the Aga Khan Cultural Service Pakistan, the palace earned a <strong>UNESCO Asia-Pacific Heritage Award</strong> and operates today as both a living museum and heritage residence.</p>",
        },
      ],
    },
    "shangrila-resort": {
      bestTime: "April to October for turquoise lake reflections and orchard blooms.",
      visitorInfo:
        "Day-visitor garden passes and overnight lakefront bookings are both available. Roughly 25 minutes from Skardu Airport via Kachura Road. Boat rides and lakeside trails operate during daylight hours.",
      sections: [
        {
          heading: "Historical Background",
          content:
            "<p>Founded in <strong>1983</strong> by Brigadier (Retd.) Muhammad Aslam Khan beside heart-shaped Lower Kachura Lake, Shangrila Resort helped introduce modern alpine lakeside hospitality to Baltistan.</p>",
        },
        {
          heading: "Setting & Experiences",
          content:
            "<p>Surrounded by weeping willows, cherry orchards, and steep granite walls, the resort connects easily on foot toward Upper Kachura Lake and Skardu's dramatic Indus river gorges.</p>",
        },
      ],
    },
    "altit-fort": {
      bestTime: "April to October (Cherry & apricot blossom in spring; amber autumn slopes).",
      visitorInfo:
        "Guided heritage tours run throughout the day. Tickets are collected at the fort entrance adjacent to Kha Basi royal garden. Comfortable walking shoes are advised for narrow cobblestone lanes.",
      sections: [
        {
          heading: "Historical Background",
          content:
            "<p>Originally dating back more than <strong>900 years</strong> (with the Shikari watchtower among the oldest standing structures in Gilgit-Baltistan), Altit Fort housed the hereditary <strong>Mirs of Hunza</strong> long before the construction of Baltit Fort.</p>",
        },
        {
          heading: "Kha Basi Gardens & Craft Training",
          content:
            "<p>Adjacent to the fortress lies <strong>Kha Basi</strong>, the historic royal apricot garden, alongside women-led traditional woodworking and heritage enterprises overlooking the roaring Hunza River gorge 300 meters below.</p>",
        },
      ],
    },
    "shigar-fort": {
      bestTime: "April to October for orchard blossoms and mountain clarity.",
      visitorInfo:
        "Guided museum tours cover the Amacha audience hall, rooftop terrace, and stone-boulder foundation. Located 45 minutes north of Skardu city across the Indus and Shigar rivers.",
      sections: [
        {
          heading: "Historical Background",
          content:
            "<p>Built in the <strong>17th century</strong> by Hassan Khan, 20th ruler of the <strong>Amacha Dynasty</strong>, Shigar Fort (<em>Fong-Khar</em>, meaning Palace on the Rock) stands directly atop a massive natural boulder beside a glacial mountain stream.</p>",
        },
        {
          heading: "Architecture & Conservation",
          content:
            "<p>Constructed in earthquake-resilient timber-laced stone masonry (<em>cator-and-cribbage</em>), the palace was meticulously conserved into a museum and heritage lodge blending historical preservation with Balti woodwork.</p>",
        },
      ],
    },
  };

  const updateMetaStmt = db.prepare(
    `UPDATE places SET best_time_to_visit = COALESCE(NULLIF(best_time_to_visit, ''), ?), visitor_information = COALESCE(NULLIF(visitor_information, ''), ?) WHERE id = ?`
  );

  for (const row of allPlacesRows) {
    const placeId = String(row.id);
    const placeName = String(row.name || "Place");
    const placeSlug = String(row.slug || "");
    const destName = String(row.destination_name || "Gilgit-Baltistan");
    const featuredImg = String(row.featured_image || "/images/dest-hunza.jpg");

    const imgCount = (countImagesStmt.get(placeId) as { cnt: number }).cnt;
    if (imgCount === 0) {
      let galleryArr: string[] = [];
      try {
        const parsed = JSON.parse(String(row.gallery_json || "[]"));
        if (Array.isArray(parsed)) galleryArr = parsed.map(String).filter(Boolean);
      } catch {
        galleryArr = [];
      }
      const uniqueImgs = Array.from(new Set([featuredImg, ...galleryArr].filter(Boolean)));
      uniqueImgs.forEach((imgUrl, idx) => {
        insertPlaceImage.run(
          crypto.randomUUID(),
          placeId,
          imgUrl,
          imgUrl,
          idx === 0 ? `${placeName} main view` : `${placeName} gallery view ${idx + 1}`,
          `${placeName} in ${destName}, Gilgit-Baltistan`,
          idx === 0 ? 1 : 0,
          idx,
          now
        );
      });
    }

    const richMeta = richPlaceDefaults[placeSlug];
    const defaultBestTime =
      richMeta?.bestTime ||
      "April to October for clear valley roads, moderate mountain weather, and full trail access.";
    const defaultVisitorInfo =
      richMeta?.visitorInfo ||
      `Accessible from ${destName} town center. Carry warm layers for high-altitude evenings, wear comfortable walking footwear, and check local weather or road advisories prior to departure.`;
    updateMetaStmt.run(defaultBestTime, defaultVisitorInfo, placeId);

    const secCount = (countSectionsStmt.get(placeId) as { cnt: number }).cnt;
    if (secCount === 0) {
      const sectionsToInsert = richMeta?.sections ?? [
        {
          heading: "Historical & Cultural Background",
          content: `<p>${String(row.description || `${placeName} is an iconic destination in ${destName}, Gilgit-Baltistan.`)}</p><p>Visitors traveling through <strong>${destName}</strong> appreciate ${placeName} for its authentic alpine scenery, local heritage, and welcoming mountain hospitality.</p>`,
        },
        {
          heading: "Visitor Tips & Local Access",
          content: `<p>Located at <strong>${String(row.address || destName)}</strong>, ${placeName} is best explored early in the morning or during golden hour for clear views and gentle lighting.</p>`,
        },
      ];
      sectionsToInsert.forEach((sec, idx) => {
        insertPlaceSection.run(
          crypto.randomUUID(),
          placeId,
          sec.heading,
          sec.content,
          sec.imageUrl ?? null,
          sec.imageCaption ?? null,
          idx,
          now,
          now
        );
      });
    }
  }
}

const globalForDb = globalThis as { __exploregb_sqlite?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (!globalForDb.__exploregb_sqlite) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    seedIfEmpty(db);
    globalForDb.__exploregb_sqlite = db;
  }
  return globalForDb.__exploregb_sqlite;
}

export function getDbFilePath(): string {
  return DB_PATH;
}
