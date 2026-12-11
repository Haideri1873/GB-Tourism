-- ============================================================================
-- ExploreGB — Enterprise Tourism Management System
-- PostgreSQL / Supabase Production Schema with Row Level Security (RLS)
-- Includes all 25 tables reconciled for Vercel + Supabase deployment
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. ROLES & PERMISSIONS
CREATE TABLE IF NOT EXISTS public.roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ADMIN USERS
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES public.roles(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified BOOLEAN NOT NULL DEFAULT TRUE,
  verification_token TEXT,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_secret TEXT,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON public.admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON public.admin_users(role_id);

-- 3. ADMIN SESSIONS
CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON public.admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON public.admin_sessions(token_hash);

-- 4. LOGIN HISTORY
CREATE TABLE IF NOT EXISTS public.login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  success BOOLEAN NOT NULL,
  suspicious BOOLEAN NOT NULL DEFAULT FALSE,
  ip_address TEXT,
  user_agent TEXT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_login_history_created ON public.login_history(created_at DESC);

-- 5. PASSWORD RESETS
CREATE TABLE IF NOT EXISTS public.password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_resets_admin ON public.password_resets(admin_id);

-- 6. CUSTOMERS
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  city TEXT,
  country TEXT DEFAULT 'Pakistan',
  password_hash TEXT,
  notes TEXT,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_created ON public.customers(created_at DESC);

-- 7. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('tour', 'blog')),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. DESTINATIONS
CREATE TABLE IF NOT EXISTS public.destinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  short_intro TEXT,
  country TEXT NOT NULL DEFAULT 'Pakistan',
  region TEXT NOT NULL,
  city_or_valley TEXT,
  elevation TEXT,
  best_season TEXT,
  travel_time TEXT,
  coordinates TEXT,
  image TEXT,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 100,
  description TEXT NOT NULL,
  travel_guide TEXT,
  highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  featured_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_destinations_slug ON public.destinations(slug);
CREATE INDEX IF NOT EXISTS idx_destinations_published ON public.destinations(is_published);

-- 9. HOTELS
CREATE TABLE IF NOT EXISTS public.hotels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  destination_id UUID REFERENCES public.destinations(id) ON UPDATE CASCADE ON DELETE SET NULL,
  destination_slug TEXT,
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.7 CHECK (rating >= 0 AND rating <= 5),
  reviews_count INTEGER NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  price_per_night INTEGER NOT NULL DEFAULT 0 CHECK (price_per_night >= 0),
  badge TEXT,
  image TEXT,
  address TEXT,
  amenities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  room_types_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  featured_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hotels_location ON public.hotels(location);
CREATE INDEX IF NOT EXISTS idx_hotels_published ON public.hotels(is_published);

-- 10. TOURS
CREATE TABLE IF NOT EXISTS public.tours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  duration TEXT NOT NULL,
  days INTEGER NOT NULL DEFAULT 3 CHECK (days > 0),
  price INTEGER NOT NULL CHECK (price >= 0),
  discount_price INTEGER CHECK (discount_price IS NULL OR discount_price >= 0),
  destination TEXT NOT NULL,
  destination_slug TEXT,
  category_slug TEXT DEFAULT 'cultural-adventure',
  difficulty TEXT NOT NULL DEFAULT 'Easy',
  group_size TEXT,
  available_seats INTEGER NOT NULL DEFAULT 12 CHECK (available_seats >= 0),
  departure_date DATE,
  return_date DATE,
  hotel_details TEXT,
  transport_details TEXT,
  image TEXT,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  inclusions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  exclusions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT NOT NULL,
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
  reviews_count INTEGER NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  featured_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tours_slug ON public.tours(slug);
CREATE INDEX IF NOT EXISTS idx_tours_published ON public.tours(is_published);
CREATE INDEX IF NOT EXISTS idx_tours_views ON public.tours(view_count DESC);

-- 11. TOUR ITINERARIES
CREATE TABLE IF NOT EXISTS public.tour_itineraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL CHECK (day_number > 0),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  UNIQUE(tour_id, day_number)
);
CREATE INDEX IF NOT EXISTS idx_itineraries_tour ON public.tour_itineraries(tour_id);

-- 12. BOOKINGS
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  booking_type TEXT NOT NULL CHECK (booking_type IN ('tour', 'hotel')),
  tour_id UUID REFERENCES public.tours(id) ON DELETE SET NULL,
  hotel_id UUID REFERENCES public.hotels(id) ON DELETE SET NULL,
  item_title TEXT NOT NULL,
  travelers INTEGER NOT NULL DEFAULT 1 CHECK (travelers > 0),
  nights INTEGER NOT NULL DEFAULT 1 CHECK (nights > 0),
  travel_date DATE NOT NULL,
  total_price INTEGER NOT NULL CHECK (total_price >= 0),
  booking_status TEXT NOT NULL DEFAULT 'Pending' CHECK (booking_status IN ('Pending', 'Confirmed', 'Cancelled', 'Completed')),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid', 'Paid', 'Refunded', 'Failed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(booking_status);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON public.bookings(created_at DESC);

