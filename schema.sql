-- ============================================================================
-- FRESHMATE LK – COMPLETE POSTGRESQL DATABASE SCHEMA, RLS, VIEWS & FUNCTIONS
-- Execute this script in the Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Shop Owners, Suppliers, Delivery Partners, Administrators)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  business_name TEXT NOT NULL,
  business_type TEXT NOT NULL,
  business_address TEXT NOT NULL,
  district TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'shop_owner'
    CHECK (role IN ('shop_owner', 'supplier', 'delivery_partner', 'admin')),
  preferred_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en', 'si', 'ta')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SUPPLIERS (Registered Sri Lankan Farmers & Agricultural Wholesalers)
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  supplier_name TEXT NOT NULL,
  supplier_type TEXT NOT NULL CHECK (supplier_type IN ('Farmer', 'Wholesaler')),
  contact_person TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL,
  district TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (verification_status IN ('Pending', 'Verified', 'Suspended')),
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.50 CHECK (rating >= 0 AND rating <= 5),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PRODUCTS (Master Sri Lankan Vegetable & Fruit Catalog)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Vegetables', 'Fruits', 'Leafy Vegetables', 'Root Vegetables', 'Other Agricultural Products'
  )),
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'Kilograms'
    CHECK (unit IN ('Kilograms', 'Grams', 'Pieces', 'Bunches', 'Crates', 'Boxes')),
  shelf_life_days INTEGER NOT NULL DEFAULT 7,
  image_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SUPPLIER_PRODUCTS (B2B Wholesale Marketplace Listings)
CREATE TABLE IF NOT EXISTS public.supplier_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  available_quantity NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
  min_order_quantity NUMERIC(12,3) NOT NULL DEFAULT 5 CHECK (min_order_quantity > 0),
  wholesale_price NUMERIC(12,2) NOT NULL CHECK (wholesale_price >= 0),
  quality_grade TEXT NOT NULL DEFAULT 'Grade A' CHECK (quality_grade IN ('Premium Export', 'Grade A', 'Grade B')),
  availability_status TEXT NOT NULL DEFAULT 'Available'
    CHECK (availability_status IN ('Available', 'Limited Stock', 'Out of Stock')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(supplier_id, product_id, quality_grade)
);

-- 5. INVENTORY (Shop-Level Stock Management)
CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  quantity NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit TEXT NOT NULL DEFAULT 'Kilograms',
  purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  selling_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(12,3) NOT NULL DEFAULT 10,
  expiry_date DATE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PURCHASE_ORDERS
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  order_number TEXT UNIQUE NOT NULL,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  delivery_date DATE,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Processing', 'Dispatched', 'Delivered', 'Rejected', 'Cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid'
    CHECK (payment_status IN ('Unpaid', 'Partially Paid', 'Paid')),
  inventory_synced BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. PURCHASE_ORDER_ITEMS
CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  total_price NUMERIC(14,2) NOT NULL CHECK (total_price >= 0)
);

-- 8. SALES
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sale_number TEXT UNIQUE NOT NULL,
  sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  cogs_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Cash'
    CHECK (payment_method IN ('Cash', 'Card', 'Bank Transfer', 'Other')),
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SALE_ITEMS
CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_price NUMERIC(14,2) NOT NULL CHECK (total_price >= 0)
);

-- 10. EXPENSES
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expense_category TEXT NOT NULL CHECK (expense_category IN (
    'Product Purchases', 'Transportation', 'Employee Salaries', 'Electricity',
    'Rent', 'Packaging', 'Storage', 'Other Expenses'
  )),
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'system',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. STOCK_MOVEMENTS
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('PURCHASE_IN', 'SALE_OUT', 'ADJUSTMENT', 'SPOILAGE')),
  quantity NUMERIC(12,3) NOT NULL,
  reference_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. DEMAND_FORECASTS
CREATE TABLE IF NOT EXISTS public.demand_forecasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  forecast_date DATE NOT NULL,
  predicted_quantity NUMERIC(12,3) NOT NULL,
  confidence_score NUMERIC(5,2) NOT NULL,
  model_version TEXT NOT NULL DEFAULT 'RandomForest-RFv2.1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. AUDIT_LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. DELIVERY_PARTNERS (GPS Fleet Vehicles & Drivers)
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL,
  vehicle_number TEXT NOT NULL,
  vehicle_capacity_kg NUMERIC(10,2) NOT NULL DEFAULT 500,
  operating_district TEXT NOT NULL,
  operating_area TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Verified'
    CHECK (verification_status IN ('Pending', 'Verified', 'Suspended')),
  availability_status TEXT NOT NULL DEFAULT 'Online',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. DELIVERY_JOBS (B2B Logistics Shipments)
