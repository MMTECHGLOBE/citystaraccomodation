-- =============================================================================
-- TRAVEL VIEW HOTEL MULTI-BRANCH HOSPITALITY PLATFORM (V2) - PHASE 1 MIGRATION
-- Migration: 20261127000001_multi_branch_platform_v2.sql
-- Entities: branches, branch_departments, staff_profiles, room_categories,
--           rooms, bookings, payments, housekeeping_logs
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE department_key AS ENUM (
    'admin',
    'front_desk',
    'procurement',
    'kitchen',
    'food_and_beverage',
    'housekeeping',
    'maintenance',
    'accounts'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE staff_role AS ENUM (
    'super_admin',
    'corporate_viewer',
    'branch_manager',
    'front_desk',
    'housekeeping',
    'accounts',
    'kitchen',
    'procurement',
    'food_and_beverage'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE v2_room_status AS ENUM (
    'AVAILABLE',
    'OCCUPIED',
    'DIRTY',
    'MAINTENANCE'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE booking_payment_method AS ENUM (
    'PAYSTACK',
    'PAY_AT_HOTEL'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE booking_payment_status AS ENUM (
    'PENDING',
    'PAID',
    'PARTIAL',
    'REFUNDED',
    'FAILED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE v2_booking_status AS ENUM (
    'PENDING_PAYMENT',
    'CONFIRMED',
    'CHECKED_IN',
    'CHECKED_OUT',
    'CANCELLED',
    'EXPIRED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE transaction_method AS ENUM (
    'PAYSTACK',
    'POS',
    'BANK_TRANSFER',
    'CASH'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE transaction_status AS ENUM (
    'SUCCESS',
    'PENDING',
    'FAILED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE housekeeping_status AS ENUM (
    'DIRTY_ALERT',
    'IN_PROGRESS',
    'CLEANED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 1B. SAFELY ARCHIVE LEGACY V1 TABLES (ZERO DATA LOSS) IF PRESENT
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  -- Archive v1 payments if it lacks v2 `branch_id` column
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'payments'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'branch_id'
  ) THEN
    ALTER TABLE public.payments RENAME TO legacy_v1_payments;
  END IF;

  -- Archive v1 bookings if it lacks v2 `booking_ref` column
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'bookings'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'bookings' AND column_name = 'booking_ref'
  ) THEN
    ALTER TABLE public.bookings RENAME TO legacy_v1_bookings;
  END IF;

  -- Archive v1 rooms if it lacks v2 `category_id` column
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'rooms'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'rooms' AND column_name = 'category_id'
  ) THEN
    ALTER TABLE public.rooms RENAME TO legacy_v1_rooms;
  END IF;

  -- Archive v1 branches if it lacks v2 `slug` column
  IF EXISTS (
    SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'branches'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'branches' AND column_name = 'slug'
  ) THEN
    ALTER TABLE public.branches RENAME TO legacy_v1_branches;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  state VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(150) NOT NULL,
  description TEXT,
  hero_image TEXT,
  gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  policies JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ensure columns exist if upgrading an older branches table
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS slug VARCHAR(80);
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS hero_image TEXT;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS policies JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS uq_branches_slug ON public.branches(slug) WHERE slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_branches_is_active ON public.branches(is_active);

CREATE TABLE IF NOT EXISTS public.branch_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  department_key department_key NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_branch_departments_branch_key UNIQUE (branch_id, department_key)
);
CREATE INDEX IF NOT EXISTS idx_branch_departments_branch_id ON public.branch_departments(branch_id);

CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id UUID PRIMARY KEY, -- matches Supabase auth.users.id
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  department_id UUID REFERENCES public.branch_departments(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  phone VARCHAR(40),
  role staff_role NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  invited_by UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_corporate_roles_null_branch CHECK (
    (role IN ('super_admin', 'corporate_viewer') AND branch_id IS NULL)
    OR (role NOT IN ('super_admin', 'corporate_viewer') AND branch_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_branch_id ON public.staff_profiles(branch_id);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_role ON public.staff_profiles(role);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_is_active ON public.staff_profiles(is_active);

CREATE TABLE IF NOT EXISTS public.room_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT,
  base_price_per_night DECIMAL(12, 2) NOT NULL CHECK (base_price_per_night > 0),
  max_guests INTEGER NOT NULL DEFAULT 2 CHECK (max_guests >= 1),
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  images TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_room_categories_branch_slug UNIQUE (branch_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_room_categories_branch_active ON public.room_categories(branch_id, is_active);

CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.room_categories(id) ON DELETE RESTRICT,
  room_number VARCHAR(30) NOT NULL,
  floor VARCHAR(40) NOT NULL DEFAULT 'Ground Floor',
  status v2_room_status NOT NULL DEFAULT 'AVAILABLE',
  maintenance_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_rooms_branch_room_number UNIQUE (branch_id, room_number)
);
CREATE INDEX IF NOT EXISTS idx_rooms_branch_category_status ON public.rooms(branch_id, category_id, status);

CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref VARCHAR(40) NOT NULL UNIQUE,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.room_categories(id) ON DELETE RESTRICT,
  assigned_room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  customer_id UUID,
  guest_name VARCHAR(150) NOT NULL,
  guest_email VARCHAR(180) NOT NULL,
  guest_phone VARCHAR(40) NOT NULL,
  whatsapp_number VARCHAR(40),
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  nights INTEGER NOT NULL CHECK (nights >= 1),
  total_amount DECIMAL(12, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method booking_payment_method NOT NULL,
  payment_status booking_payment_status NOT NULL DEFAULT 'PENDING',
  booking_status v2_booking_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  hold_expires_at TIMESTAMPTZ,
  checked_in_by UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  checked_out_by UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT chk_booking_dates CHECK (check_out_date > check_in_date)
);
CREATE INDEX IF NOT EXISTS idx_bookings_availability
  ON public.bookings(branch_id, category_id, booking_status, check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_bookings_hold_expires ON public.bookings(hold_expires_at)
  WHERE booking_status = 'PENDING_PAYMENT';
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON public.bookings(customer_id);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount >= 0),
  method transaction_method NOT NULL,
  reference VARCHAR(120) NOT NULL UNIQUE,
  status transaction_status NOT NULL DEFAULT 'PENDING',
  verified_at TIMESTAMPTZ,
  recorded_by UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_payments_branch_status ON public.payments(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON public.payments(booking_id);

CREATE TABLE IF NOT EXISTS public.housekeeping_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  status housekeeping_status NOT NULL DEFAULT 'DIRTY_ALERT',
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  cleaned_by UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
  cleaned_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_housekeeping_logs_branch_status
  ON public.housekeeping_logs(branch_id, status, triggered_at DESC);

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) HARDENING
-- -----------------------------------------------------------------------------
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.housekeeping_logs ENABLE ROW LEVEL SECURITY;

-- Public read access ONLY for active branches & active room categories
DROP POLICY IF EXISTS "public_read_active_branches" ON public.branches;
CREATE POLICY "public_read_active_branches"
  ON public.branches FOR SELECT
  USING (is_active = TRUE OR auth.role() = 'service_role');

DROP POLICY IF EXISTS "public_read_active_categories" ON public.room_categories;
CREATE POLICY "public_read_active_categories"
  ON public.room_categories FOR SELECT
  USING (is_active = TRUE OR auth.role() = 'service_role');

-- Service role (Render backend) manages all operational tables
DROP POLICY IF EXISTS "service_role_all_branches" ON public.branches;
CREATE POLICY "service_role_all_branches" ON public.branches FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_departments" ON public.branch_departments;
CREATE POLICY "service_role_all_departments" ON public.branch_departments FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_staff_profiles" ON public.staff_profiles;
CREATE POLICY "service_role_all_staff_profiles" ON public.staff_profiles FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_room_categories" ON public.room_categories;
CREATE POLICY "service_role_all_room_categories" ON public.room_categories FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_rooms" ON public.rooms;
CREATE POLICY "service_role_all_rooms" ON public.rooms FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_bookings" ON public.bookings;
CREATE POLICY "service_role_all_bookings" ON public.bookings FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_payments" ON public.payments;
CREATE POLICY "service_role_all_payments" ON public.payments FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "service_role_all_housekeeping_logs" ON public.housekeeping_logs;
CREATE POLICY "service_role_all_housekeeping_logs" ON public.housekeeping_logs FOR ALL USING (auth.role() = 'service_role');