-- 13. PAYMENTS (Never stores card numbers or CVV)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  transaction_ref TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'PKR',
  payment_method TEXT NOT NULL DEFAULT 'Bank Transfer / Pay on Arrival',
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  refund_status TEXT NOT NULL DEFAULT 'None' CHECK (refund_status IN ('None', 'Requested', 'Processed')),
  gateway_provider TEXT,
  gateway_session_id TEXT,
  sender_account TEXT,
  customer_reference TEXT,
  proof_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Unverified' CHECK (verification_status IN ('Unverified', 'Submitted', 'Verified', 'Rejected')),
  webhook_verified BOOLEAN NOT NULL DEFAULT FALSE,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON public.payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_payments_verification ON public.payments(verification_status);

-- 14. REVIEWS & TESTIMONIALS
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  location TEXT,
  trip_title TEXT,
  tour_id UUID REFERENCES public.tours(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  quote TEXT NOT NULL,
  avatar TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Reported')),
  featured_testimonial BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON public.reviews(status);

-- 15. INQUIRIES
CREATE TABLE IF NOT EXISTS public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL DEFAULT 'traveler' CHECK (inquiry_type IN ('traveler', 'partner')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  valley TEXT,
  property_name TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  reply_status TEXT NOT NULL DEFAULT 'Open' CHECK (reply_status IN ('Open', 'Replied', 'Closed')),
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inquiries_read ON public.inquiries(is_read);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON public.inquiries(created_at DESC);

-- 16. BLOG POSTS
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  featured_image TEXT,
  category TEXT NOT NULL DEFAULT 'Travel Guides',
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Scheduled')),
  published_at TIMESTAMPTZ,
  author_name TEXT NOT NULL DEFAULT 'ExploreGB Editorial',
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_blog_slug ON public.blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_status ON public.blog_posts(status);

-- 17. MEDIA LIBRARY
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  folder TEXT NOT NULL DEFAULT 'general',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
  url TEXT NOT NULL UNIQUE,
  alt_text TEXT,
  uploaded_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_media_folder ON public.media(folder);

-- 18. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(is_read);

-- 19. WEBSITE SETTINGS (CMS & Payment Gateway settings)
CREATE TABLE IF NOT EXISTS public.website_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  admin_email TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details_json JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 21. PAGE VIEWS
CREATE TABLE IF NOT EXISTS public.page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  path TEXT NOT NULL,
  referrer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON public.page_views(path);
CREATE INDEX IF NOT EXISTS idx_page_views_created ON public.page_views(created_at DESC);

-- 22. TRANSACTIONAL EMAIL LOGS
CREATE TABLE IF NOT EXISTS public.email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  template_type TEXT NOT NULL,
  related_ref TEXT,
  status TEXT NOT NULL CHECK (status IN ('sent', 'logged_unconfigured', 'failed')),
  provider TEXT NOT NULL,
  error_message TEXT,
  html_preview TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_logs_created ON public.email_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_logs_ref ON public.email_logs(related_ref);

-- 23. PLACES
CREATE TABLE IF NOT EXISTS public.places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID NOT NULL REFERENCES public.destinations(id) ON UPDATE CASCADE ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'Cultural Places',
  short_intro TEXT,
  description TEXT NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  coordinates TEXT,
  best_time_to_visit TEXT,
  visitor_information TEXT,
  featured_image TEXT,
  gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  amenities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  activities_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  price_per_night INTEGER,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Published' CHECK (status IN ('Published', 'Draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_places_destination ON public.places(destination_id);
CREATE INDEX IF NOT EXISTS idx_places_category ON public.places(category);
CREATE INDEX IF NOT EXISTS idx_places_status ON public.places(status);

-- 24. PLACE CONTENT SECTIONS
CREATE TABLE IF NOT EXISTS public.place_content_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID NOT NULL REFERENCES public.places(id) ON UPDATE CASCADE ON DELETE CASCADE,
  heading TEXT NOT NULL,
  content TEXT NOT NULL,
  image_url TEXT,
  image_caption TEXT,
  section_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_place_sections_place ON public.place_content_sections(place_id, section_order);

-- 25. PLACE IMAGES
CREATE TABLE IF NOT EXISTS public.place_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID NOT NULL REFERENCES public.places(id) ON UPDATE CASCADE ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  alt_text TEXT,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_place_images_place ON public.place_images(place_id, display_order);

-- Non-destructive column reconciliation if tables were created from an earlier schema version
ALTER TABLE public.destinations ADD COLUMN IF NOT EXISTS short_intro TEXT;
ALTER TABLE public.destinations ADD COLUMN IF NOT EXISTS gallery_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.destinations ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 100;
ALTER TABLE public.hotels ADD COLUMN IF NOT EXISTS destination_id UUID REFERENCES public.destinations(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS best_time_to_visit TEXT;
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS visitor_information TEXT;

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DROP TRIGGER IF EXISTS trg_admin_users_updated ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated BEFORE UPDATE ON public.admin_users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated ON public.customers;
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_destinations_updated ON public.destinations;
CREATE TRIGGER trg_destinations_updated BEFORE UPDATE ON public.destinations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_hotels_updated ON public.hotels;
CREATE TRIGGER trg_hotels_updated BEFORE UPDATE ON public.hotels FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tours_updated ON public.tours;
CREATE TRIGGER trg_tours_updated BEFORE UPDATE ON public.tours FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated ON public.bookings;
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_blog_posts_updated ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_website_settings_updated ON public.website_settings;
CREATE TRIGGER trg_website_settings_updated BEFORE UPDATE ON public.website_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_places_updated ON public.places;
CREATE TRIGGER trg_places_updated BEFORE UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_place_sections_updated ON public.place_content_sections;
CREATE TRIGGER trg_place_sections_updated BEFORE UPDATE ON public.place_content_sections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) ON ALL 25 TABLES
-- ============================================================================
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tour_itineraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_content_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.place_images ENABLE ROW LEVEL SECURITY;

-- Public read policies (strictly published/approved public content only)
DROP POLICY IF EXISTS "Public read published destinations" ON public.destinations;
CREATE POLICY "Public read published destinations"
  ON public.destinations FOR SELECT TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Public read published hotels" ON public.hotels;
CREATE POLICY "Public read published hotels"
  ON public.hotels FOR SELECT TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Public read published tours" ON public.tours;
CREATE POLICY "Public read published tours"
  ON public.tours FOR SELECT TO anon, authenticated
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Public read tour itineraries" ON public.tour_itineraries;
CREATE POLICY "Public read tour itineraries"
  ON public.tour_itineraries FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tours t
      WHERE t.id = tour_itineraries.tour_id AND t.is_published = TRUE
    )
  );