CREATE TABLE IF NOT EXISTS public.delivery_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_order_id UUID UNIQUE NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delivery_partner_id UUID REFERENCES public.delivery_partners(id) ON DELETE SET NULL,
  pickup_address TEXT NOT NULL,
  pickup_latitude NUMERIC(10,6),
  pickup_longitude NUMERIC(10,6),
  destination_address TEXT NOT NULL,
  destination_latitude NUMERIC(10,6),
  destination_longitude NUMERIC(10,6),
  total_weight NUMERIC(12,3) NOT NULL DEFAULT 0,
  delivery_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  distance_km NUMERIC(10,2) NOT NULL DEFAULT 0,
  estimated_duration_minutes INTEGER NOT NULL DEFAULT 30,
  supplier_ready BOOLEAN NOT NULL DEFAULT FALSE,
  delivery_status TEXT NOT NULL DEFAULT 'Available',
  accepted_at TIMESTAMPTZ,
  pickup_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. DELIVERY_LOCATIONS & EARNINGS
CREATE TABLE IF NOT EXISTS public.delivery_locations (
  delivery_id UUID PRIMARY KEY REFERENCES public.delivery_jobs(id) ON DELETE CASCADE,
  delivery_partner_id UUID NOT NULL REFERENCES public.delivery_partners(id) ON DELETE CASCADE,
  latitude NUMERIC(10,6) NOT NULL,
  longitude NUMERIC(10,6) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_earnings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_partner_id UUID NOT NULL REFERENCES public.delivery_partners(id) ON DELETE CASCADE,
  delivery_id UUID UNIQUE NOT NULL REFERENCES public.delivery_jobs(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (payment_status IN ('Pending', 'Approved', 'Paid')),
  payment_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. FARMER CULTIVATION PLANS (AI Smart Farming Advisor)
CREATE TABLE IF NOT EXISTS public.cultivation_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Vegetables',
  recommended_quantity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  planned_quantity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  actual_harvest_kg NUMERIC(12,2),
  land_area NUMERIC(10,2) NOT NULL DEFAULT 1,
  land_unit TEXT NOT NULL DEFAULT 'Acres' CHECK (land_unit IN ('Acres', 'Perches')),
  district TEXT NOT NULL,
  planting_date DATE NOT NULL,
  expected_harvest_date DATE NOT NULL,
  estimated_cost_lkr NUMERIC(14,2) NOT NULL DEFAULT 0,
  actual_expenses_lkr NUMERIC(14,2) NOT NULL DEFAULT 0,
  expected_wholesale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  growth_stage TEXT NOT NULL DEFAULT 'Planned'
    CHECK (growth_stage IN ('Planned', 'Planted', 'Vegetative Growth', 'Flowering / Fruiting', 'Ready for Harvest', 'Harvested')),
  ai_rationale TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. UPCOMING HARVEST LISTINGS (Forward B2B Marketplace)
CREATE TABLE IF NOT EXISTS public.upcoming_harvest_listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cultivation_plan_id UUID REFERENCES public.cultivation_plans(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Vegetables',
  expected_harvest_date DATE NOT NULL,
  estimated_quantity_kg NUMERIC(12,2) NOT NULL CHECK (estimated_quantity_kg > 0),
  reserved_quantity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  expected_wholesale_price NUMERIC(12,2) NOT NULL CHECK (expected_wholesale_price >= 0),
  district TEXT NOT NULL,
  pickup_location TEXT NOT NULL,
  quality_grade TEXT NOT NULL DEFAULT 'Grade A',
  status TEXT NOT NULL DEFAULT 'Open for Pre-Orders'
    CHECK (status IN ('Open for Pre-Orders', 'Partially Reserved', 'Fully Reserved', 'Harvested')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. ADVANCE HARVEST PRE-ORDERS (Shop Owner Forward Demand)
CREATE TABLE IF NOT EXISTS public.harvest_preorders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES public.upcoming_harvest_listings(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  requested_quantity_kg NUMERIC(12,2) NOT NULL CHECK (requested_quantity_kg > 0),
  offered_price_lkr NUMERIC(12,2) NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Declined', 'Converted to PO')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demand_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cultivation_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upcoming_harvest_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_preorders ENABLE ROW LEVEL SECURITY;

-- BASIC AUTHENTICATED POLICIES
CREATE POLICY "Authenticated full access profiles" ON public.profiles FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access suppliers" ON public.suppliers FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access products" ON public.products FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access supplier_products" ON public.supplier_products FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access inventory" ON public.inventory FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access purchase_orders" ON public.purchase_orders FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access purchase_order_items" ON public.purchase_order_items FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access sales" ON public.sales FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access sale_items" ON public.sale_items FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access expenses" ON public.expenses FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access notifications" ON public.notifications FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access stock_movements" ON public.stock_movements FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access demand_forecasts" ON public.demand_forecasts FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access audit_logs" ON public.audit_logs FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access delivery_partners" ON public.delivery_partners FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access delivery_jobs" ON public.delivery_jobs FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access delivery_locations" ON public.delivery_locations FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access delivery_earnings" ON public.delivery_earnings FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access cultivation_plans" ON public.cultivation_plans FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access upcoming_harvest_listings" ON public.upcoming_harvest_listings FOR ALL USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated full access harvest_preorders" ON public.harvest_preorders FOR ALL USING (auth.uid() IS NOT NULL);