DROP POLICY IF EXISTS "Public read approved reviews" ON public.reviews;
CREATE POLICY "Public read approved reviews"
  ON public.reviews FOR SELECT TO anon, authenticated
  USING (status = 'Approved');

DROP POLICY IF EXISTS "Public read published blogs" ON public.blog_posts;
CREATE POLICY "Public read published blogs"
  ON public.blog_posts FOR SELECT TO anon, authenticated
  USING (status = 'Published' AND (published_at IS NULL OR published_at <= NOW()));

DROP POLICY IF EXISTS "Public read cms settings" ON public.website_settings;
CREATE POLICY "Public read cms settings"
  ON public.website_settings FOR SELECT TO anon, authenticated
  USING (key = 'cms');

DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Public read non-receipt media" ON public.media;
CREATE POLICY "Public read non-receipt media"
  ON public.media FOR SELECT TO anon, authenticated
  USING (folder <> 'receipts');

DROP POLICY IF EXISTS "Public read published places" ON public.places;
CREATE POLICY "Public read published places"
  ON public.places FOR SELECT TO anon, authenticated
  USING (status = 'Published');

DROP POLICY IF EXISTS "Public read place content sections" ON public.place_content_sections;
CREATE POLICY "Public read place content sections"
  ON public.place_content_sections FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.places p
      WHERE p.id = place_content_sections.place_id AND p.status = 'Published'
    )
  );

DROP POLICY IF EXISTS "Public read place images" ON public.place_images;
CREATE POLICY "Public read place images"
  ON public.place_images FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.places p
      WHERE p.id = place_images.place_id AND p.status = 'Published'
    )
  );

-- Public write policies (controlled inserts only; reads stay private)
DROP POLICY IF EXISTS "Public submit inquiry" ON public.inquiries;
CREATE POLICY "Public submit inquiry"
  ON public.inquiries FOR INSERT TO anon, authenticated
  WITH CHECK (is_read = FALSE AND reply_status = 'Open');

DROP POLICY IF EXISTS "Public track page view" ON public.page_views;
CREATE POLICY "Public track page view"
  ON public.page_views FOR INSERT TO anon, authenticated
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Public submit pending review" ON public.reviews;
CREATE POLICY "Public submit pending review"
  ON public.reviews FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'Pending' AND featured_testimonial = FALSE);
