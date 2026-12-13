import React, { useState, useEffect, useMemo, useCallback, createContext, useContext } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Store,
  Users,
  ClipboardList,
  Receipt,
  Wallet,
  BrainCircuit,
  BarChart3,
  Bell,
  Settings,
  Search,
  LogOut,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Truck,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Download,
  Printer,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Database,
  Copy,
  Check,
  RefreshCw,
  ArrowUpDown,
  ShoppingCart,
  Star,
  MapPin,
  Phone,
  Calendar,
  Sparkles,
  FileText,
  Layers,
  Award,
  Clock,
  Navigation,
  Crosshair,
  Maximize2,
  Minimize2,
  ArrowRight,
  Sprout,
  CloudRain,
  Sun,
  Droplets,
  Thermometer,
  CalendarCheck,
  ShieldAlert,
  Calculator
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

// ============================================================================
// SECTION 1: SUPABASE CONFIGURATION & DIRECT CLIENT
// ============================================================================
const DEFAULT_SUPABASE_CONFIG = {
  url: 'https://ulqhtxdkfyxlvpiyziik.supabase.co',
  anonKey: 'sb_publishable_s8FTwudjnGSCtMbnJ-YBEw_uMvxjiQk'
};

const sanitizeSupabaseUrl = (raw) => {
  if (!raw) return '';
  const cleaned = String(raw).trim().replace(/^\[|\]$/g, '');
  const mdMatch = cleaned.match(/\((https?:\/\/[^)]+)\)/);
  if (mdMatch) return mdMatch[1].replace(/\/+$/, '');
  return cleaned.replace(/\/+$/, '');
};

const getEnvConfig = () => {
  try {
    const metaEnv = (typeof import.meta !== 'undefined' && import.meta.env) || {};
    const winEnv = (typeof window !== 'undefined' && window.__FRESHMATE_SUPABASE_CONFIG__) || {};
    const url = sanitizeSupabaseUrl(
      metaEnv.VITE_SUPABASE_URL || winEnv.url || DEFAULT_SUPABASE_CONFIG.url
    );
    const anonKey = String(
      metaEnv.VITE_SUPABASE_ANON_KEY || winEnv.anonKey || DEFAULT_SUPABASE_CONFIG.anonKey
    ).trim();
    return { url, anonKey };
  } catch {
    return {
      url: sanitizeSupabaseUrl(DEFAULT_SUPABASE_CONFIG.url),
      anonKey: String(DEFAULT_SUPABASE_CONFIG.anonKey).trim()
    };
  }
};

const createDirectSupabaseClient = (supabaseUrl, supabaseKey) => {
  const cleanUrl = sanitizeSupabaseUrl(supabaseUrl);
  const storageKey = `sb-${cleanUrl.replace(/[^a-z0-9]/gi, '')}-auth-token`;

  const readSession = () => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const writeSession = (session) => {
    try {
      if (session) window.localStorage.setItem(storageKey, JSON.stringify(session));
      else window.localStorage.removeItem(storageKey);
    } catch {
      // ignore storage quota errors
    }
  };

  const authListeners = new Set();
  const notifyAuth = (event, session) => {
    authListeners.forEach((cb) => {
      try {
        cb(event, session);
      } catch {
        // ignore listener errors
      }
    });
  };

  const auth = {
    async getSession() {
      return { data: { session: readSession() }, error: null };
    },
    onAuthStateChange(callback) {
      authListeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe() {
              authListeners.delete(callback);
            }
          }
        }
      };
    },
    async signUp({ email, password, options }) {
      const res = await fetch(`${cleanUrl}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password, data: options?.data || {} })
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          data: { user: null, session: null },
          error: new Error(json.msg || json.error_description || 'Sign up failed')
        };
      }
      if (json.access_token) {
        writeSession(json);
        notifyAuth('SIGNED_IN', json);
      }
      return { data: { user: json.user || json, session: json.access_token ? json : null }, error: null };
    },
    async signInWithPassword({ email, password }) {
      const res = await fetch(`${cleanUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          data: { user: null, session: null },
          error: new Error(json.msg || json.error_description || 'Invalid credentials')
        };
      }
      writeSession(json);
      notifyAuth('SIGNED_IN', json);
      return { data: { user: json.user, session: json }, error: null };
    },
    async signOut() {
      writeSession(null);
      notifyAuth('SIGNED_OUT', null);
      return { error: null };
    },
    async resetPasswordForEmail(email) {
      const res = await fetch(`${cleanUrl}/auth/v1/recover`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        return { error: new Error(json.msg || 'Recovery request failed') };
      }
      return { error: null };
    },
    async updateUser(attrs) {
      const sess = readSession();
      const res = await fetch(`${cleanUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${sess?.access_token || supabaseKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(attrs)
      });
      const json = await res.json();
      if (!res.ok) return { data: null, error: new Error(json.msg || 'Update failed') };
      return { data: { user: json }, error: null };
    }
  };

  const from = (table) => {
    const state = {
      method: 'GET',
      selectCols: '*',
      filters: [],
      orderBy: null,
      limitCount: null,
      body: null,
      singleMode: null,
      prefer: []
    };

    const builder = {
      select(cols = '*') {
        state.selectCols = cols;
        if (state.method !== 'GET') {
          state.prefer.push('return=representation');
        }
        return builder;
      },
      insert(payload) {
        state.method = 'POST';
        state.body = payload;
        state.prefer.push('return=representation');
        return builder;
      },
      upsert(payload) {
        state.method = 'POST';
        state.body = payload;
        state.prefer.push('resolution=merge-duplicates', 'return=representation');
        return builder;
      },
      update(payload) {
        state.method = 'PATCH';
        state.body = payload;
        state.prefer.push('return=representation');
        return builder;
      },
      delete() {
        state.method = 'DELETE';
        return builder;
      },
      eq(col, val) {
        state.filters.push(`${encodeURIComponent(col)}=eq.${encodeURIComponent(val)}`);
        return builder;
      },
      is(col, val) {
        state.filters.push(`${encodeURIComponent(col)}=is.${val === null ? 'null' : encodeURIComponent(val)}`);
        return builder;
      },
      order(col, { ascending = true } = {}) {
        state.orderBy = `${encodeURIComponent(col)}.${ascending ? 'asc' : 'desc'}`;
        return builder;
      },
      limit(count) {
        state.limitCount = count;
        return builder;
      },
      single() {
        state.singleMode = 'single';
        return builder;
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return builder;
      },
      async then(resolve, reject) {
        try {
          const sess = readSession();
          const token = sess?.access_token || supabaseKey;
          const params = [];
          if (state.selectCols && (state.method === 'GET' || state.prefer.includes('return=representation'))) {
            params.push(`select=${encodeURIComponent(state.selectCols)}`);
          }
          state.filters.forEach((f) => params.push(f));
          if (state.orderBy) params.push(`order=${state.orderBy}`);
          if (state.limitCount !== null) params.push(`limit=${state.limitCount}`);

          const url = `${cleanUrl}/rest/v1/${table}${params.length ? `?${params.join('&')}` : ''}`;
          const headers = {
            apikey: supabaseKey,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          };
          if (state.prefer.length) {
            headers.Prefer = state.prefer.join(',');
          }

          const res = await fetch(url, {
            method: state.method,
            headers,
            body: state.body !== null ? JSON.stringify(state.body) : undefined
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({ message: res.statusText }));
            resolve({
              data: null,
              error: new Error(errJson.message || errJson.details || 'Database request failed')
            });
            return;
          }

          const text = await res.text();
          let data = text ? JSON.parse(text) : null;
          if (state.singleMode === 'single' || state.singleMode === 'maybeSingle') {
            data = Array.isArray(data) ? data[0] ?? null : data;
          }
          resolve({ data, error: null });
        } catch (err) {
          if (reject) reject(err);
          else resolve({ data: null, error: err });
        }
      }
    };

    return builder;
  };

  return {
    auth,
    from,
    storage: {
      from(bucket) {
        return {
          async upload(path, file) {
            const sess = readSession();
            const token = sess?.access_token || supabaseKey;
            const res = await fetch(`${cleanUrl}/storage/v1/object/${bucket}/${path}`, {
              method: 'POST',
              headers: {
                apikey: supabaseKey,
                Authorization: `Bearer ${token}`,
                'x-upsert': 'true'
              },
              body: file
            });
            if (!res.ok) {
              const errJson = await res.json().catch(() => ({}));
              return { data: null, error: new Error(errJson.message || 'Storage upload failed') };
            }
            return { data: { path }, error: null };
          },
          getPublicUrl(path) {
            return { data: { publicUrl: `${cleanUrl}/storage/v1/object/public/${bucket}/${path}` } };
          }
        };
      }
    },
    channel() {
      const ch = {
        on() {
          return ch;
        },
        subscribe() {
          return ch;
        }
      };
      return ch;
    },
    removeChannel() {}
  };
};

// ============================================================================
// SECTION 2: COMPLETE POSTGRESQL SCHEMA, RLS & RPC MIGRATION SCRIPT
// ============================================================================
const POSTGRES_SCHEMA_SQL = `-- ============================================================================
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
`;

// ============================================================================
// SECTION 3: SRI LANKA LOCALIZATION, CONSTANTS & HELPERS
// ============================================================================
const SRI_LANKA_DISTRICTS = [
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Matale',
  'Nuwara Eliya',
  'Galle',
  'Matara',
  'Hambantota',
  'Jaffna',
  'Kilinochchi',
  'Mannar',
  'Vavuniya',
  'Mullaitivu',
  'Batticaloa',
  'Ampara',
  'Trincomalee',
  'Kurunegala',
  'Puttalam',
  'Anuradhapura',
  'Polonnaruwa',
  'Badulla',
  'Monaragala',
  'Ratnapura',
  'Kegalle'
];

const SRI_LANKA_DISTRICT_COORDS = {
  Colombo: { lat: 6.9271, lng: 79.8612 },
  Gampaha: { lat: 7.084, lng: 80.0098 },
  Kalutara: { lat: 6.5854, lng: 79.9607 },
  Kandy: { lat: 7.2906, lng: 80.6337 },
  Matale: { lat: 7.4675, lng: 80.6234 },
  'Nuwara Eliya': { lat: 6.9497, lng: 80.7891 },
  Galle: { lat: 6.0535, lng: 80.221 },
  Matara: { lat: 5.9549, lng: 80.555 },
  Hambantota: { lat: 6.1429, lng: 81.1212 },
  Jaffna: { lat: 9.6615, lng: 80.0255 },
  Kilinochchi: { lat: 9.3803, lng: 80.377 },
  Mannar: { lat: 8.981, lng: 79.9044 },
  Vavuniya: { lat: 8.7542, lng: 80.4982 },
  Mullaitivu: { lat: 9.2671, lng: 80.8142 },
  Batticaloa: { lat: 7.731, lng: 81.6747 },
  Ampara: { lat: 7.2975, lng: 81.682 },
  Trincomalee: { lat: 8.5874, lng: 81.2152 },
  Kurunegala: { lat: 7.4818, lng: 80.3609 },
  Puttalam: { lat: 8.0408, lng: 79.8394 },
  Anuradhapura: { lat: 8.3114, lng: 80.4037 },
  Polonnaruwa: { lat: 7.9403, lng: 81.0188 },
  Badulla: { lat: 6.9934, lng: 81.055 },
  Monaragala: { lat: 6.8728, lng: 81.3507 },
  Ratnapura: { lat: 6.7056, lng: 80.3847 },
  Kegalle: { lat: 7.2513, lng: 80.3464 }
};

const PRODUCT_CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Leafy Vegetables',
  'Root Vegetables',
  'Other Agricultural Products'
];

const PRODUCT_UNITS = ['Kilograms', 'Grams', 'Pieces', 'Bunches', 'Crates', 'Boxes'];

const EXPENSE_CATEGORIES = [
  'Product Purchases',
  'Transportation',
  'Employee Salaries',
  'Electricity',
  'Rent',
  'Packaging',
  'Storage',
  'Other Expenses'
];

const VEHICLE_TYPES = ['Three-wheeler', 'Mini truck (Dimo Batta)', 'Small delivery van', 'Commercial lorry'];

const DEFAULT_FEE_RULES = {
  'Three-wheeler': { base_fee_lkr: 450, per_km_lkr: 45, per_kg_lkr: 2.0 },
  'Mini truck (Dimo Batta)': { base_fee_lkr: 850, per_km_lkr: 65, per_kg_lkr: 2.5 },
  'Small delivery van': { base_fee_lkr: 1100, per_km_lkr: 75, per_kg_lkr: 3.0 },
  'Commercial lorry': { base_fee_lkr: 2200, per_km_lkr: 110, per_kg_lkr: 3.5 }
};

const formatLKR = (amount) => {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatDateLK = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-LK', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
  } catch {
    return String(dateStr);
  }
};

const todayISO = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
};

const daysFromNowISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c * 1.25).toFixed(1)); // 1.25 road winding factor for Sri Lanka terrain
};

const calculateDeliveryFeeLKR = (distanceKm, totalWeightKg, vehicleType, rules = DEFAULT_FEE_RULES) => {
  const r = rules[vehicleType] || DEFAULT_FEE_RULES['Small delivery van'];
  const fee = Number(r.base_fee_lkr) + Number(distanceKm) * Number(r.per_km_lkr) + Number(totalWeightKg) * Number(r.per_kg_lkr);
  return Math.round(fee / 10) * 10;
};

const getProduceIllustration = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('carrot')) return '🥕';
  if (n.includes('potato')) return '🥔';
  if (n.includes('tomato')) return '🍅';
  if (n.includes('onion')) return '🧅';
  if (n.includes('cabbage')) return '🥬';
  if (n.includes('bean')) return '🫛';
  if (n.includes('brinjal') || n.includes('eggplant')) return '🍆';
  if (n.includes('pumpkin')) return '🎃';
  if (n.includes('cucumber')) return '🥒';
  if (n.includes('chilli')) return '🌶️';
  if (n.includes('banana') || n.includes('papaya') || n.includes('mango')) return '🥭';
  return '🌿';
};

// Sri Lankan Agronomic & Agro-Climatic Knowledge Base (Maha & Yala Seasons)
const SRI_LANKA_CROP_KNOWLEDGE = [
  {
    key: 'tomato',
    cropName: 'Tomato (Thilina / Rajitha)',
    category: 'Vegetables',
    durationDays: 75,
    yieldPerAcreKg: 8500,
    costPerKgLkr: 95,
    baselinePriceLkr: 210,
    waterNeed: 'Medium',
    suitableDistricts: ['Matale', 'Nuwara Eliya', 'Badulla', 'Kandy', 'Anuradhapura', 'Kurunegala', 'Monaragala'],
    idealTempRange: [20, 30],
    spoilageRisk: 'High',
    bestSeasons: 'Maha (Oct–Feb) & Yala (Apr–Aug) with sheltered nursery'
  },
  {
    key: 'carrot',
    cropName: 'Carrot (Nuwara Eliya Highland)',
    category: 'Root Vegetables',
    durationDays: 90,
    yieldPerAcreKg: 9000,
    costPerKgLkr: 110,
    baselinePriceLkr: 245,
    waterNeed: 'Medium',
    suitableDistricts: ['Nuwara Eliya', 'Badulla', 'Kandy', 'Matale'],
    idealTempRange: [14, 24],
    spoilageRisk: 'Low',
    bestSeasons: 'Year-round in Upcountry Wet/Intermediate Zone (>1,200m)'
  },
  {
    key: 'beans',
    cropName: 'Green Beans (Bandarawela / Keppetipola)',
    category: 'Vegetables',
    durationDays: 60,
    yieldPerAcreKg: 5200,
    costPerKgLkr: 165,
    baselinePriceLkr: 365,
    waterNeed: 'Medium',
    suitableDistricts: ['Badulla', 'Nuwara Eliya', 'Kandy', 'Matale', 'Ratnapura'],
    idealTempRange: [16, 27],
    spoilageRisk: 'High',
    bestSeasons: 'Early Maha (Oct–Dec) & Late Yala (Jun–Aug)'
  },
  {
    key: 'cabbage',
    cropName: 'Cabbage (Kandapola / Puttalam)',
    category: 'Leafy Vegetables',
    durationDays: 85,
    yieldPerAcreKg: 12500,
    costPerKgLkr: 68,
    baselinePriceLkr: 145,
    waterNeed: 'High',
    suitableDistricts: ['Nuwara Eliya', 'Badulla', 'Kandy', 'Matale', 'Puttalam'],
    idealTempRange: [15, 26],
    spoilageRisk: 'Medium',
    bestSeasons: 'Maha & Yala (Monitor Dambulla/Nuwara Eliya glut closely)'
  },
  {
    key: 'potato',
    cropName: 'Potato (Welimada / Nuwara Eliya)',
    category: 'Root Vegetables',
    durationDays: 95,
    yieldPerAcreKg: 7800,
    costPerKgLkr: 155,
    baselinePriceLkr: 295,
    waterNeed: 'Medium',
    suitableDistricts: ['Badulla', 'Nuwara Eliya', 'Jaffna'],
    idealTempRange: [15, 25],
    spoilageRisk: 'Low',
    bestSeasons: 'Yala (Mar–Jun) & Late Maha (Jan–Mar)'
  },
  {
    key: 'chilli',
    cropName: 'Green Chilli (MI-2 Dry Zone)',
    category: 'Vegetables',
    durationDays: 80,
    yieldPerAcreKg: 4200,
    costPerKgLkr: 210,
    baselinePriceLkr: 485,
    waterNeed: 'Medium',
    suitableDistricts: ['Anuradhapura', 'Polonnaruwa', 'Kurunegala', 'Puttalam', 'Monaragala', 'Hambantota', 'Vavuniya', 'Matale'],
    idealTempRange: [24, 34],
    spoilageRisk: 'Medium',
    bestSeasons: 'Maha (Oct–Jan) & Irrigated Yala (May–Aug)'
  },
  {
    key: 'brinjal',
    cropName: 'Brinjal (Wariyapola Purple)',
    category: 'Vegetables',
    durationDays: 75,
    yieldPerAcreKg: 8000,
    costPerKgLkr: 85,
    baselinePriceLkr: 195,
    waterNeed: 'Medium',
    suitableDistricts: ['Kurunegala', 'Anuradhapura', 'Matale', 'Kandy', 'Hambantota', 'Ampara', 'Monaragala'],
    idealTempRange: [22, 33],
    spoilageRisk: 'Medium',
    bestSeasons: 'All-season resilient dry & intermediate zone crop'
  },
  {
    key: 'banana',
    cropName: 'Ambul / Kolikuttu Banana',
    category: 'Fruits',
    durationDays: 270,
    yieldPerAcreKg: 11000,
    costPerKgLkr: 72,
    baselinePriceLkr: 175,
    waterNeed: 'High',
    suitableDistricts: ['Kurunegala', 'Ratnapura', 'Hambantota', 'Monaragala', 'Kegalle', 'Ampara', 'Gampaha', 'Kalutara'],
    idealTempRange: [24, 34],
    spoilageRisk: 'High',
    bestSeasons: 'Year-round perennial harvest with steady festival demand'
  }
];

const getSriLankaMonsoonContext = (dateStr = todayISO()) => {
  const month = new Date(dateStr).getMonth() + 1; // 1..12
  if (month >= 10 || month <= 2) {
    return {
      seasonName: 'Maha Cultivation Season (North-East Monsoon)',
      rainfallNote: 'High rainfall across Dry & Intermediate Zones (Oct–Jan); peak vegetable harvesting in Jan–Feb.',
      droughtRisk: 'Low',
      floodRisk: month === 11 || month === 12 ? 'Moderate-High in low-lying river basins' : 'Low'
    };
  }
  if (month >= 5 && month <= 9) {
    return {
      seasonName: 'Yala Cultivation Season (South-West Monsoon)',
      rainfallNote: 'Wet Zone & Upcountry receive South-West monsoon rains; Dry Zone requires tank/well irrigation.',
      droughtRisk: 'Moderate-High in non-irrigated Dry Zone',
      floodRisk: month === 5 || month === 6 ? 'Moderate in Wet Zone' : 'Low'
    };
  }
  return {
    seasonName: 'First Inter-Monsoon Transition (Mar–Apr)',
    rainfallNote: 'Warm temperatures with afternoon convective showers; strong Sinhala & Tamil New Year market demand.',
    droughtRisk: 'Moderate',
    floodRisk: 'Low'
  };
};

// ============================================================================
// SECTION 4: DEMONSTRATION SEED DATA GENERATOR (CLEARLY TAGGED [DEMO])
// ============================================================================
const buildDemoDataset = (shopId) => {
  const demoProducts = [
    { id: 'demo-p-1', product_name: 'Carrot (Nuwara Eliya)', category: 'Root Vegetables', unit: 'Kilograms', shelf_life_days: 10, description: 'Upcountry highland washed carrots', is_demo: true },
    { id: 'demo-p-2', product_name: 'Potato (Welimada)', category: 'Root Vegetables', unit: 'Kilograms', shelf_life_days: 21, description: 'Golden Welimada highland potatoes', is_demo: true },
    { id: 'demo-p-3', product_name: 'Tomato (Thilina)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 5, description: 'Firm ripe salad & cooking tomatoes', is_demo: true },
    { id: 'demo-p-4', product_name: 'Big Onion (Dambulla)', category: 'Root Vegetables', unit: 'Kilograms', shelf_life_days: 30, description: 'Dry-zone cured red-brown onions', is_demo: true },
    { id: 'demo-p-5', product_name: 'Cabbage (Kandapola)', category: 'Leafy Vegetables', unit: 'Kilograms', shelf_life_days: 8, description: 'Tight-head green highland cabbage', is_demo: true },
    { id: 'demo-p-6', product_name: 'Green Beans (Bandarawela)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 5, description: 'Tender butter & green beans', is_demo: true },
    { id: 'demo-p-7', product_name: 'Brinjal (Wariyapola)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 7, description: 'Glossy purple long brinjals', is_demo: true },
    { id: 'demo-p-8', product_name: 'Pumpkin (Anuradhapura)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 25, description: 'Sweet orange-flesh local pumpkin', is_demo: true },
    { id: 'demo-p-9', product_name: 'Cucumber (Kurunegala)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 6, description: 'Fresh field cucumbers', is_demo: true },
    { id: 'demo-p-10', product_name: 'Green Chilli (Mahailluppallama)', category: 'Vegetables', unit: 'Kilograms', shelf_life_days: 6, description: 'Pungent MI-2 green chillies', is_demo: true }
  ];

  const demoSuppliers = [
    {
      id: 'demo-s-1',
      supplier_name: 'Kandapola Highland Growers Co-op',
      supplier_type: 'Farmer',
      contact_person: 'Nimal Rathnayake',
      phone: '+94 77 412 8890',
      email: 'orders@kandapolafarms.lk',
      address: 'High Forest Road, Kandapola',
      district: 'Nuwara Eliya',
      verification_status: 'Verified',
      rating: 4.9,
      is_demo: true
    },
    {
      id: 'demo-s-2',
      supplier_name: 'Dambulla Dedicated Economic Centre Traders',
      supplier_type: 'Wholesaler',
      contact_person: 'Chaminda Bandara',
      phone: '+94 71 903 4421',
      email: 'trade@dambulladec.lk',
      address: 'Stall 14, Dambulla Economic Centre',
      district: 'Matale',
      verification_status: 'Verified',
      rating: 4.7,
      is_demo: true
    },
    {
      id: 'demo-s-3',
      supplier_name: 'Welimada Agro Harvest Farmers',
      supplier_type: 'Farmer',
      contact_person: 'Saman Kumara',
      phone: '+94 76 551 0923',
      email: 'saman@welimadaagro.lk',
      address: 'Keppetipola Road, Welimada',
      district: 'Badulla',
      verification_status: 'Verified',
      rating: 4.8,
      is_demo: true
    }
  ];

  const demoSupplierProducts = [
    { id: 'demo-sp-1', supplier_id: 'demo-s-1', product_id: 'demo-p-1', available_quantity: 450, min_order_quantity: 10, wholesale_price: 240, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[0], products: demoProducts[0], is_demo: true },
    { id: 'demo-sp-2', supplier_id: 'demo-s-2', product_id: 'demo-p-1', available_quantity: 800, min_order_quantity: 20, wholesale_price: 225, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[0], is_demo: true },
    { id: 'demo-sp-3', supplier_id: 'demo-s-3', product_id: 'demo-p-2', available_quantity: 1200, min_order_quantity: 25, wholesale_price: 290, quality_grade: 'Premium Export', availability_status: 'Available', suppliers: demoSuppliers[2], products: demoProducts[1], is_demo: true },
    { id: 'demo-sp-4', supplier_id: 'demo-s-2', product_id: 'demo-p-3', available_quantity: 320, min_order_quantity: 10, wholesale_price: 185, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[2], is_demo: true },
    { id: 'demo-sp-5', supplier_id: 'demo-s-2', product_id: 'demo-p-4', available_quantity: 1500, min_order_quantity: 25, wholesale_price: 210, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[3], is_demo: true },
    { id: 'demo-sp-6', supplier_id: 'demo-s-1', product_id: 'demo-p-5', available_quantity: 600, min_order_quantity: 15, wholesale_price: 140, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[0], products: demoProducts[4], is_demo: true },
    { id: 'demo-sp-7', supplier_id: 'demo-s-3', product_id: 'demo-p-6', available_quantity: 210, min_order_quantity: 10, wholesale_price: 360, quality_grade: 'Grade A', availability_status: 'Limited Stock', suppliers: demoSuppliers[2], products: demoProducts[5], is_demo: true },
    { id: 'demo-sp-8', supplier_id: 'demo-s-2', product_id: 'demo-p-7', available_quantity: 390, min_order_quantity: 10, wholesale_price: 195, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[6], is_demo: true },
    { id: 'demo-sp-9', supplier_id: 'demo-s-2', product_id: 'demo-p-8', available_quantity: 950, min_order_quantity: 20, wholesale_price: 110, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[7], is_demo: true },
    { id: 'demo-sp-10', supplier_id: 'demo-s-2', product_id: 'demo-p-10', available_quantity: 140, min_order_quantity: 5, wholesale_price: 480, quality_grade: 'Grade A', availability_status: 'Available', suppliers: demoSuppliers[1], products: demoProducts[9], is_demo: true }
  ];

  const demoInventory = [
    { id: 'demo-inv-1', shop_id: shopId, product_id: 'demo-p-1', supplier_id: 'demo-s-1', quantity: 42, unit: 'Kilograms', purchase_price: 240, selling_price: 320, reorder_level: 15, expiry_date: daysFromNowISO(6), is_archived: false, products: demoProducts[0], suppliers: demoSuppliers[0], is_demo: true },
    { id: 'demo-inv-2', shop_id: shopId, product_id: 'demo-p-2', supplier_id: 'demo-s-3', quantity: 68, unit: 'Kilograms', purchase_price: 290, selling_price: 360, reorder_level: 20, expiry_date: daysFromNowISO(14), is_archived: false, products: demoProducts[1], suppliers: demoSuppliers[2], is_demo: true },
    { id: 'demo-inv-3', shop_id: shopId, product_id: 'demo-p-3', supplier_id: 'demo-s-2', quantity: 8, unit: 'Kilograms', purchase_price: 185, selling_price: 260, reorder_level: 15, expiry_date: daysFromNowISO(2), is_archived: false, products: demoProducts[2], suppliers: demoSuppliers[1], is_demo: true },
    { id: 'demo-inv-4', shop_id: shopId, product_id: 'demo-p-4', supplier_id: 'demo-s-2', quantity: 85, unit: 'Kilograms', purchase_price: 210, selling_price: 280, reorder_level: 25, expiry_date: daysFromNowISO(22), is_archived: false, products: demoProducts[3], suppliers: demoSuppliers[1], is_demo: true },
    { id: 'demo-inv-5', shop_id: shopId, product_id: 'demo-p-6', supplier_id: 'demo-s-3', quantity: 6, unit: 'Kilograms', purchase_price: 360, selling_price: 450, reorder_level: 12, expiry_date: daysFromNowISO(2), is_archived: false, products: demoProducts[5], suppliers: demoSuppliers[2], is_demo: true },
    { id: 'demo-inv-6', shop_id: shopId, product_id: 'demo-p-10', supplier_id: 'demo-s-2', quantity: 14, unit: 'Kilograms', purchase_price: 480, selling_price: 600, reorder_level: 8, expiry_date: daysFromNowISO(4), is_archived: false, products: demoProducts[9], suppliers: demoSuppliers[1], is_demo: true }
  ];

  const demoSales = [];
  const demoSaleItems = [];
  for (let i = 6; i >= 0; i--) {
    const d = daysFromNowISO(-i);
    const saleId = `demo-sale-${i}`;
    const q1 = 12 + ((i * 3) % 9);
    const q2 = 8 + ((i * 5) % 7);
    const total = q1 * 320 + q2 * 360;
    const cogs = q1 * 240 + q2 * 290;
    demoSales.push({
      id: saleId,
      shop_id: shopId,
      sale_number: `SL-${d.replace(/-/g, '')}-0${7 - i}`,
      sale_date: d,
      total_amount: total,
      cogs_amount: cogs,
      payment_method: i % 2 === 0 ? 'Cash' : 'Card',
      notes: 'Daily retail vegetable counter sales',
      is_demo: true,
      sale_items: [
        { id: `${saleId}-a`, sale_id: saleId, product_id: 'demo-p-1', quantity: q1, unit_price: 320, unit_cost: 240, total_price: q1 * 320, products: demoProducts[0] },
        { id: `${saleId}-b`, sale_id: saleId, product_id: 'demo-p-2', quantity: q2, unit_price: 360, unit_cost: 290, total_price: q2 * 360, products: demoProducts[1] }
      ]
    });
    demoSaleItems.push(...demoSales[demoSales.length - 1].sale_items);
  }

  const demoPurchases = [
    {
      id: 'demo-po-1',
      shop_id: shopId,
      supplier_id: 'demo-s-1',
      order_number: `PO-${todayISO().replace(/-/g, '')}-101`,
      order_date: todayISO(),
      delivery_date: daysFromNowISO(1),
      subtotal: 16800,
      delivery_fee: 4850,
      total_amount: 21650,
      status: 'Accepted',
      payment_status: 'Unpaid',
      inventory_synced: false,
      notes: 'Morning highland carrot & cabbage dispatch',
      suppliers: demoSuppliers[0],
      is_demo: true,
      purchase_order_items: [
        { id: 'demo-poi-1', order_id: 'demo-po-1', product_id: 'demo-p-1', quantity: 40, unit_price: 240, total_price: 9600, products: demoProducts[0] },
        { id: 'demo-poi-2', order_id: 'demo-po-1', product_id: 'demo-p-5', quantity: 51.43, unit_price: 140, total_price: 7200, products: demoProducts[4] }
      ]
    },
    {
      id: 'demo-po-2',
      shop_id: shopId,
      supplier_id: 'demo-s-2',
      order_number: `PO-${daysFromNowISO(-2).replace(/-/g, '')}-088`,
      order_date: daysFromNowISO(-2),
      delivery_date: daysFromNowISO(-1),
      subtotal: 21000,
      delivery_fee: 1500,
      total_amount: 22500,
      status: 'Delivered',
      payment_status: 'Paid',
      inventory_synced: true,
      notes: 'Dambulla big onion & tomato restock',
      suppliers: demoSuppliers[1],
      is_demo: true,
      purchase_order_items: [
        { id: 'demo-poi-3', order_id: 'demo-po-2', product_id: 'demo-p-4', quantity: 100, unit_price: 210, total_price: 21000, products: demoProducts[3] }
      ]
    }
  ];

  const demoExpenses = [
    { id: 'demo-exp-1', shop_id: shopId, expense_category: 'Transportation', amount: 4500, expense_date: todayISO(), description: 'Manning Market lorry unloading & transport', is_demo: true },
    { id: 'demo-exp-2', shop_id: shopId, expense_category: 'Electricity', amount: 6800, expense_date: daysFromNowISO(-2), description: 'Cold display chiller & shop lighting', is_demo: true },
    { id: 'demo-exp-3', shop_id: shopId, expense_category: 'Packaging', amount: 2400, expense_date: daysFromNowISO(-3), description: 'Biodegradable paper bags & crates', is_demo: true },
    { id: 'demo-exp-4', shop_id: shopId, expense_category: 'Employee Salaries', amount: 18500, expense_date: daysFromNowISO(-4), description: 'Weekly shop assistant wages', is_demo: true }
  ];

  const demoNotifications = [
    { id: 'demo-n-1', user_id: shopId, title: 'Low Stock Alert: Tomato (Thilina)', message: 'Current stock (8 kg) is below reorder level (15 kg).', notification_type: 'stock', is_read: false, created_at: new Date().toISOString() },
    { id: 'demo-n-2', user_id: shopId, title: 'Purchase Order Accepted', message: 'Kandapola Highland Growers Co-op accepted PO-101 & requested fleet pickup.', notification_type: 'order', is_read: false, created_at: new Date().toISOString() }
  ];

  const demoCultivationPlans = [
    {
      id: 'demo-cp-1',
      supplier_id: 'demo-s-1',
      crop_name: 'Tomato (Thilina / Rajitha)',
      category: 'Vegetables',
      recommended_quantity_kg: 1850,
      planned_quantity_kg: 1800,
      actual_harvest_kg: null,
      land_area: 0.25,
      land_unit: 'Acres',
      district: 'Nuwara Eliya',
      planting_date: daysFromNowISO(-35),
      expected_harvest_date: daysFromNowISO(40),
      estimated_cost_lkr: 171000,
      actual_expenses_lkr: 124500,
      expected_wholesale_price: 220,
      growth_stage: 'Flowering / Fruiting',
      ai_rationale: 'Projected retail shop demand exceeds current Nuwara Eliya & Matale supplier pipeline by +2,400 kg.',
      is_published: true,
      is_demo: true
    }
  ];

  const demoUpcomingHarvests = [
    {
      id: 'demo-uh-1',
      cultivation_plan_id: 'demo-cp-1',
      supplier_id: 'demo-s-1',
      suppliers: demoSuppliers[0],
      crop_name: 'Tomato (Thilina / Rajitha)',
      category: 'Vegetables',
      expected_harvest_date: daysFromNowISO(40),
      estimated_quantity_kg: 1800,
      reserved_quantity_kg: 350,
      expected_wholesale_price: 220,
      district: 'Nuwara Eliya',
      pickup_location: 'High Forest Road, Kandapola, Nuwara Eliya',
      quality_grade: 'Grade A',
      status: 'Partially Reserved',
      is_demo: true
    },
    {
      id: 'demo-uh-2',
      cultivation_plan_id: null,
      supplier_id: 'demo-s-3',
      suppliers: demoSuppliers[2],
      crop_name: 'Green Beans (Bandarawela / Keppetipola)',
      category: 'Vegetables',
      expected_harvest_date: daysFromNowISO(22),
      estimated_quantity_kg: 1200,
      reserved_quantity_kg: 0,
      expected_wholesale_price: 365,
      district: 'Badulla',
      pickup_location: 'Keppetipola Road, Welimada',
      quality_grade: 'Premium Export',
      status: 'Open for Pre-Orders',
      is_demo: true
    }
  ];

  return {
    demoProducts,
    demoSuppliers,
    demoSupplierProducts,
    demoInventory,
    demoSales,
    demoSaleItems,
    demoPurchases,
    demoExpenses,
    demoNotifications,
    demoCultivationPlans,
    demoUpcomingHarvests
  };
};

// ============================================================================
// SECTION 5: TOAST NOTIFICATION CONTEXT & UI PRIMITIVES
// ============================================================================
const FreshMateLogo = ({ showText = true, size = 'md', lightBg = false, className = '' }) => {
  const dims =
    size === 'xl'
      ? { box: 'w-20 h-20', title: 'text-3xl sm:text-4xl', sub: 'text-xl sm:text-2xl', gap: 'gap-4' }
      : size === 'lg'
      ? { box: 'w-12 h-12', title: 'text-lg', sub: 'text-sm', gap: 'gap-3' }
      : size === 'sm'
      ? { box: 'w-8 h-8', title: 'text-sm', sub: 'text-xs', gap: 'gap-2.5' }
      : { box: 'w-9 h-9', title: 'text-base', sub: 'text-xs', gap: 'gap-3' };

  const uid = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex items-center ${dims.gap} select-none ${className}`}>
      <svg
        viewBox="0 0 100 100"
        className={`${dims.box} shrink-0 drop-shadow-sm`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="FreshMate LK Leaf Emblem"
      >
        <defs>
          <linearGradient id={`fm-leaf-outer-${uid}`} x1="15" y1="85" x2="88" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#167D3F" />
            <stop offset="50%" stopColor="#38A849" />
            <stop offset="100%" stopColor="#8CC63F" />
          </linearGradient>
          <linearGradient id={`fm-leaf-inner-${uid}`} x1="25" y1="75" x2="80" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#239646" />
            <stop offset="100%" stopColor="#9ED448" />
          </linearGradient>
        </defs>
        {/* Outer Green Leaf Silhouette */}
        <path
          d="M86 12C52 12 18 27 18 62C18 79 29 90 45 90C76 90 86 58 86 12Z"
          fill={`url(#fm-leaf-outer-${uid})`}
        />
        {/* Inner Highlight Leaf Blade */}
        <path
          d="M79 19C53 20 26 32 26 60C26 73 34 82 46 82C70 82 79 55 79 19Z"
          fill={`url(#fm-leaf-inner-${uid})`}
        />
        {/* Subtle Leaf Vein */}
        <path
          d="M42 46C55 36 68 27 79 19"
          stroke="#B4E364"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
        />
        {/* White Stylized 'M' Stem & Arch */}
        <path
          d="M27 83C31 75 33 67 33 56C33 47 39 45 44 50L50 56C52 58 55 58 57 56L63 50C68 45 73 48 73 56V65"
          stroke="#FFFFFF"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="flex flex-col leading-none text-left">
          <span
            className={`${dims.title} font-extrabold tracking-tight uppercase ${
              lightBg ? 'text-[#3B4248]' : 'text-white'
            }`}
          >
            FRESHMATE
          </span>
          <span
            className={`${dims.sub} font-normal tracking-wide uppercase mt-0.5 ${
              lightBg ? 'text-[#4B535A]' : 'text-[#A1A1AA]'
            }`}
          >
            LK
          </span>
        </div>
      )}
    </div>
  );
};

const StartupSplashScreen = ({ statusText = 'Initializing FreshMate LK Supply-Chain Platform...' }) => (
  <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#FFFFFF_0%,#EAEEF1_100%)] text-[#3B4248] px-6 transition-opacity duration-500">
    <div className="flex flex-col items-center animate-[fadeIn_0.5s_ease-out]">
      <FreshMateLogo size="xl" lightBg={true} />
      <p className="mt-5 text-xs sm:text-sm font-medium tracking-wide text-[#5A636A]">
        Smarter Purchasing. Better Business.
      </p>
      <div className="mt-8 w-52 h-1.5 rounded-full bg-[#DCE2E6] overflow-hidden">
        <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#167D3F] via-[#38A849] to-[#8CC63F] animate-pulse" />
      </div>
      <span className="mt-3 text-[11px] text-[#7A848C]">{statusText}</span>
    </div>
  </div>
);

const ToastContext = createContext({ addToast: () => {} });
const useToast = () => useContext(ToastContext);

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-[#202125] border border-[#34353B] rounded-xl p-3.5 shadow-2xl flex items-start gap-3 transition-all"
          >
            {t.type === 'error' ? (
              <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
            ) : t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
            ) : (
              <Bell className="w-4 h-4 text-white shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white">{t.title}</p>
              {t.message && <p className="text-xs text-[#A1A1AA] mt-0.5 break-words">{t.message}</p>}
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-[#71717A] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const Card = ({ children, className = '' }) => (
  <div className={`bg-[#202125] border border-[#34353B] rounded-xl shadow-sm ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, variant = 'neutral' }) => {
  const styles = {
    neutral: 'bg-[#27282D] text-[#A1A1AA] border-[#34353B]',
    white: 'bg-white text-[#101113] border-white font-semibold',
    success: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30',
    warning: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30',
    danger: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30'
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${styles[variant] || styles.neutral}`}>
      {children}
    </span>
  );
};

const Modal = ({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className={`bg-[#18191C] border border-[#34353B] rounded-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col shadow-2xl`}>
        <div className="flex items-start justify-between p-5 border-b border-[#34353B]">
          <div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            {subtitle && <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#71717A] hover:text-white hover:bg-[#27282D]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-[#18191C] border border-dashed border-[#34353B] rounded-xl">
    <div className="w-11 h-11 rounded-xl bg-[#27282D] border border-[#34353B] flex items-center justify-center mb-3">
      <Icon className="w-5 h-5 text-[#A1A1AA]" />
    </div>
    <h4 className="text-sm font-semibold text-white">{title}</h4>
    <p className="text-xs text-[#71717A] max-w-md mt-1">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        {actionLabel}
      </button>
    )}
  </div>
);

// ============================================================================
// SECTION 6: SUPABASE CONNECTION & SQL SCHEMA MODAL
// ============================================================================
const SupabaseConfigModal = ({ isOpen, onClose, config, onSaveConfig, connectionStatus }) => {
  const { addToast } = useToast();
  const [url, setUrl] = useState(config.url || '');
  const [anonKey, setAnonKey] = useState(config.anonKey || '');
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    setUrl(config.url || '');
    setAnonKey(config.anonKey || '');
  }, [config]);

  const handleCopySql = () => {
    navigator.clipboard.writeText(POSTGRES_SCHEMA_SQL);
    setCopiedSql(true);
    addToast('success', 'SQL Migration Copied', 'Paste and run this script in your Supabase SQL Editor.');
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleApply = (e) => {
    e.preventDefault();
    onSaveConfig({ url: sanitizeSupabaseUrl(url), anonKey: anonKey.trim() });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Supabase PostgreSQL Connection & Schema"
      subtitle="Connected automatically via embedded project credentials"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5 text-xs">
        <div className="p-3.5 rounded-xl bg-[#202125] border border-[#34353B] flex items-center justify-between">
          <div>
            <p className="text-white font-semibold">Database Connection Status</p>
            <p className="text-[#A1A1AA] mt-0.5">{config.url || 'Not configured'}</p>
          </div>
          <Badge variant={connectionStatus === 'connected' ? 'success' : 'warning'}>
            {connectionStatus === 'connected' ? 'Connected to PostgreSQL' : 'Sandbox / Initializing'}
          </Badge>
        </div>

        <form onSubmit={handleApply} className="space-y-3">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Supabase Project URL</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Supabase Publishable / Anon Key</label>
            <input
              type="text"
              required
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white font-mono text-[11px]"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7]">
              Save &amp; Reconnect
            </button>
          </div>
        </form>

        <div className="border-t border-[#34353B] pt-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white font-semibold">Complete 18-Table PostgreSQL Migration Script</p>
              <p className="text-[#71717A]">Run once in Supabase SQL Editor to create all tables &amp; RLS policies</p>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="px-3 py-1.5 rounded-lg bg-[#27282D] border border-[#34353B] text-white hover:bg-[#303136] flex items-center gap-1.5"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSql ? 'Copied SQL' : 'Copy SQL Schema'}
            </button>
          </div>
          <pre className="p-3 rounded-lg bg-[#101113] border border-[#34353B] text-[#A1A1AA] font-mono text-[10px] max-h-48 overflow-y-auto whitespace-pre-wrap">
            {POSTGRES_SCHEMA_SQL}
          </pre>
        </div>
      </div>
    </Modal>
  );
};

// ============================================================================
// SECTION 7: AUTHENTICATION & REGISTRATION SCREEN (SHOP / SUPPLIER / FLEET)
// ============================================================================
const AuthScreen = ({ supabase, onEnterSandbox, onOpenDbSetup, connectionStatus }) => {
  const { addToast } = useToast();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [accountRole, setAccountRole] = useState('shop_owner'); // 'shop_owner' | 'supplier' | 'delivery_partner'
  const [businessType, setBusinessType] = useState('Retail Vegetable Shop');
  const [district, setDistrict] = useState('Colombo');
  const [businessAddress, setBusinessAddress] = useState('');
  const [vehicleType, setVehicleType] = useState('Small delivery van');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleCapacityKg, setVehicleCapacityKg] = useState('500');

  const handleRoleSelect = (nextRole) => {
    setAccountRole(nextRole);
    if (nextRole === 'shop_owner') setBusinessType('Retail Vegetable Shop');
    else if (nextRole === 'supplier') setBusinessType('Commercial Farm / Grower');
    else setBusinessType('Small delivery van');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      addToast('success', 'Authenticated', 'Welcome back to FreshMate LK.');
    } catch (err) {
      addToast('error', 'Authentication Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      addToast('error', 'Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            business_name: accountRole === 'delivery_partner' ? `${vehicleNumber.trim()} Fleet` : businessName.trim(),
            phone: phone.trim(),
            business_type: accountRole === 'delivery_partner' ? vehicleType : businessType,
            district,
            business_address: businessAddress.trim(),
            role: accountRole
          }
        }
      });
      if (error) throw error;

      const userId = data?.user?.id;
      if (userId) {
        await supabase.from('profiles').upsert({
          id: userId,
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          business_name: accountRole === 'delivery_partner' ? `${vehicleNumber.trim()} Fleet` : businessName.trim(),
          business_type: accountRole === 'delivery_partner' ? vehicleType : businessType,
          business_address: businessAddress.trim(),
          district,
          role: accountRole
        });

        if (accountRole === 'supplier') {
          await supabase.from('suppliers').insert({
            owner_user_id: userId,
            supplier_name: businessName.trim(),
            supplier_type: businessType.includes('Wholesaler') ? 'Wholesaler' : 'Farmer',
            contact_person: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
            address: businessAddress.trim(),
            district,
            verification_status: 'Verified'
          });
        } else if (accountRole === 'delivery_partner') {
          await supabase.from('delivery_partners').insert({
            user_id: userId,
            vehicle_type: vehicleType,
            vehicle_number: vehicleNumber.trim().toUpperCase(),
            vehicle_capacity_kg: Number(vehicleCapacityKg) || 500,
            operating_district: district,
            operating_area: businessAddress.trim(),
            verification_status: 'Verified',
            availability_status: 'Online'
          });
        }
      }

      if (data?.session) {
        addToast('success', 'Account Created', 'Your FreshMate LK workspace is ready.');
      } else {
        addToast('success', 'Registration Submitted', 'Check your email to confirm your account, then sign in.');
        setMode('login');
      }
    } catch (err) {
      addToast('error', 'Registration Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) throw error;
      addToast('success', 'Reset Email Dispatched', 'Check your inbox for password recovery instructions.');
      setMode('login');
    } catch (err) {
      addToast('error', 'Recovery Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101113] text-white flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FreshMateLogo size="md" />
          <span className="hidden sm:inline-block h-6 w-px bg-[#34353B] mx-1" />
          <p className="hidden sm:block text-[11px] text-[#71717A]">Smarter Purchasing. Better Business.</p>
        </div>
        <button
          onClick={onOpenDbSetup}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#18191C] border border-[#34353B] text-xs text-[#A1A1AA] hover:text-white"
        >
          <span className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-[#10B981]' : 'bg-[#F59E0B]'}`} />
          <span>Supabase: {connectionStatus === 'connected' ? 'Connected' : 'Ready'}</span>
        </button>
      </div>

      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
        <div className="lg:col-span-6 space-y-5">
          <Badge variant="neutral">B2B Agricultural Supply-Chain Intelligence • Sri Lanka</Badge>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-tight">
            Enterprise Procurement, Stock &amp; GPS Fleet Logistics for Vegetable Businesses.
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Built exclusively for Sri Lankan retail vegetable shops, wholesale traders, commercial growers, and verified delivery partners. Source directly from upcountry &amp; dry-zone farms, manage LKR margins, and track live GPS dispatches.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-[#18191C] border border-[#34353B]">
              <p className="text-xs font-semibold text-white">B2B Wholesale Marketplace</p>
              <p className="text-[11px] text-[#71717A] mt-1">Compare Nuwara Eliya, Dambulla &amp; Welimada farm prices per kg.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#18191C] border border-[#34353B]">
              <p className="text-xs font-semibold text-white">Live GPS Fleet Tracking</p>
              <p className="text-[11px] text-[#71717A] mt-1">Real-time OpenStreetMap &amp; OSRM routing from farm gate to shop.</p>
            </div>
          </div>

          <div className="pt-2">
            <p className="text-[11px] text-[#71717A] mb-2">Instant Interactive Sandbox Preview (No Sign-Up Required):</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onEnterSandbox('shop_owner')}
                className="px-3.5 py-2 rounded-lg bg-[#202125] border border-[#34353B] text-xs text-white hover:bg-[#27282D]"
              >
                Explore Shop Owner Portal &rarr;
              </button>
              <button
                type="button"
                onClick={() => onEnterSandbox('supplier')}
                className="px-3.5 py-2 rounded-lg bg-[#202125] border border-[#34353B] text-xs text-white hover:bg-[#27282D]"
              >
                Explore Supplier Portal &rarr;
              </button>
              <button
                type="button"
                onClick={() => onEnterSandbox('delivery_partner')}
                className="px-3.5 py-2 rounded-lg bg-[#202125] border border-[#34353B] text-xs text-white hover:bg-[#27282D]"
              >
                Explore Delivery Partner GPS &rarr;
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card className="p-6 sm:p-7">
            <div className="flex items-center gap-2 border-b border-[#34353B] pb-4 mb-5">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  mode === 'login' ? 'bg-white text-[#101113] font-semibold' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  mode === 'register' ? 'bg-white text-[#101113] font-semibold' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Create Business Account
              </button>
              {mode === 'forgot' && (
                <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#101113]">
                  Reset Password
                </span>
              )}
            </div>

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#A1A1AA] mb-1">Business Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@lankafreshmart.lk"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[#A1A1AA]">Password</label>
                    <button type="button" onClick={() => setMode('forgot')} className="text-[#A1A1AA] hover:text-white">
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#191A1E] border border-[#34353B] text-white pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-[#71717A] hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : 'Sign In to Workspace'}
                </button>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#A1A1AA] mb-1.5">Select B2B Account Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'shop_owner', label: 'Vegetable Shop' },
                      { id: 'supplier', label: 'Farmer / Wholesaler' },
                      { id: 'delivery_partner', label: 'Delivery Partner' }
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleSelect(r.id)}
                        className={`py-2 px-2 rounded-lg border text-center font-medium transition-colors ${
                          accountRole === r.id
                            ? 'bg-white text-[#101113] border-white font-semibold'
                            : 'bg-[#191A1E] text-[#A1A1AA] border-[#34353B] hover:text-white'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Kasun Perera"
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Phone Number (LK) *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    />
                  </div>
                </div>

                {accountRole !== 'delivery_partner' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#A1A1AA] mb-1">Business / Farm Name *</label>
                      <input
                        type="text"
                        required
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Lanka Fresh Vegetable Mart"
                        className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#A1A1AA] mb-1">Business Type</label>
                      <select
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      >
                        {accountRole === 'shop_owner' ? (
                          <>
                            <option value="Retail Vegetable Shop">Retail Vegetable Shop</option>
                            <option value="Supermarket / Mini-Mart">Supermarket / Mini-Mart</option>
                            <option value="Hotel / Catering Kitchen">Hotel / Catering Kitchen</option>
                          </>
                        ) : (
                          <>
                            <option value="Commercial Farm / Grower">Commercial Farm / Grower</option>
                            <option value="Economic Centre Wholesaler">Economic Centre Wholesaler</option>
                            <option value="Agricultural Cooperative">Agricultural Cooperative</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[#A1A1AA] mb-1">Vehicle Type *</label>
                      <select
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      >
                        {VEHICLE_TYPES.map((vt) => (
                          <option key={vt} value={vt}>
                            {vt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#A1A1AA] mb-1">Vehicle Plate *</label>
                      <input
                        type="text"
                        required
                        value={vehicleNumber}
                        onChange={(e) => setVehicleNumber(e.target.value)}
                        placeholder="WP-LB-4821"
                        className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[#A1A1AA] mb-1">Capacity (kg) *</label>
                      <input
                        type="number"
                        required
                        min="50"
                        value={vehicleCapacityKg}
                        onChange={(e) => setVehicleCapacityKg(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">District *</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    >
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Business / Operating Address *</label>
                    <input
                      type="text"
                      required
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      placeholder="No. 42, Manning Market Road"
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="business@freshmatelk.lk"
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7] disabled:opacity-50"
                >
                  {loading ? 'Creating B2B Account...' : 'Register & Launch Workspace'}
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#A1A1AA] mb-1">Registered Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@lankafreshmart.lk"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="px-4 py-2.5 rounded-lg bg-[#27282D] text-[#A1A1AA]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-lg bg-white text-[#101113] font-semibold"
                  >
                    {loading ? 'Sending...' : 'Send Password Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between text-[11px] text-[#71717A] border-t border-[#34353B] pt-4">
        <span>FreshMate LK • Sri Lanka B2B Agricultural Supply-Chain Platform</span>
        <span>Currency: LKR (Rs.) • Timezone: Asia/Colombo</span>
      </div>
    </div>
  );
};

// ============================================================================
// SECTION 8: INTERACTIVE LEAFLET + OPENSTREETMAP + OSRM GPS LOGISTICS MAP
// ============================================================================
const ensureLeafletLoaded = () =>
  new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('No window'));
    if (window.L) return resolve(window.L);

    if (!document.getElementById('leaflet-css-cdn')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css-cdn';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById('leaflet-js-cdn');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.L));
      return;
    }

    const script = document.createElement('script');
    script.id = 'leaflet-js-cdn';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('Failed to load Leaflet mapping library'));
    document.body.appendChild(script);
  });

const DeliveryLogisticsMap = ({
  pickupLat,
  pickupLng,
  pickupLabel,
  pickupAddress,
  destLat,
  destLng,
  destLabel,
  destAddress,
  driverLat,
  driverLng,
  driverLabel = 'Delivery Partner (Live GPS)',
  routePhase = 'to_destination',
  onRouteCalculated,
  onRequestMyLocation,
  gpsError
}) => {
  const containerRef = React.useRef(null);
  const mapRef = React.useRef(null);
  const layersRef = React.useRef({ markers: [], routeLine: null });
  const [mapLoaded, setMapLoaded] = useState(false);
  const [routeSummary, setRouteSummary] = useState(null);
  const [fullScreen, setFullScreen] = useState(false);

  const validPickup = Number.isFinite(Number(pickupLat)) && Number.isFinite(Number(pickupLng));
  const validDest = Number.isFinite(Number(destLat)) && Number.isFinite(Number(destLng));
  const validDriver = Number.isFinite(Number(driverLat)) && Number.isFinite(Number(driverLng));

  const fitAllBounds = useCallback(() => {
    const map = mapRef.current;
    const L = window.L;
    if (!map || !L) return;
    const pts = [];
    if (validPickup) pts.push([Number(pickupLat), Number(pickupLng)]);
    if (validDest) pts.push([Number(destLat), Number(destLng)]);
    if (validDriver) pts.push([Number(driverLat), Number(driverLng)]);
    if (pts.length > 0) {
      const bounds = L.latLngBounds(pts);
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
    }
  }, [validPickup, validDest, validDriver, pickupLat, pickupLng, destLat, destLng, driverLat, driverLng]);

  useEffect(() => {
    let active = true;
    ensureLeafletLoaded()
      .then((L) => {
        if (!active || !containerRef.current || mapRef.current) return;
        const centerLat = validPickup ? Number(pickupLat) : 7.2906;
        const centerLng = validPickup ? Number(pickupLng) : 80.6337;
        const map = L.map(containerRef.current, {
          center: [centerLat, centerLng],
          zoom: 10,
          zoomControl: false
        });
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          maxZoom: 19
        }).addTo(map);
        mapRef.current = map;
        setMapLoaded(true);
      })
      .catch((err) => console.warn('Leaflet load warning:', err));

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => mapRef.current?.invalidateSize(), 120);
    }
  }, [fullScreen, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    const L = window.L;
    if (!map || !L || !mapLoaded) return;

    layersRef.current.markers.forEach((m) => m.remove());
    layersRef.current.markers = [];
    if (layersRef.current.routeLine) {
      layersRef.current.routeLine.remove();
      layersRef.current.routeLine = null;
    }

    const createBadgeIcon = (tag, bg, border) =>
      L.divIcon({
        className: 'fm-map-pin',
        html: `<div style="background:${bg};color:#fff;border:2px solid ${border};border-radius:999px;padding:3px 8px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.65);">${tag}</div>`,
        iconSize: [70, 24],
        iconAnchor: [35, 12]
      });

    if (validPickup) {
      const m = L.marker([Number(pickupLat), Number(pickupLng)], {
        icon: createBadgeIcon('PICKUP', '#18191C', '#FFFFFF')
      })
        .addTo(map)
        .bindPopup(`<strong>Pickup: ${pickupLabel || 'Supplier'}</strong><br/><span style="font-size:11px">${pickupAddress || ''}</span>`);
      layersRef.current.markers.push(m);
    }

    if (validDest) {
      const m = L.marker([Number(destLat), Number(destLng)], {
        icon: createBadgeIcon('SHOP DROP', '#101113', '#10B981')
      })
        .addTo(map)
        .bindPopup(`<strong>Destination: ${destLabel || 'Vegetable Shop'}</strong><br/><span style="font-size:11px">${destAddress || ''}</span>`);
      layersRef.current.markers.push(m);
    }

    if (validDriver) {
      const m = L.marker([Number(driverLat), Number(driverLng)], {
        icon: createBadgeIcon('DRIVER GPS', '#303136', '#FFFFFF')
      })
        .addTo(map)
        .bindPopup(`<strong>${driverLabel}</strong><br/><span style="font-size:11px">${Number(driverLat).toFixed(5)}, ${Number(driverLng).toFixed(5)}</span>`);
      layersRef.current.markers.push(m);
    }

    let origin = null;
    let target = null;
    if (routePhase === 'to_pickup' && validDriver && validPickup) {
      origin = { lat: Number(driverLat), lng: Number(driverLng) };
      target = { lat: Number(pickupLat), lng: Number(pickupLng) };
    } else if (validDriver && validDest && routePhase === 'to_destination') {
      origin = { lat: Number(driverLat), lng: Number(driverLng) };
      target = { lat: Number(destLat), lng: Number(destLng) };
    } else if (validPickup && validDest) {
      origin = { lat: Number(pickupLat), lng: Number(pickupLng) };
      target = { lat: Number(destLat), lng: Number(destLng) };
    }

    if (origin && target) {
      const controller = new AbortController();
      fetch(
        `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${target.lng},${target.lat}?overview=full&geometries=geojson`,
        { signal: controller.signal }
      )
        .then((r) => r.json())
        .then((json) => {
          if (!mapRef.current) return;
          if (json.routes && json.routes[0]) {
            const route = json.routes[0];
            const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            layersRef.current.routeLine = L.polyline(coords, {
              color: '#FFFFFF',
              weight: 4,
              opacity: 0.9
            }).addTo(mapRef.current);

            const km = Number((route.distance / 1000).toFixed(1));
            const mins = Math.max(5, Math.round(route.duration / 60));
            const summary = { distanceKm: km, durationMins: mins, provider: 'OSRM / OpenStreetMap' };
            setRouteSummary(summary);
            if (onRouteCalculated) onRouteCalculated(summary);
          } else {
            throw new Error('No OSRM route');
          }
        })
        .catch(() => {
          if (!mapRef.current) return;
          layersRef.current.routeLine = L.polyline(
            [
              [origin.lat, origin.lng],
              [target.lat, target.lng]
            ],
            { color: '#A1A1AA', weight: 3, dashArray: '6, 6' }
          ).addTo(mapRef.current);
          const km = haversineKm(origin.lat, origin.lng, target.lat, target.lng);
          const mins = Math.max(8, Math.round((km / 38) * 60));
          const summary = { distanceKm: km, durationMins: mins, provider: 'Direct Geodesic Estimate' };
          setRouteSummary(summary);
          if (onRouteCalculated) onRouteCalculated(summary);
        });

      return () => controller.abort();
    }
  }, [mapLoaded, validPickup, validDest, validDriver, pickupLat, pickupLng, destLat, destLng, driverLat, driverLng, routePhase]);

  useEffect(() => {
    if (mapLoaded) fitAllBounds();
  }, [mapLoaded, fitAllBounds]);

  const externalNavUrl =
    routePhase === 'to_pickup' && validPickup
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${validDriver ? `${driverLat}%2C${driverLng}` : ''}%3B${pickupLat}%2C${pickupLng}`
      : validDest
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${validDriver ? `${driverLat}%2C${driverLng}` : `${pickupLat}%2C${pickupLng}`}%3B${destLat}%2C${destLng}`
      : 'https://www.openstreetmap.org';

  return (
    <div className={fullScreen ? 'fixed inset-0 z-50 bg-[#101113] p-4 flex flex-col' : 'relative rounded-xl overflow-hidden border border-[#34353B] bg-[#141518]'}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#18191C] border-b border-[#34353B] text-xs">
        <div className="flex items-center gap-2">
          <Navigation className="w-3.5 h-3.5 text-white" />
          <span className="font-semibold text-white">
            {routePhase === 'to_pickup' ? 'Active Leg: Driver → Supplier Pickup' : 'Active Leg: Transport → Vegetable Shop'}
          </span>
          {routeSummary && (
            <Badge variant="white">
              {routeSummary.distanceKm} km • ~{routeSummary.durationMins} mins
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {onRequestMyLocation && (
            <button
              type="button"
              onClick={onRequestMyLocation}
              className="px-2.5 py-1 rounded bg-[#27282D] text-white hover:bg-[#303136] flex items-center gap-1"
            >
              <Crosshair className="w-3.5 h-3.5" /> My GPS
            </button>
          )}
          <button
            type="button"
            onClick={fitAllBounds}
            className="px-2.5 py-1 rounded bg-[#27282D] text-[#A1A1AA] hover:text-white"
          >
            Fit Route
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="px-2 py-1 rounded bg-[#27282D] text-white hover:bg-[#303136]"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="px-2 py-1 rounded bg-[#27282D] text-white hover:bg-[#303136]"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => setFullScreen(!fullScreen)}
            className="p-1 rounded bg-[#27282D] text-[#A1A1AA] hover:text-white"
          >
            {fullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {gpsError && (
        <div className="px-4 py-2.5 bg-[#EF4444]/15 border-b border-[#EF4444]/40 flex flex-wrap items-center justify-between gap-2 text-xs text-[#EF4444]">
          <span>{gpsError}</span>
          <a
            href={externalNavUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1 rounded bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7]"
          >
            Open External Navigation &rarr;
          </a>
        </div>
      )}

      <div ref={containerRef} className={fullScreen ? 'flex-1 w-full' : 'w-full h-[380px] sm:h-[430px]'} />

      <div className="px-4 py-2 bg-[#18191C] border-t border-[#34353B] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#71717A]">
        <span>Map Tiles: OpenStreetMap / CARTO Dark • Routing: OSRM</span>
        <a
          href={externalNavUrl}
          target="_blank"
          rel="noreferrer"
          className="text-white hover:underline flex items-center gap-1"
        >
          Launch Turn-by-Turn Navigation <ArrowRight className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

// ============================================================================
// SECTION 9: SHOP OWNER DASHBOARD (REAL KPI CARDS & INTERACTIVE CHARTS)
// ============================================================================
const DashboardView = ({
  inventory,
  sales,
  purchases,
  expenses,
  suppliers,
  onNavigate,
  onQuickSale,
  onQuickStock
}) => {
  const [dateRange, setDateRange] = useState('7d'); // 'today' | '7d' | '30d' | 'all'

  const cutoffDate = useMemo(() => {
    if (dateRange === 'today') return todayISO();
    if (dateRange === '7d') return daysFromNowISO(-7);
    if (dateRange === '30d') return daysFromNowISO(-30);
    return '2000-01-01';
  }, [dateRange]);

  const filteredSales = useMemo(
    () => sales.filter((s) => String(s.sale_date || '') >= cutoffDate),
    [sales, cutoffDate]
  );

  const filteredPurchases = useMemo(
    () => purchases.filter((p) => String(p.order_date || '') >= cutoffDate),
    [purchases, cutoffDate]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => String(e.expense_date || '') >= cutoffDate),
    [expenses, cutoffDate]
  );

  const salesToday = useMemo(
    () => sales.filter((s) => s.sale_date === todayISO()).reduce((sum, s) => sum + Number(s.total_amount || 0), 0),
    [sales]
  );

  const totalPurchasesVal = useMemo(
    () => filteredPurchases.reduce((sum, p) => sum + Number(p.total_amount || 0), 0),
    [filteredPurchases]
  );

  const inventoryValue = useMemo(
    () => inventory.reduce((sum, i) => sum + Number(i.quantity || 0) * Number(i.purchase_price || 0), 0),
    [inventory]
  );

  const estimatedGrossProfit = useMemo(() => {
    const rev = filteredSales.reduce((s, item) => s + Number(item.total_amount || 0), 0);
    const cogs = filteredSales.reduce((s, item) => {
      if (Number(item.cogs_amount) > 0) return s + Number(item.cogs_amount);
      const itemsCost = (item.sale_items || []).reduce(
        (acc, si) => acc + Number(si.quantity || 0) * Number(si.unit_cost || si.unit_price * 0.75),
        0
      );
      return s + itemsCost;
    }, 0);
    return rev - cogs;
  }, [filteredSales]);

  const lowStockCount = useMemo(
    () => inventory.filter((i) => Number(i.quantity) <= Number(i.reorder_level)).length,
    [inventory]
  );

  const pendingPoCount = useMemo(
    () => purchases.filter((p) => ['Pending', 'Accepted', 'Processing', 'Dispatched'].includes(p.status)).length,
    [purchases]
  );

  const expiringSoonCount = useMemo(
    () => inventory.filter((i) => i.expiry_date && i.expiry_date <= daysFromNowISO(3)).length,
    [inventory]
  );

  // Chart 1: Sales Overview Trend
  const salesChartData = useMemo(() => {
    const byDate = {};
    filteredSales.forEach((s) => {
      byDate[s.sale_date] = (byDate[s.sale_date] || 0) + Number(s.total_amount || 0);
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date: date.slice(5), revenue }));
  }, [filteredSales]);

  // Chart 2: Purchase Expenditure Over Time
  const purchaseChartData = useMemo(() => {
    const byDate = {};
    filteredPurchases.forEach((p) => {
      byDate[p.order_date] = (byDate[p.order_date] || 0) + Number(p.total_amount || 0);
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, spend]) => ({ date: date.slice(5), spend }));
  }, [filteredPurchases]);

  // Chart 3: Top Selling Vegetables
  const productPerfData = useMemo(() => {
    const map = {};
    filteredSales.forEach((s) => {
      (s.sale_items || []).forEach((si) => {
        const name = si.products?.product_name || 'Produce';
        map[name] = (map[name] || 0) + Number(si.quantity || 0);
      });
    });
    return Object.entries(map)
      .map(([name, qty]) => ({ name: name.split(' (')[0], qty: Number(qty.toFixed(1)) }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [filteredSales]);

  // Chart 4: Expense Breakdown
  const expenseChartData = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      map[e.expense_category] = (map[e.expense_category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredExpenses]);

  // Chart 5: Stock Overview by Category
  const stockByCategoryData = useMemo(() => {
    const map = {};
    inventory.forEach((i) => {
      const cat = i.products?.category || 'Vegetables';
      map[cat] = (map[cat] || 0) + Number(i.quantity || 0);
    });
    return Object.entries(map).map(([category, stock]) => ({
      category: category.replace(' Vegetables', '').replace(' Agricultural Products', ''),
      stock: Number(stock.toFixed(1))
    }));
  }, [inventory]);

  const MONOCHROME_SHADES = ['#FFFFFF', '#D4D4D8', '#A1A1AA', '#71717A', '#52525B', '#3F3F46'];

  return (
    <div className="space-y-6">
      {/* Top Action & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Vegetable Shop Command Center</h2>
          <p className="text-xs text-[#A1A1AA]">Live LKR purchasing, inventory valuation, gross margin &amp; supplier fulfillment</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#18191C] p-1 border border-[#34353B] text-xs">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'All Time' }
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setDateRange(r.id)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  dateRange === r.id ? 'bg-[#303136] text-white font-medium' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={onQuickSale}
            className="px-3 py-1.5 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Record Sale
          </button>
          <button
            onClick={() => onNavigate('marketplace')}
            className="px-3 py-1.5 rounded-lg bg-[#27282D] border border-[#34353B] text-xs text-white hover:bg-[#303136] flex items-center gap-1.5"
          >
            <Store className="w-3.5 h-3.5" /> Buy Wholesale
          </button>
        </div>
      </div>

      {/* 8 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Total Sales Today</span>
            <Receipt className="w-4 h-4 text-[#71717A]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{formatLKR(salesToday)}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Counter &amp; B2B daily revenue</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Total Purchases ({dateRange})</span>
            <ClipboardList className="w-4 h-4 text-[#71717A]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{formatLKR(totalPurchasesVal)}</p>
          <p className="text-[11px] text-[#71717A] mt-1">{filteredPurchases.length} wholesale purchase orders</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Current Inventory Value</span>
            <Package className="w-4 h-4 text-[#71717A]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{formatLKR(inventoryValue)}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Valued at wholesale purchase cost</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Estimated Gross Profit</span>
            <TrendingUp className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="text-xl font-semibold text-[#10B981] mt-2">{formatLKR(estimatedGrossProfit)}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Sales Revenue minus COGS</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Verified Suppliers</span>
            <Users className="w-4 h-4 text-[#71717A]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{suppliers.length}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Farmers &amp; economic centre traders</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Low Stock Products</span>
            <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{lowStockCount}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Below minimum reorder threshold</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Active Purchase Orders</span>
            <Truck className="w-4 h-4 text-[#71717A]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{pendingPoCount}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Awaiting delivery &amp; stock sync</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A1A1AA]">Stock Expiring Soon</span>
            <Clock className="w-4 h-4 text-[#EF4444]" />
          </div>
          <p className="text-xl font-semibold text-white mt-2">{expiringSoonCount}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Within 72-hour shelf-life window</p>
        </Card>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Sales Revenue Overview (LKR)</h3>
              <p className="text-xs text-[#71717A]">Daily counter &amp; wholesale shop sales</p>
            </div>
          </div>
          <div className="h-60">
            {salesChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#71717A]">No sales data in selected period</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(v) => [formatLKR(v), 'Revenue']}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#FFFFFF" strokeWidth={2} dot={{ r: 3, fill: '#FFFFFF' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Wholesale Purchase Analytics (LKR)</h3>
              <p className="text-xs text-[#71717A]">Procurement spend by order date</p>
            </div>
          </div>
          <div className="h-60">
            {purchaseChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#71717A]">No purchase orders in selected period</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={purchaseChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(v) => [formatLKR(v), 'Purchase Spend']}
                  />
                  <Bar dataKey="spend" fill="#D4D4D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Top-Selling Vegetables</h3>
          <p className="text-xs text-[#71717A] mb-4">Volume sold by produce item</p>
          <div className="h-52">
            {productPerfData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#71717A]">No item sales recorded</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productPerfData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                  <XAxis type="number" stroke="#71717A" fontSize={11} />
                  <YAxis dataKey="name" type="category" stroke="#A1A1AA" fontSize={11} width={75} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar dataKey="qty" fill="#FFFFFF" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Operating Expense Breakdown</h3>
          <p className="text-xs text-[#71717A] mb-4">Expenditure share by category</p>
          <div className="h-52">
            {expenseChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#71717A]">No expenses recorded</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={expenseChartData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={2}>
                    {expenseChartData.map((_, idx) => (
                      <Cell key={idx} fill={MONOCHROME_SHADES[idx % MONOCHROME_SHADES.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(v) => formatLKR(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Current Stock by Category</h3>
          <p className="text-xs text-[#71717A] mb-4">On-hand quantities across shop bins</p>
          <div className="h-52">
            {stockByCategoryData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#71717A]">Inventory is empty</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockByCategoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                  <XAxis dataKey="category" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar dataKey="stock" fill="#A1A1AA" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Low Stock &amp; Expiry Alerts</h3>
            <button onClick={() => onNavigate('inventory')} className="text-xs text-[#A1A1AA] hover:text-white">
              Manage &rarr;
            </button>
          </div>
          {inventory.filter((i) => Number(i.quantity) <= Number(i.reorder_level)).length === 0 ? (
            <p className="text-xs text-[#71717A] py-4">All inventory items are above reorder thresholds.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {inventory
                .filter((i) => Number(i.quantity) <= Number(i.reorder_level))
                .slice(0, 4)
                .map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#18191C] border border-[#34353B]">
                    <div>
                      <p className="text-white font-medium">{item.products?.product_name}</p>
                      <p className="text-[11px] text-[#71717A]">Reorder at {item.reorder_level} {item.unit}</p>
                    </div>
                    <Badge variant={Number(item.quantity) <= 0 ? 'danger' : 'warning'}>
                      {item.quantity} {item.unit}
                    </Badge>
                  </div>
                ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Active Purchase Orders</h3>
            <button onClick={() => onNavigate('purchases')} className="text-xs text-[#A1A1AA] hover:text-white">
              All POs &rarr;
            </button>
          </div>
          {purchases.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4">No wholesale purchase orders recorded yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {purchases.slice(0, 4).map((po) => (
                <div key={po.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#18191C] border border-[#34353B]">
                  <div>
                    <p className="text-white font-medium">{po.order_number}</p>
                    <p className="text-[11px] text-[#71717A]">{po.suppliers?.supplier_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-semibold">{formatLKR(po.total_amount)}</p>
                    <Badge variant={po.status === 'Delivered' ? 'success' : 'neutral'}>{po.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Recent Shop Sales</h3>
            <button onClick={() => onNavigate('sales')} className="text-xs text-[#A1A1AA] hover:text-white">
              All Sales &rarr;
            </button>
          </div>
          {sales.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4">No retail shop sales recorded yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {sales.slice(0, 4).map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#18191C] border border-[#34353B]">
                  <div>
                    <p className="text-white font-medium">{sale.sale_number}</p>
                    <p className="text-[11px] text-[#71717A]">{formatDateLK(sale.sale_date)} • {sale.payment_method}</p>
                  </div>
                  <p className="text-white font-semibold">{formatLKR(sale.total_amount)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// ============================================================================
// SECTION 10: INVENTORY MANAGEMENT MODULE
// ============================================================================
const InventoryView = ({
  supabase,
  profile,
  inventory,
  setInventory,
  products,
  setProducts,
  suppliers,
  onRefresh,
  externalOpenAdd,
  setExternalOpenAdd
}) => {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('updated_at');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    product_name: '',
    category: 'Vegetables',
    quantity: '',
    unit: 'Kilograms',
    purchase_price: '',
    selling_price: '',
    reorder_level: '10',
    expiry_date: daysFromNowISO(5),
    supplier_id: '',
    description: ''
  });

  useEffect(() => {
    if (externalOpenAdd) {
      openAddModal();
      setExternalOpenAdd(false);
    }
  }, [externalOpenAdd]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm({
      product_name: '',
      category: 'Vegetables',
      quantity: '',
      unit: 'Kilograms',
      purchase_price: '',
      selling_price: '',
      reorder_level: '10',
      expiry_date: daysFromNowISO(5),
      supplier_id: suppliers[0]?.id || '',
      description: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      product_name: item.products?.product_name || '',
      category: item.products?.category || 'Vegetables',
      quantity: String(item.quantity),
      unit: item.unit || 'Kilograms',
      purchase_price: String(item.purchase_price),
      selling_price: String(item.selling_price),
      reorder_level: String(item.reorder_level),
      expiry_date: item.expiry_date || '',
      supplier_id: item.supplier_id || '',
      description: item.products?.description || ''
    });
    setIsModalOpen(true);
  };

  const getStockBadge = (item) => {
    const q = Number(item.quantity || 0);
    const r = Number(item.reorder_level || 0);
    if (q <= 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (item.expiry_date && item.expiry_date <= daysFromNowISO(2)) return <Badge variant="danger">Expiring Soon</Badge>;
    if (q <= r) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  const filteredInventory = useMemo(() => {
    return inventory
      .filter((item) => {
        const name = item.products?.product_name || '';
        const matchesSearch = name.toLowerCase().includes(search.toLowerCase());
        const matchesCat = categoryFilter === 'All' || item.products?.category === categoryFilter;
        return matchesSearch && matchesCat;
      })
      .sort((a, b) => {
        if (sortBy === 'quantity') return Number(a.quantity) - Number(b.quantity);
        if (sortBy === 'price') return Number(b.selling_price) - Number(a.selling_price);
        return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
      });
  }, [inventory, search, categoryFilter, sortBy]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const qty = Number(form.quantity);
      const pPrice = Number(form.purchase_price);
      const sPrice = Number(form.selling_price);
      const reorder = Number(form.reorder_level);

      if (!supabase) {
        if (editingItem) {
          setInventory((prev) =>
            prev.map((it) =>
              it.id === editingItem.id
                ? {
                    ...it,
                    quantity: qty,
                    unit: form.unit,
                    purchase_price: pPrice,
                    selling_price: sPrice,
                    reorder_level: reorder,
                    expiry_date: form.expiry_date || null,
                    supplier_id: form.supplier_id || null,
                    products: { ...it.products, product_name: form.product_name, category: form.category, description: form.description },
                    updated_at: new Date().toISOString()
                  }
                : it
            )
          );
          addToast('success', 'Inventory Updated', `${form.product_name} stock & pricing updated.`);
        } else {
          const newProd = {
            id: `local-p-${Date.now()}`,
            product_name: form.product_name,
            category: form.category,
            unit: form.unit,
            description: form.description
          };
          setProducts((prev) => [newProd, ...prev]);
          setInventory((prev) => [
            {
              id: `local-inv-${Date.now()}`,
              shop_id: profile.id,
              product_id: newProd.id,
              products: newProd,
              supplier_id: form.supplier_id || null,
              suppliers: suppliers.find((s) => s.id === form.supplier_id) || null,
              quantity: qty,
              unit: form.unit,
              purchase_price: pPrice,
              selling_price: sPrice,
              reorder_level: reorder,
              expiry_date: form.expiry_date || null,
              is_archived: false,
              updated_at: new Date().toISOString()
            },
            ...prev
          ]);
          addToast('success', 'Stock Item Added', `${form.product_name} added to shop inventory.`);
        }
        setIsModalOpen(false);
        return;
      }

      if (editingItem) {
        await supabase
          .from('products')
          .update({
            product_name: form.product_name.trim(),
            category: form.category,
            unit: form.unit,
            description: form.description.trim()
          })
          .eq('id', editingItem.product_id);

        const delta = qty - Number(editingItem.quantity);
        const { error } = await supabase
          .from('inventory')
          .update({
            quantity: qty,
            unit: form.unit,
            purchase_price: pPrice,
            selling_price: sPrice,
            reorder_level: reorder,
            expiry_date: form.expiry_date || null,
            supplier_id: form.supplier_id || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingItem.id);
        if (error) throw error;

        if (delta !== 0) {
          await supabase.from('stock_movements').insert({
            shop_id: profile.id,
            product_id: editingItem.product_id,
            movement_type: 'ADJUSTMENT',
            quantity: delta,
            notes: 'Manual inventory stock adjustment'
          });
        }
        addToast('success', 'Inventory Updated', `${form.product_name} updated in PostgreSQL.`);
      } else {
        let productId = products.find((p) => p.product_name.toLowerCase() === form.product_name.trim().toLowerCase())?.id;
        if (!productId) {
          const { data: createdProd, error: prodErr } = await supabase
            .from('products')
            .insert({
              product_name: form.product_name.trim(),
              category: form.category,
              unit: form.unit,
              description: form.description.trim()
            })
            .select()
            .single();
          if (prodErr) throw prodErr;
          productId = createdProd.id;
        }

        const { error: invErr } = await supabase.from('inventory').insert({
          shop_id: profile.id,
          product_id: productId,
          supplier_id: form.supplier_id || null,
          quantity: qty,
          unit: form.unit,
          purchase_price: pPrice,
          selling_price: sPrice,
          reorder_level: reorder,
          expiry_date: form.expiry_date || null
        });
        if (invErr) throw invErr;

        await supabase.from('stock_movements').insert({
          shop_id: profile.id,
          product_id: productId,
          movement_type: 'PURCHASE_IN',
          quantity: qty,
          notes: 'Initial shop inventory entry'
        });
        addToast('success', 'Stock Added', `${form.product_name} saved to shop inventory.`);
      }

      setIsModalOpen(false);
      await onRefresh();
    } catch (err) {
      addToast('error', 'Inventory Save Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (item) => {
    if (!supabase) {
      setInventory((prev) => prev.filter((i) => i.id !== item.id));
      addToast('info', 'Stock Entry Archived', `${item.products?.product_name} removed from active inventory.`);
      return;
    }
    await supabase.from('inventory').update({ is_archived: true }).eq('id', item.id);
    addToast('info', 'Stock Entry Archived', `${item.products?.product_name} archived.`);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Shop Inventory Management</h2>
          <p className="text-xs text-[#A1A1AA]">Track vegetable quantities, LKR wholesale vs retail margins, reorder levels &amp; expiry dates</p>
        </div>
        <button
          onClick={openAddModal}
          className="px-4 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] flex items-center gap-1.5 self-start"
        >
          <Plus className="w-3.5 h-3.5" /> Add Inventory Stock
        </button>
      </div>

      {/* Filters & Search */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vegetable or fruit in shop stock..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
        >
          <option value="All">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
        >
          <option value="updated_at">Sort: Recently Updated</option>
          <option value="quantity">Sort: Lowest Stock First</option>
          <option value="price">Sort: Highest Retail Price</option>
        </select>
      </Card>

      {filteredInventory.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No Inventory Records Found"
          description="Add your current vegetable stock or receive a wholesale purchase order to begin tracking."
          actionLabel="Add First Stock Item"
          onAction={openAddModal}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                  <th className="py-3 px-4">Produce Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">On-Hand Qty</th>
                  <th className="py-3 px-4">Buy Cost</th>
                  <th className="py-3 px-4">Retail Price</th>
                  <th className="py-3 px-4">Margin</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34353B]">
                {filteredInventory.map((item) => {
                  const margin = Number(item.selling_price) - Number(item.purchase_price);
                  return (
                    <tr key={item.id} className="hover:bg-[#27282D]/40">
                      <td className="py-3 px-4 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <span>{getProduceIllustration(item.products?.product_name)}</span>
                          <div>
                            <p>{item.products?.product_name}</p>
                            {item.is_demo && <span className="text-[10px] text-[#71717A]">[DEMO]</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#A1A1AA]">{item.products?.category}</td>
                      <td className="py-3 px-4 font-semibold text-white">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-[#A1A1AA]">{formatLKR(item.purchase_price)}</td>
                      <td className="py-3 px-4 text-white font-medium">{formatLKR(item.selling_price)}</td>
                      <td className="py-3 px-4 text-[#10B981]">+{formatLKR(margin)}</td>
                      <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(item.expiry_date)}</td>
                      <td className="py-3 px-4">{getStockBadge(item)}</td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded bg-[#27282D] text-[#A1A1AA] hover:text-white"
                          title="Edit Stock"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleArchive(item)}
                          className="p-1.5 rounded bg-[#27282D] text-[#EF4444] hover:bg-[#303136]"
                          title="Archive Stock"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Update Shop Inventory Stock' : 'Add Produce to Shop Inventory'}
        subtitle="All quantity updates are logged in stock_movements"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={form.product_name}
                onChange={(e) => setForm({ ...form, product_name: e.target.value })}
                placeholder="e.g. Carrot (Nuwara Eliya)"
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Quantity *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Unit *</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                {PRODUCT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Reorder Level *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={form.reorder_level}
                onChange={(e) => setForm({ ...form, reorder_level: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Wholesale Purchase Price (Rs.) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Shop Retail Selling Price (Rs.) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.selling_price}
                onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Expected Expiry Date</label>
              <input
                type="date"
                value={form.expiry_date}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Primary Supplier</label>
              <select
                value={form.supplier_id}
                onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                <option value="">Direct / Unassigned</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.supplier_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
              {saving ? 'Saving...' : 'Save Stock Entry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// SECTION 11: B2B SUPPLIER MARKETPLACE & PRICE COMPARISON
// ============================================================================
const MarketplaceView = ({
  supabase,
  profile,
  supplierProducts,
  purchaseCart,
  setPurchaseCart,
  onProceedToOrder,
  upcomingHarvests = [],
  setUpcomingHarvests,
  harvestPreorders = [],
  setHarvestPreorders,
  onRefresh
}) => {
  const { addToast } = useToast();
  const [marketTab, setMarketTab] = useState('spot'); // 'spot' | 'upcoming'
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortPrice, setSortPrice] = useState('asc');
  const [compareProductName, setCompareProductName] = useState('');
  const [preorderModalListing, setPreorderModalListing] = useState(null);
  const [preorderQty, setPreorderQty] = useState('50');
  const [preorderNotes, setPreorderNotes] = useState('');
  const [submittingPreorder, setSubmittingPreorder] = useState(false);

  const handleSubmitPreorder = async (e) => {
    e.preventDefault();
    if (!preorderModalListing) return;
    const reqQty = Number(preorderQty);
    const remaining = Number(preorderModalListing.estimated_quantity_kg) - Number(preorderModalListing.reserved_quantity_kg || 0);
    if (reqQty <= 0 || reqQty > remaining) {
      addToast('error', 'Invalid Pre-Order Quantity', `Enter a quantity between 1 kg and ${remaining} kg.`);
      return;
    }
    setSubmittingPreorder(true);
    try {
      const nextReserved = Number(preorderModalListing.reserved_quantity_kg || 0) + reqQty;
      const nextStatus = nextReserved >= Number(preorderModalListing.estimated_quantity_kg) ? 'Fully Reserved' : 'Partially Reserved';

      if (!supabase) {
        setUpcomingHarvests?.((prev) =>
          prev.map((h) =>
            h.id === preorderModalListing.id
              ? { ...h, reserved_quantity_kg: nextReserved, status: nextStatus }
              : h
          )
        );
        setHarvestPreorders?.((prev) => [
          {
            id: `local-pre-${Date.now()}`,
            listing_id: preorderModalListing.id,
            shop_id: profile?.id,
            shop_name: profile?.business_name || 'Partner Vegetable Shop',
            supplier_id: preorderModalListing.supplier_id,
            crop_name: preorderModalListing.crop_name,
            requested_quantity_kg: reqQty,
            offered_price_lkr: preorderModalListing.expected_wholesale_price,
            notes: preorderNotes,
            status: 'Pending',
            created_at: new Date().toISOString()
          },
          ...prev
        ]);
        addToast('success', 'Advance Purchase Request Sent', `Requested ${reqQty} kg of ${preorderModalListing.crop_name} for ${formatDateLK(preorderModalListing.expected_harvest_date)}.`);
        setPreorderModalListing(null);
        setPreorderNotes('');
        return;
      }

      await supabase.from('harvest_preorders').insert({
        listing_id: preorderModalListing.id,
        shop_id: profile.id,
        supplier_id: preorderModalListing.supplier_id,
        requested_quantity_kg: reqQty,
        offered_price_lkr: Number(preorderModalListing.expected_wholesale_price),
        notes: preorderNotes.trim()
      });

      await supabase
        .from('upcoming_harvest_listings')
        .update({ reserved_quantity_kg: nextReserved, status: nextStatus })
        .eq('id', preorderModalListing.id);

      addToast('success', 'Advance Pre-Order Submitted', 'Farmer notified of your upcoming harvest reservation.');
      setPreorderModalListing(null);
      setPreorderNotes('');
      if (onRefresh) await onRefresh();
    } catch (err) {
      addToast('error', 'Pre-Order Failed', err.message);
    } finally {
      setSubmittingPreorder(false);
    }
  };

  const filteredListings = useMemo(() => {
    return supplierProducts
      .filter((sp) => {
        const pName = sp.products?.product_name || '';
        const sName = sp.suppliers?.supplier_name || '';
        const matchesSearch =
          pName.toLowerCase().includes(search.toLowerCase()) ||
          sName.toLowerCase().includes(search.toLowerCase()) ||
          (sp.suppliers?.district || '').toLowerCase().includes(search.toLowerCase());
        const matchesCat = category === 'All' || sp.products?.category === category;
        return matchesSearch && matchesCat;
      })
      .sort((a, b) =>
        sortPrice === 'asc'
          ? Number(a.wholesale_price) - Number(b.wholesale_price)
          : Number(b.wholesale_price) - Number(a.wholesale_price)
      );
  }, [supplierProducts, search, category, sortPrice]);

  const handleAddToCart = (listing) => {
    const minQty = Number(listing.min_order_quantity || 10);
    setPurchaseCart((prev) => {
      const existing = prev.find((item) => item.id === listing.id);
      if (existing) {
        return prev.map((item) =>
          item.id === listing.id ? { ...item, orderQty: item.orderQty + minQty } : item
        );
      }
      return [...prev, { ...listing, orderQty: minQty }];
    });
    addToast('success', 'Added to Purchase List', `${listing.products?.product_name} (${minQty} ${listing.products?.unit}) added.`);
  };

  const comparisonItems = useMemo(() => {
    if (!compareProductName) return [];
    const base = compareProductName.split(' (')[0].toLowerCase();
    return supplierProducts.filter((sp) => (sp.products?.product_name || '').toLowerCase().includes(base));
  }, [compareProductName, supplierProducts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">B2B Wholesale Supplier Marketplace</h2>
          <p className="text-xs text-[#A1A1AA]">Procure immediate wholesale stock or reserve upcoming farm harvests directly from Sri Lankan growers</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#18191C] p-1 border border-[#34353B] text-xs">
            <button
              onClick={() => setMarketTab('spot')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                marketTab === 'spot' ? 'bg-[#303136] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Ready Stock ({filteredListings.length})
            </button>
            <button
              onClick={() => setMarketTab('upcoming')}
              className={`px-3 py-1 rounded-md font-medium transition-colors flex items-center gap-1.5 ${
                marketTab === 'upcoming' ? 'bg-[#303136] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Sprout className="w-3.5 h-3.5 text-[#10B981]" />
              Upcoming Harvests ({upcomingHarvests.length})
            </button>
          </div>
          {purchaseCart.length > 0 && (
            <button
              onClick={onProceedToOrder}
              className="px-4 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] flex items-center gap-2 self-start"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Create Purchase Order ({purchaseCart.length} items) &rarr;
            </button>
          )}
        </div>
      </div>

      {marketTab === 'upcoming' ? (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#18191C] border border-[#34353B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <p className="text-white font-semibold">Forward Harvest Pre-Ordering (Supply-Chain Demand Matching)</p>
              <p className="text-[#A1A1AA] mt-0.5">
                Reserve upcoming vegetables &amp; fruits directly from farmers&apos; active AI cultivation plans before harvest day.
              </p>
            </div>
            <Badge variant="success">Zero-Waste Forward Supply</Badge>
          </div>

          {upcomingHarvests.length === 0 ? (
            <EmptyState
              icon={Sprout}
              title="No Upcoming Harvest Listings Published Yet"
              description="When Sri Lankan farmers publish their AI Smart Farming cultivation plans, their projected harvest dates and quantities appear here for advance shop booking."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcomingHarvests.map((uh) => {
                const availKg = Math.max(0, Number(uh.estimated_quantity_kg) - Number(uh.reserved_quantity_kg || 0));
                return (
                  <Card key={uh.id} className="p-5 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-[#18191C] border border-[#34353B] flex items-center justify-center text-xl">
                            {getProduceIllustration(uh.crop_name)}
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-white">{uh.crop_name}</h3>
                            <p className="text-[11px] text-[#71717A]">{uh.category} • {uh.quality_grade}</p>
                          </div>
                        </div>
                        <Badge variant={availKg > 0 ? 'success' : 'neutral'}>{uh.status}</Badge>
                      </div>

                      <div className="p-3 rounded-lg bg-[#18191C] border border-[#34353B] space-y-1.5 text-xs">
                        <p className="text-white font-medium">{uh.suppliers?.supplier_name || 'Verified Farmer'}</p>
                        <p className="text-[11px] text-[#A1A1AA] flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {uh.pickup_location} ({uh.district})
                        </p>
                        <p className="text-[11px] text-[#10B981] flex items-center gap-1 font-medium">
                          <CalendarCheck className="w-3 h-3" /> Expected Harvest: {formatDateLK(uh.expected_harvest_date)}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-[10px] text-[#71717A] block">Est. Rate</span>
                          <span className="text-sm font-bold text-white">{formatLKR(uh.expected_wholesale_price)}</span>
                          <span className="text-[10px] text-[#71717A]"> / kg</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#71717A] block">Unreserved</span>
                          <span className="text-white font-semibold">{availKg} kg</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#71717A] block">Total Crop</span>
                          <span className="text-[#A1A1AA]">{uh.estimated_quantity_kg} kg</span>
                        </div>
                      </div>
                    </div>

                    <button
                      disabled={availKg <= 0}
                      onClick={() => {
                        setPreorderModalListing(uh);
                        setPreorderQty(String(Math.min(50, availKg)));
                      }}
                      className="w-full py-2.5 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] disabled:opacity-40"
                    >
                      {availKg > 0 ? 'Request Advance Harvest Reservation' : 'Fully Reserved'}
                    </button>
                  </Card>
                );
              })}
            </div>
          )}

          {harvestPreorders.length > 0 && (
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">My Submitted Harvest Pre-Orders</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#34353B] text-[#71717A]">
                      <th className="py-2 px-3">Crop</th>
                      <th className="py-2 px-3">Reserved Qty</th>
                      <th className="py-2 px-3">Agreed Est. Price</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#34353B]">
                    {harvestPreorders.map((po) => (
                      <tr key={po.id}>
                        <td className="py-2.5 px-3 text-white font-medium">{po.crop_name}</td>
                        <td className="py-2.5 px-3 text-white">{po.requested_quantity_kg} kg</td>
                        <td className="py-2.5 px-3 text-[#A1A1AA]">{formatLKR(po.offered_price_lkr)} / kg</td>
                        <td className="py-2.5 px-3"><Badge variant="white">{po.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <>
          {/* Marketplace Filter Bar */}
          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search produce, supplier name, or district (e.g. Nuwara Eliya, Dambulla)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
            >
              <option value="All">All Categories</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={sortPrice}
              onChange={(e) => setSortPrice(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
            >
              <option value="asc">Wholesale Price: Low to High</option>
              <option value="desc">Wholesale Price: High to Low</option>
            </select>
          </Card>

          {/* Wholesale Produce Cards Grid */}
          {filteredListings.length === 0 ? (
            <EmptyState
              icon={Store}
              title="No Wholesale Produce Found"
              description="Adjust your search query or category filter to view available farm and economic centre listings."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredListings.map((sp) => (
                <Card key={sp.id} className="p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[#18191C] border border-[#34353B] flex items-center justify-center text-xl">
                          {getProduceIllustration(sp.products?.product_name)}
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">{sp.products?.product_name}</h3>
                          <p className="text-[11px] text-[#71717A]">{sp.products?.category} • {sp.quality_grade}</p>
                        </div>
                      </div>
                      <Badge variant={sp.availability_status === 'Available' ? 'success' : 'warning'}>
                        {sp.availability_status}
                      </Badge>
                    </div>

                    <div className="p-3 rounded-lg bg-[#18191C] border border-[#34353B] space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-white font-medium">{sp.suppliers?.supplier_name}</span>
                        <span className="text-white flex items-center gap-1 text-[11px]">
                          <Star className="w-3 h-3 fill-white" /> {sp.suppliers?.rating || '4.8'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A1A1AA] flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {sp.suppliers?.district} ({sp.suppliers?.supplier_type})
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-[10px] text-[#71717A] block">Wholesale Rate</span>
                        <span className="text-sm font-bold text-white">{formatLKR(sp.wholesale_price)}</span>
                        <span className="text-[10px] text-[#71717A]"> / kg</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#71717A] block">Available</span>
                        <span className="text-white font-semibold">{sp.available_quantity} kg</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#71717A] block">Min Order</span>
                        <span className="text-[#A1A1AA]">{sp.min_order_quantity} kg</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#34353B]">
                    <button
                      onClick={() => handleAddToCart(sp)}
                      className="flex-1 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7]"
                    >
                      + Add to Order
                    </button>
                    <button
                      onClick={() => setCompareProductName(sp.products?.product_name || '')}
                      className="px-3 py-2 rounded-lg bg-[#27282D] border border-[#34353B] text-xs text-white hover:bg-[#303136]"
                      title="Compare supplier prices"
                    >
                      Compare
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Supplier Price Comparison Drawer Modal */}
          <Modal
            isOpen={Boolean(compareProductName)}
            onClose={() => setCompareProductName('')}
            title={`Supplier Wholesale Comparison: ${compareProductName}`}
            subtitle="Compare live farm-gate & economic centre pricing across verified Sri Lankan suppliers"
          >
            <div className="space-y-2.5 text-xs">
              {comparisonItems.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl bg-[#202125] border border-[#34353B] flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">{item.suppliers?.supplier_name}</p>
                    <p className="text-[#A1A1AA]">{item.suppliers?.district} • {item.quality_grade} • {item.available_quantity} kg available</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">{formatLKR(item.wholesale_price)} / kg</p>
                    <button
                      onClick={() => {
                        handleAddToCart(item);
                        setCompareProductName('');
                      }}
                      className="mt-1 px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                    >
                      Select
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Modal>

          {/* Advance Harvest Reservation Modal */}
          <Modal
            isOpen={Boolean(preorderModalListing)}
            onClose={() => setPreorderModalListing(null)}
            title={`Advance Harvest Reservation: ${preorderModalListing?.crop_name}`}
            subtitle={`Expected Harvest: ${formatDateLK(preorderModalListing?.expected_harvest_date)} • Grower: ${preorderModalListing?.suppliers?.supplier_name}`}
          >
            <form onSubmit={handleSubmitPreorder} className="space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-[#202125] border border-[#34353B] flex items-center justify-between">
                <span className="text-[#A1A1AA]">Estimated Harvest Price:</span>
                <span className="text-white font-bold">{formatLKR(preorderModalListing?.expected_wholesale_price)} / kg</span>
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1">Quantity to Reserve (kg) *</label>
                <input
                  type="number"
                  min="5"
                  max={
                    preorderModalListing
                      ? Number(preorderModalListing.estimated_quantity_kg) - Number(preorderModalListing.reserved_quantity_kg || 0)
                      : 1000
                  }
                  required
                  value={preorderQty}
                  onChange={(e) => setPreorderQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                />
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1">Delivery / Packaging Preference Note</label>
                <input
                  type="text"
                  value={preorderNotes}
                  onChange={(e) => setPreorderNotes(e.target.value)}
                  placeholder="e.g. Require delivery to Manning Market stall on harvest morning"
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPreorderModalListing(null)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
                  Cancel
                </button>
                <button type="submit" disabled={submittingPreorder} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
                  {submittingPreorder ? 'Submitting...' : 'Confirm Advance Pre-Order'}
                </button>
              </div>
            </form>
          </Modal>
        </>
      )}
    </div>
  );
};

// ============================================================================
// SECTION 18B: AI SMART FARMING ADVISOR & CROP RECOMMENDATION SYSTEM
// ============================================================================
const AISmartFarmingAdvisorView = ({
  supabase,
  profile,
  suppliers,
  supplierProducts,
  purchases,
  sales,
  cultivationPlans,
  setCultivationPlans,
  upcomingHarvests,
  setUpcomingHarvests,
  harvestPreorders,
  setHarvestPreorders,
  onRefresh
}) => {
  const { addToast } = useToast();
  const mySupplier = useMemo(
    () => suppliers.find((s) => s.owner_user_id === profile?.id) || suppliers[0],
    [suppliers, profile]
  );

  const [advisorTab, setAdvisorTab] = useState('recommendations'); // 'recommendations' | 'calculator' | 'forecast' | 'waste' | 'planner'
  const [selectedDistrict, setSelectedDistrict] = useState(mySupplier?.district || profile?.district || 'Nuwara Eliya');
  const [landArea, setLandArea] = useState('1.5');
  const [landUnit, setLandUnit] = useState('Acres'); // 'Acres' | 'Perches'
  const [budgetLkr, setBudgetLkr] = useState('250000');
  const [waterAvailability, setWaterAvailability] = useState('Irrigated / Reliable');
  const [preferredCategory, setPreferredCategory] = useState('All');
  const [plannedPlantDate, setPlannedPlantDate] = useState(todayISO());
  const [farmingExperience, setFarmingExperience] = useState('Intermediate (3-7 yrs)');

  // Weather State (Open-Meteo real weather API without inventing forecasts if unavailable)
  const [weatherData, setWeatherData] = useState(null);
  const [weatherStatus, setWeatherStatus] = useState('loading'); // 'loading' | 'live' | 'unavailable'

  // Cultivation Plan Modal
  const [planModalCrop, setPlanModalCrop] = useState(null);
  const [planQty, setPlanQty] = useState('');
  const [planPlantDate, setPlanPlantDate] = useState(todayISO());
  const [planExpenses, setPlanExpenses] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [savingPlan, setSavingPlan] = useState(false);

  const monsoonContext = useMemo(() => getSriLankaMonsoonContext(plannedPlantDate), [plannedPlantDate]);

  useEffect(() => {
    const coords = SRI_LANKA_DISTRICT_COORDS[selectedDistrict];
    if (!coords) {
      setWeatherStatus('unavailable');
      setWeatherData(null);
      return;
    }
    let active = true;
    setWeatherStatus('loading');
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current=temperature_2m,relative_humidity_2m,precipitation&daily=temperature_2m_max,precipitation_sum&timezone=Asia%2FColombo&forecast_days=7`
    )
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json?.current) {
          const weeklyRain = Array.isArray(json.daily?.precipitation_sum)
            ? json.daily.precipitation_sum.reduce((s, v) => s + Number(v || 0), 0)
            : null;
          setWeatherData({
            tempC: json.current.temperature_2m,
            humidity: json.current.relative_humidity_2m,
            currentRainMm: json.current.precipitation,
            weeklyRainMm: weeklyRain !== null ? Number(weeklyRain.toFixed(1)) : null
          });
          setWeatherStatus('live');
        } else {
          setWeatherStatus('unavailable');
          setWeatherData(null);
        }
      })
      .catch(() => {
        if (active) {
          setWeatherStatus('unavailable');
          setWeatherData(null);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDistrict]);

  const effectiveAcres = useMemo(() => {
    const val = Math.max(0.05, Number(landArea) || 0.5);
    return landUnit === 'Perches' ? val / 160 : val;
  }, [landArea, landUnit]);

  const hasRichHistoricalData = useMemo(
    () => purchases.length >= 10 && sales.length >= 15,
    [purchases.length, sales.length]
  );

  // Core AI Crop Analysis Engine grounded in FreshMate LK data + Sri Lankan Agronomics
  const analyzedCrops = useMemo(() => {
    return SRI_LANKA_CROP_KNOWLEDGE.filter(
      (c) => preferredCategory === 'All' || c.category === preferredCategory
    )
      .map((crop) => {
        const kw = crop.key;
        // 1. Observed FreshMate LK Marketplace Supply
        const matchingListings = supplierProducts.filter((sp) =>
          (sp.products?.product_name || '').toLowerCase().includes(kw)
        );
        const currentMarketSupplyKg = matchingListings.reduce(
          (sum, sp) => sum + Number(sp.available_quantity || 0),
          0
        );
        const avgListedPrice =
          matchingListings.length > 0
            ? matchingListings.reduce((sum, sp) => sum + Number(sp.wholesale_price || 0), 0) /
              matchingListings.length
            : crop.baselinePriceLkr;

        // 2. Observed FreshMate LK Purchase Orders & Retail Shop Sales Velocity
        const poDemandKg = purchases
          .flatMap((po) => po.purchase_order_items || [])
          .filter((it) => (it.products?.product_name || '').toLowerCase().includes(kw))
          .reduce((sum, it) => sum + Number(it.quantity || 0), 0);

        const retailSalesKg = sales
          .flatMap((s) => s.sale_items || [])
          .filter((si) => (si.products?.product_name || '').toLowerCase().includes(kw))
          .reduce((sum, si) => sum + Number(si.quantity || 0), 0);

        // Projected Seasonal Market Demand (30-90 day window)
        const observedMonthlySignal = (poDemandKg + retailSalesKg) * 4.2;
        const predictedSeasonalDemandKg = Math.round(
          Math.max(crop.yieldPerAcreKg * 0.65, observedMonthlySignal + crop.yieldPerAcreKg * 0.45)
        );

        // Existing Supply (Spot Marketplace + Other Farmers' Active Cultivation Plans)
        const activeCompetingPlansKg = cultivationPlans
          .filter((cp) => cp.crop_name.toLowerCase().includes(kw) && cp.growth_stage !== 'Harvested')
          .reduce((sum, cp) => sum + Number(cp.planned_quantity_kg || 0), 0);
        const estimatedTotalSupplyKg = Math.round(currentMarketSupplyKg + activeCompetingPlansKg);

        // Potential Supply Gap & Safe Recommended Cultivation Quantity
        const rawSupplyGapKg = predictedSeasonalDemandKg - estimatedTotalSupplyKg;
        const landCapacityKg = Math.round(effectiveAcres * crop.yieldPerAcreKg);
        const budgetCapacityKg = Math.floor((Number(budgetLkr) || 250000) / crop.costPerKgLkr);
        const waterFactor =
          waterAvailability === 'Rain-fed Only' && crop.waterNeed === 'High'
            ? 0.55
            : waterAvailability === 'Limited / Well'
            ? 0.8
            : 1.0;

        // Prevent overproduction: cap recommendation at 65% of remaining market gap & farm capacity
        const safeMarketShareKg = rawSupplyGapKg > 0 ? Math.round(rawSupplyGapKg * 0.65) : Math.round(predictedSeasonalDemandKg * 0.12);
        const recommendedQtyKg = Math.max(
          100,
          Math.min(Math.round(landCapacityKg * waterFactor), budgetCapacityKg, safeMarketShareKg)
        );

        // District & Weather Suitability
        const isDistrictSuitable = crop.suitableDistricts.includes(selectedDistrict);
        let weatherWarning = null;
        if (!isDistrictSuitable) {
          weatherWarning = `${selectedDistrict} is outside the primary agro-ecological zone for ${crop.cropName}. Yield and quality may decline.`;
        } else if (
          weatherStatus === 'live' &&
          weatherData &&
          (weatherData.tempC < crop.idealTempRange[0] || weatherData.tempC > crop.idealTempRange[1])
        ) {
          weatherWarning = `Current ${selectedDistrict} temperature (${weatherData.tempC}°C) is outside optimal ${crop.idealTempRange[0]}–${crop.idealTempRange[1]}°C range.`;
        } else if (waterAvailability === 'Rain-fed Only' && monsoonContext.droughtRisk.includes('High')) {
          weatherWarning = `High dry-zone drought risk during ${monsoonContext.seasonName} without supplemental irrigation.`;
        }

        // Price Prediction (Harvest Window)
        const supplyRatio = estimatedTotalSupplyKg / Math.max(1, predictedSeasonalDemandKg);
        const priceAdjustmentFactor = supplyRatio < 0.55 ? 1.12 : supplyRatio > 1.1 ? 0.84 : 1.02;
        const predictedHarvestPriceLkr = Math.round(avgListedPrice * priceAdjustmentFactor);
        const priceDeltaPct = Math.round(((predictedHarvestPriceLkr - avgListedPrice) / Math.max(1, avgListedPrice)) * 100);

        // Economics
        const estimatedCostLkr = Math.round(recommendedQtyKg * crop.costPerKgLkr);
        const expectedRevenueLkr = Math.round(recommendedQtyKg * predictedHarvestPriceLkr);
        const expectedProfitLkr = expectedRevenueLkr - estimatedCostLkr;
        const profitMarginPct = Math.round((expectedProfitLkr / Math.max(1, expectedRevenueLkr)) * 100);

        // Demand Level & Oversupply Risk
        const demandLevel =
          rawSupplyGapKg >= 3000 && isDistrictSuitable
            ? 'High'
            : rawSupplyGapKg >= 800
            ? 'Medium'
            : 'Low';

        const oversupplyRisk =
          supplyRatio >= 1.25
            ? 'Critical'
            : supplyRatio >= 0.95
            ? 'High'
            : supplyRatio >= 0.7
            ? 'Medium'
            : 'Low';

        const harvestDateEst = daysFromNowISO(crop.durationDays);

        const explanation =
          oversupplyRisk === 'Critical' || oversupplyRisk === 'High'
            ? `${crop.cropName} shows elevated supply (${estimatedTotalSupplyKg.toLocaleString()} kg) relative to projected demand (${predictedSeasonalDemandKg.toLocaleString()} kg). Cultivate only under confirmed shop pre-orders or reduce acreage.`
            : `${crop.cropName} is recommended for ${selectedDistrict} because projected seasonal demand (${predictedSeasonalDemandKg.toLocaleString()} kg) exceeds current marketplace supply (${estimatedTotalSupplyKg.toLocaleString()} kg) by ${Math.max(0, rawSupplyGapKg).toLocaleString()} kg. Expected harvesting around ${formatDateLK(harvestDateEst)} aligns with favorable wholesale pricing (${formatLKR(predictedHarvestPriceLkr)}/kg).`;

        return {
          ...crop,
          currentMarketSupplyKg,
          estimatedTotalSupplyKg,
          predictedSeasonalDemandKg,
          supplyGapKg: Math.max(0, rawSupplyGapKg),
          recommendedQtyKg,
          avgListedPrice: Math.round(avgListedPrice),
          predictedHarvestPriceLkr,
          priceDeltaPct,
          estimatedCostLkr,
          expectedRevenueLkr,
          expectedProfitLkr,
          profitMarginPct,
          demandLevel,
          oversupplyRisk,
          isDistrictSuitable,
          weatherWarning,
          plantingDateEst: plannedPlantDate,
          harvestDateEst,
          explanation,
          score:
            (isDistrictSuitable ? 40 : 5) +
            (demandLevel === 'High' ? 35 : demandLevel === 'Medium' ? 20 : 5) +
            (oversupplyRisk === 'Low' ? 25 : oversupplyRisk === 'Medium' ? 12 : -15)
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [
    preferredCategory,
    supplierProducts,
    purchases,
    sales,
    cultivationPlans,
    effectiveAcres,
    budgetLkr,
    waterAvailability,
    selectedDistrict,
    weatherStatus,
    weatherData,
    monsoonContext,
    plannedPlantDate
  ]);

  // 1, 2, 3-Month Demand Trajectory Chart Data
  const multiMonthForecastData = useMemo(() => {
    const top4 = analyzedCrops.slice(0, 4);
    return ['Current Month', 'Month +1', 'Month +2', 'Month +3 (Harvest)'].map((horizon, idx) => {
      const row = { horizon };
      top4.forEach((c) => {
        const seasonalWave = idx === 3 ? 1.18 : idx === 2 ? 1.1 : idx === 1 ? 1.04 : 0.92;
        row[c.cropName.split(' (')[0]] = Math.round((c.predictedSeasonalDemandKg / 3) * seasonalWave);
      });
      return row;
    });
  }, [analyzedCrops]);

  const openCreatePlanModal = (crop) => {
    setPlanModalCrop(crop);
    setPlanQty(String(crop.recommendedQtyKg));
    setPlanPlantDate(plannedPlantDate);
    setPlanExpenses(String(crop.estimatedCostLkr));
    setPublishImmediately(true);
  };

  const handleSaveCultivationPlan = async (e) => {
    e.preventDefault();
    if (!planModalCrop) return;
    setSavingPlan(true);
    try {
      const qtyNum = Number(planQty);
      const harvestDt = (() => {
        const d = new Date(planPlantDate);
        d.setDate(d.getDate() + planModalCrop.durationDays);
        return d.toISOString().split('T')[0];
      })();

      if (!supabase) {
        const newPlanId = `local-cp-${Date.now()}`;
        const newPlan = {
          id: newPlanId,
          supplier_id: mySupplier?.id || 'demo-s-1',
          crop_name: planModalCrop.cropName,
          category: planModalCrop.category,
          recommended_quantity_kg: planModalCrop.recommendedQtyKg,
          planned_quantity_kg: qtyNum,
          actual_harvest_kg: null,
          land_area: Number(landArea),
          land_unit: landUnit,
          district: selectedDistrict,
          planting_date: planPlantDate,
          expected_harvest_date: harvestDt,
          estimated_cost_lkr: Number(planExpenses),
          actual_expenses_lkr: 0,
          expected_wholesale_price: planModalCrop.predictedHarvestPriceLkr,
          growth_stage: 'Planted',
          ai_rationale: planModalCrop.explanation,
          is_published: publishImmediately
        };
        setCultivationPlans((prev) => [newPlan, ...prev]);

        if (publishImmediately) {
          setUpcomingHarvests((prev) => [
            {
              id: `local-uh-${Date.now()}`,
              cultivation_plan_id: newPlanId,
              supplier_id: mySupplier?.id || 'demo-s-1',
              suppliers: mySupplier,
              crop_name: planModalCrop.cropName,
              category: planModalCrop.category,
              expected_harvest_date: harvestDt,
              estimated_quantity_kg: qtyNum,
              reserved_quantity_kg: 0,
              expected_wholesale_price: planModalCrop.predictedHarvestPriceLkr,
              district: selectedDistrict,
              pickup_location: mySupplier?.address || `${selectedDistrict} Farm Gate`,
              quality_grade: 'Grade A',
              status: 'Open for Pre-Orders'
            },
            ...prev
          ]);
        }

        addToast(
          'success',
          'Cultivation Plan Created',
          publishImmediately
            ? `${planModalCrop.cropName} added to your planner & published to Upcoming Harvest Listings!`
            : `${planModalCrop.cropName} saved to your Cultivation Planner.`
        );
        setPlanModalCrop(null);
        setAdvisorTab('planner');
        return;
      }

      const { data: createdPlan, error } = await supabase
        .from('cultivation_plans')
        .insert({
          supplier_id: mySupplier.id,
          crop_name: planModalCrop.cropName,
          category: planModalCrop.category,
          recommended_quantity_kg: planModalCrop.recommendedQtyKg,
          planned_quantity_kg: qtyNum,
          land_area: Number(landArea),
          land_unit: landUnit,
          district: selectedDistrict,
          planting_date: planPlantDate,
          expected_harvest_date: harvestDt,
          estimated_cost_lkr: Number(planExpenses),
          expected_wholesale_price: planModalCrop.predictedHarvestPriceLkr,
          growth_stage: 'Planted',
          ai_rationale: planModalCrop.explanation,
          is_published: publishImmediately
        })
        .select()
        .single();
      if (error) throw error;

      if (publishImmediately && createdPlan) {
        await supabase.from('upcoming_harvest_listings').insert({
          cultivation_plan_id: createdPlan.id,
          supplier_id: mySupplier.id,
          crop_name: planModalCrop.cropName,
          category: planModalCrop.category,
          expected_harvest_date: harvestDt,
          estimated_quantity_kg: qtyNum,
          expected_wholesale_price: planModalCrop.predictedHarvestPriceLkr,
          district: selectedDistrict,
          pickup_location: mySupplier.address || `${selectedDistrict} Farm Gate`,
          quality_grade: 'Grade A'
        });
      }

      addToast('success', 'Cultivation Plan Saved', 'Synced with FreshMate LK PostgreSQL database.');
      setPlanModalCrop(null);
      setAdvisorTab('planner');
      if (onRefresh) await onRefresh();
    } catch (err) {
      addToast('error', 'Failed to Save Plan', err.message);
    } finally {
      setSavingPlan(false);
    }
  };

  const handleUpdateGrowthStage = async (plan, nextStage) => {
    if (!supabase) {
      setCultivationPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, growth_stage: nextStage } : p))
      );
      addToast('success', 'Crop Stage Updated', `${plan.crop_name} marked as ${nextStage}.`);
      return;
    }
    await supabase.from('cultivation_plans').update({ growth_stage: nextStage }).eq('id', plan.id);
    addToast('success', 'Crop Stage Updated', `${plan.crop_name} updated to ${nextStage}.`);
    if (onRefresh) await onRefresh();
  };

  const handlePublishExistingPlan = async (plan) => {
    if (!supabase) {
      setCultivationPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, is_published: true } : p))
      );
      setUpcomingHarvests((prev) => [
        {
          id: `local-uh-${Date.now()}`,
          cultivation_plan_id: plan.id,
          supplier_id: mySupplier?.id || 'demo-s-1',
          suppliers: mySupplier,
          crop_name: plan.crop_name,
          category: plan.category,
          expected_harvest_date: plan.expected_harvest_date,
          estimated_quantity_kg: plan.planned_quantity_kg,
          reserved_quantity_kg: 0,
          expected_wholesale_price: plan.expected_wholesale_price,
          district: plan.district,
          pickup_location: mySupplier?.address || `${plan.district} Farm Gate`,
          quality_grade: 'Grade A',
          status: 'Open for Pre-Orders'
        },
        ...prev
      ]);
      addToast('success', 'Published to Marketplace', 'Shop owners can now pre-order your upcoming harvest.');
      return;
    }
    await supabase.from('cultivation_plans').update({ is_published: true }).eq('id', plan.id);
    await supabase.from('upcoming_harvest_listings').insert({
      cultivation_plan_id: plan.id,
      supplier_id: mySupplier.id,
      crop_name: plan.crop_name,
      category: plan.category,
      expected_harvest_date: plan.expected_harvest_date,
      estimated_quantity_kg: plan.planned_quantity_kg,
      expected_wholesale_price: plan.expected_wholesale_price,
      district: plan.district,
      pickup_location: mySupplier.address || `${plan.district} Farm Gate`
    });
    addToast('success', 'Published to Marketplace', 'Upcoming harvest listing is live.');
    if (onRefresh) await onRefresh();
  };

  const handlePreorderDecision = async (preorder, nextStatus) => {
    if (!supabase) {
      setHarvestPreorders((prev) =>
        prev.map((po) => (po.id === preorder.id ? { ...po, status: nextStatus } : po))
      );
      addToast('success', `Pre-Order ${nextStatus}`, `Shop advance request marked as ${nextStatus}.`);
      return;
    }
    await supabase.from('harvest_preorders').update({ status: nextStatus }).eq('id', preorder.id);
    addToast('success', `Pre-Order ${nextStatus}`, 'Shop owner notified.');
    if (onRefresh) await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header & Data Transparency Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#18191C] border border-[#34353B] p-5 rounded-xl">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-[#10B981]" />
              AI Smart Farming Advisor &amp; Crop Recommendation System
            </h2>
            <Badge variant={hasRichHistoricalData ? 'success' : 'warning'}>
              {hasRichHistoricalData ? 'Full Historical Model' : 'Preliminary Market & Agronomic Estimates'}
            </Badge>
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Align Sri Lankan farm cultivation with real vegetable shop demand, wholesale price trends, monsoon suitability &amp; zero-waste supply caps.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#101113] p-1 rounded-lg border border-[#34353B]">
          {[
            { id: 'recommendations', label: 'AI Crop Recommendations' },
            { id: 'calculator', label: 'Quantity Calculator' },
            { id: 'forecast', label: 'Demand & Price Forecast' },
            { id: 'waste', label: 'Waste Prevention' },
            { id: 'planner', label: `Cultivation Planner (${cultivationPlans.length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setAdvisorTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                advisorTab === t.id ? 'bg-[#303136] text-white font-semibold' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Transparency Notice when historical DB volume is still building */}
      {!hasRichHistoricalData && (
        <div className="p-3.5 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 flex items-start gap-3 text-xs text-[#F59E0B]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Preliminary Market Estimates Notice</p>
            <p className="text-[#A1A1AA] mt-0.5">
              FreshMate LK currently has {purchases.length} recorded purchase orders and {sales.length} retail shop sales. Forecasts combine live platform transactions with Sri Lankan Maha/Yala baseline agronomic benchmarks and are refined automatically as more shop orders accumulate.
            </p>
          </div>
        </div>
      )}

      {/* Weather & Sri Lanka Seasonal Intelligence Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Active Cultivation Season</span>
            <Calendar className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="text-xs font-semibold text-white pt-1">{monsoonContext.seasonName}</p>
          <p className="text-[11px] text-[#71717A]">{monsoonContext.rainfallNote}</p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>District Microclimate ({selectedDistrict})</span>
            <Thermometer className="w-4 h-4 text-white" />
          </div>
          {weatherStatus === 'live' && weatherData ? (
            <>
              <p className="text-base font-semibold text-white pt-1">
                {weatherData.tempC}°C • {weatherData.humidity}% Humidity
              </p>
              <p className="text-[11px] text-[#10B981]">
                7-Day Forecast Rain: {weatherData.weeklyRainMm ?? 0} mm (Open-Meteo Live)
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold text-white pt-1">Live Weather Feed Unavailable</p>
              <p className="text-[11px] text-[#71717A]">Using seasonal agro-ecological district norms (no invented weather data).</p>
            </>
          )}
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Drought &amp; Flood Risk</span>
            <CloudRain className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <p className="text-xs font-semibold text-white pt-1">Drought: {monsoonContext.droughtRisk}</p>
          <p className="text-[11px] text-[#71717A]">Flood Risk: {monsoonContext.floodRisk}</p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Farm Profile &amp; District</span>
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
          >
            {SRI_LANKA_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d} District
              </option>
            ))}
          </select>
        </Card>
      </div>

      {/* TAB 1: AI CROP RECOMMENDATIONS */}
      {advisorTab === 'recommendations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {analyzedCrops.map((crop) => (
              <Card key={crop.key} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#18191C] border border-[#34353B] flex items-center justify-center text-2xl">
                        {getProduceIllustration(crop.cropName)}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{crop.cropName}</h3>
                        <p className="text-[11px] text-[#71717A]">
                          {crop.category} • Growing Duration: {crop.durationDays} Days
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge
                        variant={
                          crop.demandLevel === 'High'
                            ? 'success'
                            : crop.demandLevel === 'Medium'
                            ? 'white'
                            : 'neutral'
                        }
                      >
                        {crop.demandLevel} Demand
                      </Badge>
                      <Badge
                        variant={
                          crop.oversupplyRisk === 'Critical' || crop.oversupplyRisk === 'High'
                            ? 'danger'
                            : crop.oversupplyRisk === 'Medium'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        Oversupply Risk: {crop.oversupplyRisk}
                      </Badge>
                    </div>
                  </div>

                  {/* AI Explanation Box */}
                  <div className="p-3 rounded-lg bg-[#18191C] border border-[#34353B] text-xs text-[#D4D4D8] leading-relaxed">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#10B981] block mb-1">
                      AI Recommendation Rationale
                    </span>
                    {crop.explanation}
                  </div>

                  {crop.weatherWarning && (
                    <div className="p-2.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[11px] text-[#EF4444] flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{crop.weatherWarning}</span>
                    </div>
                  )}

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                    <div className="p-2.5 rounded-lg bg-[#141518] border border-[#34353B]">
                      <span className="text-[10px] text-[#71717A] block">Pred. Wholesale</span>
                      <span className="font-bold text-white">{formatLKR(crop.predictedHarvestPriceLkr)}/kg</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#141518] border border-[#34353B]">
                      <span className="text-[10px] text-[#71717A] block">Safe Target Qty</span>
                      <span className="font-bold text-[#10B981]">{crop.recommendedQtyKg.toLocaleString()} kg</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#141518] border border-[#34353B]">
                      <span className="text-[10px] text-[#71717A] block">Est. Net Profit</span>
                      <span className="font-bold text-white">{formatLKR(crop.expectedProfitLkr)}</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#141518] border border-[#34353B]">
                      <span className="text-[10px] text-[#71717A] block">Spoilage Risk</span>
                      <span className="font-medium text-[#A1A1AA]">{crop.spoilageRisk}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between text-[11px] text-[#A1A1AA] pt-1">
                    <span>Planting: <strong className="text-white">{formatDateLK(crop.plantingDateEst)}</strong></span>
                    <span>Est. Harvest: <strong className="text-white">{formatDateLK(crop.harvestDateEst)}</strong></span>
                    <span>Market Gap: <strong className="text-white">{crop.supplyGapKg.toLocaleString()} kg</strong></span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-[#34353B]">
                  <button
                    onClick={() => openCreatePlanModal(crop)}
                    className="flex-1 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7]"
                  >
                    + Create Cultivation Plan &amp; Publish Harvest
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SMART CULTIVATION QUANTITY CALCULATOR */}
      {advisorTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#10B981]" />
              <h3 className="text-sm font-semibold text-white">Farm Resource &amp; Supply-Gap Parameters</h3>
            </div>
            <p className="text-[#A1A1AA]">
              Enter your farm constraints. The AI caps production targets to prevent overproduction beyond realistic Sri Lankan market demand.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#A1A1AA] mb-1">Available Land Area</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={landArea}
                  onChange={(e) => setLandArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                />
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1">Land Unit</label>
                <select
                  value={landUnit}
                  onChange={(e) => setLandUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                >
                  <option value="Acres">Acres</option>
                  <option value="Perches">Perches (160 = 1 Acre)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#A1A1AA] mb-1">Cultivation Budget (Rs.)</label>
                <input
                  type="number"
                  min="5000"
                  step="5000"
                  value={budgetLkr}
                  onChange={(e) => setBudgetLkr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                />
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1">Water Availability</label>
                <select
                  value={waterAvailability}
                  onChange={(e) => setWaterAvailability(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                >
                  <option value="Irrigated / Reliable">Irrigated / Reliable</option>
                  <option value="Limited / Well">Limited / Agro-Well</option>
                  <option value="Rain-fed Only">Rain-fed Only</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#A1A1AA] mb-1">Expected Planting Date</label>
                <input
                  type="date"
                  value={plannedPlantDate}
                  onChange={(e) => setPlannedPlantDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                />
              </div>
              <div>
                <label className="block text-[#A1A1AA] mb-1">Preferred Category</label>
                <select
                  value={preferredCategory}
                  onChange={(e) => setPreferredCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                >
                  <option value="All">All Vegetables &amp; Fruits</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[#A1A1AA] mb-1">Farming Experience (Optional)</label>
              <select
                value={farmingExperience}
                onChange={(e) => setFarmingExperience(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                <option value="Beginner (< 3 yrs)">Beginner (&lt; 3 yrs)</option>
                <option value="Intermediate (3-7 yrs)">Intermediate (3–7 yrs)</option>
                <option value="Commercial Grower (7+ yrs)">Commercial Grower (7+ yrs)</option>
              </select>
            </div>
          </Card>

          <div className="lg:col-span-7 space-y-4">
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-[#34353B]">
                <h3 className="text-sm font-semibold text-white">
                  Personalized Supply-Gap Production Caps ({effectiveAcres.toFixed(2)} Acres in {selectedDistrict})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                      <th className="py-3 px-4">Crop</th>
                      <th className="py-3 px-4">Est. Demand</th>
                      <th className="py-3 px-4">Existing Supply</th>
                      <th className="py-3 px-4">Supply Gap</th>
                      <th className="py-3 px-4">Safe Target Qty</th>
                      <th className="py-3 px-4">Est. Cost</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#34353B]">
                    {analyzedCrops.map((c) => (
                      <tr key={c.key} className="hover:bg-[#27282D]/40">
                        <td className="py-3 px-4 text-white font-medium">{c.cropName.split(' (')[0]}</td>
                        <td className="py-3 px-4 text-[#A1A1AA]">{c.predictedSeasonalDemandKg.toLocaleString()} kg</td>
                        <td className="py-3 px-4 text-[#A1A1AA]">{c.estimatedTotalSupplyKg.toLocaleString()} kg</td>
                        <td className="py-3 px-4 text-white font-medium">{c.supplyGapKg.toLocaleString()} kg</td>
                        <td className="py-3 px-4 text-[#10B981] font-bold">{c.recommendedQtyKg.toLocaleString()} kg</td>
                        <td className="py-3 px-4 text-[#A1A1AA]">{formatLKR(c.estimatedCostLkr)}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => openCreatePlanModal(c)}
                            className="px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                          >
                            Plan
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: MARKET DEMAND & WHOLESALE PRICE PREDICTION */}
      {advisorTab === 'forecast' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-white mb-1">1, 2 &amp; 3-Month Market Demand Forecast (kg)</h3>
              <p className="text-xs text-[#71717A] mb-4">Projected monthly vegetable shop demand trajectory</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={multiMonthForecastData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                    <XAxis dataKey="horizon" stroke="#71717A" fontSize={11} />
                    <YAxis stroke="#71717A" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {analyzedCrops.slice(0, 4).map((c, i) => {
                      const colors = ['#FFFFFF', '#10B981', '#A1A1AA', '#F59E0B'];
                      return (
                        <Line
                          key={c.key}
                          type="monotone"
                          dataKey={c.cropName.split(' (')[0]}
                          stroke={colors[i % colors.length]}
                          strokeWidth={2}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-white mb-1">Demand vs. Existing Supply Comparison (kg)</h3>
              <p className="text-xs text-[#71717A] mb-4">Identifying real market supply gaps across Sri Lanka</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analyzedCrops.slice(0, 6).map((c) => ({
                      crop: c.cropName.split(' (')[0],
                      Demand: c.predictedSeasonalDemandKg,
                      Supply: c.estimatedTotalSupplyKg
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#34353B" />
                    <XAxis dataKey="crop" stroke="#71717A" fontSize={11} />
                    <YAxis stroke="#71717A" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#18191C', borderColor: '#34353B', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Demand" fill="#FFFFFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Supply" fill="#71717A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="p-4 border-b border-[#34353B] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Wholesale Harvest Price Forecast (Estimated vs. Guaranteed Disclaimer)</h3>
                <p className="text-xs text-[#71717A]">
                  Prices below are AI statistical estimates based on FreshMate LK listings &amp; supply ratios — not guaranteed fixed market prices.
                </p>
              </div>
              <Badge variant="neutral">{hasRichHistoricalData ? 'Confidence: High' : 'Confidence: Preliminary Estimate'}</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                    <th className="py-3 px-4">Produce</th>
                    <th className="py-3 px-4">Current Avg Wholesale</th>
                    <th className="py-3 px-4">Predicted Harvest Price (Est.)</th>
                    <th className="py-3 px-4">Expected Price Shift</th>
                    <th className="py-3 px-4">Best Selling Window</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34353B]">
                  {analyzedCrops.map((c) => (
                    <tr key={c.key}>
                      <td className="py-3 px-4 text-white font-medium">{c.cropName}</td>
                      <td className="py-3 px-4 text-[#A1A1AA]">{formatLKR(c.avgListedPrice)} / kg</td>
                      <td className="py-3 px-4 text-white font-semibold">{formatLKR(c.predictedHarvestPriceLkr)} / kg</td>
                      <td className="py-3 px-4">
                        <Badge variant={c.priceDeltaPct >= 0 ? 'success' : 'danger'}>
                          {c.priceDeltaPct >= 0 ? `+${c.priceDeltaPct}%` : `${c.priceDeltaPct}%`}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-[#A1A1AA]">
                        {formatDateLK(c.harvestDateEst)} – {formatDateLK(daysFromNowISO(c.durationDays + 14))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: WASTE PREVENTION INTELLIGENCE */}
      {advisorTab === 'waste' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#18191C] border border-[#34353B] text-xs space-y-1">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
              Waste Prevention Intelligence &amp; Glut Mitigation
            </h3>
            <p className="text-[#A1A1AA]">
              Monitors collective farmer cultivation plans and economic centre supply to prevent vegetable gluts, price crashes, and post-harvest spoilage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analyzedCrops.map((c) => (
              <Card key={c.key} className="p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{c.cropName}</span>
                  <Badge
                    variant={
                      c.oversupplyRisk === 'Critical' || c.oversupplyRisk === 'High'
                        ? 'danger'
                        : c.oversupplyRisk === 'Medium'
                        ? 'warning'
                        : 'success'
                    }
                  >
                    Oversupply Risk: {c.oversupplyRisk}
                  </Badge>
                </div>
                <p className="text-[#A1A1AA] leading-relaxed">
                  {c.oversupplyRisk === 'Critical' || c.oversupplyRisk === 'High'
                    ? `Warning: The market is projected to receive ${c.estimatedTotalSupplyKg.toLocaleString()} kg of ${c.cropName.split(' (')[0]} against ${c.predictedSeasonalDemandKg.toLocaleString()} kg demand during your planned harvesting window. This may increase competition and reduce wholesale prices.`
                    : `Supply-demand balance is healthy (${c.estimatedTotalSupplyKg.toLocaleString()} kg supply vs. ${c.predictedSeasonalDemandKg.toLocaleString()} kg demand). Spoilage risk is ${c.spoilageRisk}.`}
                </p>
                <div className="p-3 rounded-lg bg-[#141518] border border-[#34353B] space-y-1.5">
                  <span className="text-[10px] font-semibold uppercase text-[#71717A] block">
                    Recommended Waste-Prevention Actions
                  </span>
                  <ul className="list-disc list-inside text-[#D4D4D8] space-y-1">
                    <li>Cap cultivation at <strong>{c.recommendedQtyKg.toLocaleString()} kg</strong> unless pre-sold to shops.</li>
                    <li>Publish harvest early on FreshMate LK to lock in advance shop pre-orders.</li>
                    {c.spoilageRisk === 'High' && (
                      <li>Arrange refrigerated or dawn-dispatch fleet transport immediately upon harvest.</li>
                    )}
                  </ul>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: FARMER CULTIVATION PLANNER & UPCOMING HARVEST LISTINGS */}
      {advisorTab === 'planner' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Active Farm Cultivation Plans &amp; Progress Tracker</h3>
              <p className="text-xs text-[#A1A1AA]">Compare AI recommended targets with your actual planting progress and publish harvests to shops</p>
            </div>
            <button
              onClick={() => setAdvisorTab('recommendations')}
              className="px-3.5 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] self-start"
            >
              + Add Plan from AI Recommendations
            </button>
          </div>

          {cultivationPlans.length === 0 ? (
            <EmptyState
              icon={Sprout}
              title="No Cultivation Plans Created Yet"
              description="Select a recommended crop from the AI Crop Recommendations tab to start tracking growth stages and pre-selling your harvest."
              actionLabel="Browse AI Crop Recommendations"
              onAction={() => setAdvisorTab('recommendations')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {cultivationPlans.map((plan) => {
                const stages = ['Planned', 'Planted', 'Vegetative Growth', 'Flowering / Fruiting', 'Ready for Harvest', 'Harvested'];
                const stageIdx = Math.max(0, stages.indexOf(plan.growth_stage));
                const progressPct = Math.round(((stageIdx + 1) / stages.length) * 100);
                return (
                  <Card key={plan.id} className="p-5 space-y-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-white">{plan.crop_name}</h4>
                        <p className="text-[#71717A]">
                          {plan.land_area} {plan.land_unit} • {plan.district}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="white">{plan.growth_stage}</Badge>
                        {plan.is_published && <Badge variant="success">Published to Marketplace</Badge>}
                      </div>
                    </div>

                    {/* Visual Growth Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#A1A1AA]">
                        <span>Cultivation Progress</span>
                        <span>{progressPct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#141518] overflow-hidden">
                        <div className="h-full bg-[#10B981] transition-all" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-[#18191C] border border-[#34353B]">
                      <div>
                        <span className="text-[10px] text-[#71717A] block">AI Recommended</span>
                        <span className="text-white font-semibold">{Number(plan.recommended_quantity_kg).toLocaleString()} kg</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#71717A] block">Actual Planned</span>
                        <span className="text-[#10B981] font-semibold">{Number(plan.planned_quantity_kg).toLocaleString()} kg</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#71717A] block">Est. Harvest Date</span>
                        <span className="text-white font-semibold">{formatDateLK(plan.expected_harvest_date)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <select
                        value={plan.growth_stage}
                        onChange={(e) => handleUpdateGrowthStage(plan, e.target.value)}
                        className="px-3 py-1.5 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
                      >
                        {stages.map((st) => (
                          <option key={st} value={st}>
                            Stage: {st}
                          </option>
                        ))}
                      </select>

                      {!plan.is_published && (
                        <button
                          onClick={() => handlePublishExistingPlan(plan)}
                          className="px-3 py-1.5 rounded-lg bg-white text-[#101113] font-semibold"
                        >
                          Publish Upcoming Harvest
                        </button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Incoming Shop Advance Purchase Requests */}
          {harvestPreorders.length > 0 && (
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Incoming Shop Advance Harvest Pre-Orders</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#34353B] text-[#71717A]">
                      <th className="py-2 px-3">Crop</th>
                      <th className="py-2 px-3">Requested Qty</th>
                      <th className="py-2 px-3">Offered Rate</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#34353B]">
                    {harvestPreorders.map((po) => (
                      <tr key={po.id}>
                        <td className="py-2.5 px-3 text-white font-medium">{po.crop_name}</td>
                        <td className="py-2.5 px-3 text-white">{po.requested_quantity_kg} kg</td>
                        <td className="py-2.5 px-3 text-[#A1A1AA]">{formatLKR(po.offered_price_lkr)} / kg</td>
                        <td className="py-2.5 px-3"><Badge variant="white">{po.status}</Badge></td>
                        <td className="py-2.5 px-3 text-right space-x-2">
                          {po.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handlePreorderDecision(po, 'Accepted')}
                                className="px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => handlePreorderDecision(po, 'Declined')}
                                className="px-2.5 py-1 rounded bg-[#27282D] text-[#EF4444]"
                              >
                                Decline
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Create Cultivation Plan Modal */}
      <Modal
        isOpen={Boolean(planModalCrop)}
        onClose={() => setPlanModalCrop(null)}
        title={`Create Cultivation Plan: ${planModalCrop?.cropName}`}
        subtitle={`AI Safe Target: ${planModalCrop?.recommendedQtyKg?.toLocaleString()} kg • District: ${selectedDistrict}`}
      >
        <form onSubmit={handleSaveCultivationPlan} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Planned Cultivation Quantity (kg) *</label>
              <input
                type="number"
                min="50"
                required
                value={planQty}
                onChange={(e) => setPlanQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Planting Date *</label>
              <input
                type="date"
                required
                value={planPlantDate}
                onChange={(e) => setPlanPlantDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Estimated Cultivation Budget (LKR) *</label>
            <input
              type="number"
              min="1000"
              required
              value={planExpenses}
              onChange={(e) => setPlanExpenses(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-[#D4D4D8] cursor-pointer">
            <input
              type="checkbox"
              checked={publishImmediately}
              onChange={(e) => setPublishImmediately(e.target.checked)}
              className="rounded border-[#34353B]"
            />
            <span>Publish immediately to B2B Upcoming Harvest Listings for shop pre-orders</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPlanModalCrop(null)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
              Cancel
            </button>
            <button type="submit" disabled={savingPlan} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
              {savingPlan ? 'Saving...' : 'Save Cultivation Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// SECTION 13: SUPPLIERS DIRECTORY, PURCHASE ORDERS, SALES & EXPENSES
// ============================================================================
const SuppliersView = ({ suppliers, supplierProducts }) => {
  const [search, setSearch] = useState('');
  const filtered = useMemo(
    () =>
      suppliers.filter(
        (s) =>
          (s.supplier_name || '').toLowerCase().includes(search.toLowerCase()) ||
          (s.district || '').toLowerCase().includes(search.toLowerCase())
      ),
    [suppliers, search]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Verified Agricultural Suppliers &amp; Wholesalers</h2>
        <p className="text-xs text-[#A1A1AA]">Direct farm-gate growers and Sri Lankan Economic Centre wholesale traders</p>
      </div>
      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter suppliers by name or district..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-xs text-white"
          />
        </div>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((sup) => {
          const listingCount = supplierProducts.filter((sp) => sp.supplier_id === sup.id).length;
          return (
            <Card key={sup.id} className="p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">{sup.supplier_name}</h3>
                  <p className="text-[#71717A]">{sup.supplier_type} • {sup.district}</p>
                </div>
                <Badge variant={sup.verification_status === 'Verified' ? 'success' : 'neutral'}>
                  {sup.verification_status}
                </Badge>
              </div>
              <p className="text-[#A1A1AA]">{sup.address}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#34353B] text-[#A1A1AA]">
                <span>Contact: {sup.contact_person} ({sup.phone})</span>
                <span className="text-white font-semibold">{listingCount} Listings</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

const PurchaseOrdersView = ({
  supabase,
  profile,
  suppliers,
  purchases,
  setPurchases,
  inventory,
  setInventory,
  purchaseCart,
  setPurchaseCart,
  onRefresh
}) => {
  const { addToast } = useToast();
  const [deliveryDate, setDeliveryDate] = useState(daysFromNowISO(1));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cartSubtotal = useMemo(
    () => purchaseCart.reduce((sum, it) => sum + Number(it.orderQty || 0) * Number(it.wholesale_price || 0), 0),
    [purchaseCart]
  );

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (purchaseCart.length === 0) return;
    setSubmitting(true);
    try {
      const supplierId = purchaseCart[0].supplier_id;
      const supplierObj = suppliers.find((s) => s.id === supplierId) || purchaseCart[0].suppliers;
      const orderNum = `PO-${todayISO().replace(/-/g, '')}-${Math.floor(100 + Math.random() * 899)}`;
      const deliveryFee = 1500;
      const totalAmount = cartSubtotal + deliveryFee;

      if (!supabase) {
        const newPo = {
          id: `local-po-${Date.now()}`,
          shop_id: profile.id,
          supplier_id: supplierId,
          suppliers: supplierObj,
          order_number: orderNum,
          order_date: todayISO(),
          delivery_date: deliveryDate,
          subtotal: cartSubtotal,
          delivery_fee: deliveryFee,
          total_amount: totalAmount,
          status: 'Pending',
          payment_status: 'Unpaid',
          inventory_synced: false,
          notes,
          purchase_order_items: purchaseCart.map((c, idx) => ({
            id: `local-poi-${Date.now()}-${idx}`,
            product_id: c.product_id,
            products: c.products,
            quantity: Number(c.orderQty),
            unit_price: Number(c.wholesale_price),
            total_price: Number(c.orderQty) * Number(c.wholesale_price)
          }))
        };
        setPurchases((prev) => [newPo, ...prev]);
        setPurchaseCart([]);
        setNotes('');
        addToast('success', 'Purchase Order Submitted', `${orderNum} dispatched to ${supplierObj?.supplier_name}.`);
        return;
      }

      const { data: createdPo, error } = await supabase
        .from('purchase_orders')
        .insert({
          shop_id: profile.id,
          supplier_id: supplierId,
          order_number: orderNum,
          order_date: todayISO(),
          delivery_date: deliveryDate,
          subtotal: cartSubtotal,
          delivery_fee: deliveryFee,
          total_amount: totalAmount,
          notes: notes.trim()
        })
        .select()
        .single();
      if (error) throw error;

      for (const item of purchaseCart) {
        await supabase.from('purchase_order_items').insert({
          order_id: createdPo.id,
          product_id: item.product_id,
          quantity: Number(item.orderQty),
          unit_price: Number(item.wholesale_price),
          total_price: Number(item.orderQty) * Number(item.wholesale_price)
        });
      }

      setPurchaseCart([]);
      setNotes('');
      addToast('success', 'Purchase Order Created', `${orderNum} saved in PostgreSQL.`);
      await onRefresh();
    } catch (err) {
      addToast('error', 'Order Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeliveredAndSync = async (po) => {
    if (po.inventory_synced) {
      addToast('info', 'Already Synced', 'This order has already been added to shop inventory.');
      return;
    }
    if (!supabase) {
      setPurchases((prev) =>
        prev.map((p) => (p.id === po.id ? { ...p, status: 'Delivered', inventory_synced: true } : p))
      );
      setInventory((prev) => {
        const next = [...prev];
        (po.purchase_order_items || []).forEach((it) => {
          const existingIdx = next.findIndex((inv) => inv.product_id === it.product_id);
          if (existingIdx >= 0) {
            next[existingIdx] = {
              ...next[existingIdx],
              quantity: Number(next[existingIdx].quantity) + Number(it.quantity),
              purchase_price: Number(it.unit_price),
              updated_at: new Date().toISOString()
            };
          } else {
            next.unshift({
              id: `local-inv-${Date.now()}-${it.product_id}`,
              shop_id: profile.id,
              product_id: it.product_id,
              products: it.products,
              quantity: Number(it.quantity),
              unit: it.products?.unit || 'Kilograms',
              purchase_price: Number(it.unit_price),
              selling_price: Math.round(Number(it.unit_price) * 1.28),
              reorder_level: 15,
              expiry_date: daysFromNowISO(6),
              updated_at: new Date().toISOString()
            });
          }
        });
        return next;
      });
      addToast('success', 'Delivery Confirmed & Stock Synced', `${po.order_number} quantities added to inventory.`);
      return;
    }

    await supabase
      .from('purchase_orders')
      .update({ status: 'Delivered', inventory_synced: true })
      .eq('id', po.id);

    for (const it of po.purchase_order_items || []) {
      const existing = inventory.find((inv) => inv.product_id === it.product_id);
      if (existing) {
        await supabase
          .from('inventory')
          .update({
            quantity: Number(existing.quantity) + Number(it.quantity),
            purchase_price: Number(it.unit_price),
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);
      } else {
        await supabase.from('inventory').insert({
          shop_id: profile.id,
          product_id: it.product_id,
          supplier_id: po.supplier_id,
          quantity: Number(it.quantity),
          unit: it.products?.unit || 'Kilograms',
          purchase_price: Number(it.unit_price),
          selling_price: Math.round(Number(it.unit_price) * 1.28),
          reorder_level: 15,
          expiry_date: daysFromNowISO(6)
        });
      }
      await supabase.from('stock_movements').insert({
        shop_id: profile.id,
        product_id: it.product_id,
        movement_type: 'PURCHASE_IN',
        quantity: Number(it.quantity),
        reference_id: po.order_number,
        notes: `PO Delivery Sync (${po.order_number})`
      });
    }
    addToast('success', 'Delivery Confirmed & Synced', 'Inventory quantities updated once.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Wholesale Purchase Order Management</h2>
        <p className="text-xs text-[#A1A1AA]">Submit orders to suppliers, track dispatches &amp; confirm delivery into shop inventory</p>
      </div>

      {purchaseCart.length > 0 && (
        <Card className="p-5 space-y-4 text-xs border-white/30">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Draft Wholesale Purchase Order ({purchaseCart.length} items)</h3>
            <button onClick={() => setPurchaseCart([])} className="text-[#EF4444] hover:underline">
              Clear Cart
            </button>
          </div>
          <div className="space-y-2">
            {purchaseCart.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#18191C] border border-[#34353B]">
                <div>
                  <p className="text-white font-medium">{item.products?.product_name}</p>
                  <p className="text-[#71717A]">{item.suppliers?.supplier_name} • {formatLKR(item.wholesale_price)} / kg</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={item.orderQty}
                    onChange={(e) =>
                      setPurchaseCart((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, orderQty: Number(e.target.value) } : c))
                      )
                    }
                    className="w-20 px-2 py-1 rounded bg-[#191A1E] border border-[#34353B] text-white"
                  />
                  <span className="text-white font-semibold w-24 text-right">
                    {formatLKR(Number(item.orderQty) * Number(item.wholesale_price))}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Expected Delivery Date</label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Order Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning stall delivery instructions..."
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7]"
              >
                {submitting ? 'Submitting...' : `Submit PO (${formatLKR(cartSubtotal + 1500)})`}
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4">Total (LKR)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Stock Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#34353B]">
              {purchases.map((po) => (
                <tr key={po.id}>
                  <td className="py-3 px-4 text-white font-semibold">{po.order_number}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">{po.suppliers?.supplier_name}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(po.order_date)}</td>
                  <td className="py-3 px-4 text-white font-semibold">{formatLKR(po.total_amount)}</td>
                  <td className="py-3 px-4">
                    <Badge variant={po.status === 'Delivered' ? 'success' : 'white'}>{po.status}</Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {!po.inventory_synced && po.status !== 'Rejected' && po.status !== 'Cancelled' ? (
                      <button
                        onClick={() => handleConfirmDeliveredAndSync(po)}
                        className="px-3 py-1.5 rounded bg-white text-[#101113] font-semibold"
                      >
                        Confirm Delivery &amp; Add Stock
                      </button>
                    ) : (
                      <span className="text-[#10B981] font-medium">Synced to Inventory</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const SalesView = ({
  supabase,
  profile,
  inventory,
  setInventory,
  sales,
  setSales,
  onRefresh,
  externalOpenSale,
  setExternalOpenSale
}) => {
  const { addToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvId, setSelectedInvId] = useState('');
  const [qty, setQty] = useState('5');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (externalOpenSale) {
      setSelectedInvId(inventory[0]?.id || '');
      setIsModalOpen(true);
      setExternalOpenSale(false);
    }
  }, [externalOpenSale, inventory]);

  const handleRecordSale = async (e) => {
    e.preventDefault();
    const invItem = inventory.find((i) => i.id === selectedInvId) || inventory[0];
    if (!invItem) {
      addToast('error', 'No Stock Selected', 'Add stock to inventory before recording a sale.');
      return;
    }
    const sellQty = Number(qty);
    if (sellQty <= 0 || sellQty > Number(invItem.quantity)) {
      addToast('error', 'Insufficient Stock', `Only ${invItem.quantity} ${invItem.unit} available.`);
      return;
    }
    setSaving(true);
    try {
      const total = sellQty * Number(invItem.selling_price);
      const cogs = sellQty * Number(invItem.purchase_price);
      const saleNum = `SL-${todayISO().replace(/-/g, '')}-${Math.floor(100 + Math.random() * 899)}`;

      if (!supabase) {
        setSales((prev) => [
          {
            id: `local-sale-${Date.now()}`,
            shop_id: profile.id,
            sale_number: saleNum,
            sale_date: todayISO(),
            total_amount: total,
            cogs_amount: cogs,
            payment_method: paymentMethod,
            notes,
            sale_items: [
              {
                id: `local-si-${Date.now()}`,
                product_id: invItem.product_id,
                products: invItem.products,
                quantity: sellQty,
                unit_price: Number(invItem.selling_price),
                unit_cost: Number(invItem.purchase_price),
                total_price: total
              }
            ]
          },
          ...prev
        ]);
        setInventory((prev) =>
          prev.map((i) => (i.id === invItem.id ? { ...i, quantity: Number(i.quantity) - sellQty } : i))
        );
        addToast('success', 'Sale Recorded', `${saleNum} (${formatLKR(total)}) logged & inventory deducted.`);
        setIsModalOpen(false);
        return;
      }

      const { data: createdSale, error } = await supabase
        .from('sales')
        .insert({
          shop_id: profile.id,
          sale_number: saleNum,
          sale_date: todayISO(),
          total_amount: total,
          cogs_amount: cogs,
          payment_method: paymentMethod,
          notes: notes.trim()
        })
        .select()
        .single();
      if (error) throw error;

      await supabase.from('sale_items').insert({
        sale_id: createdSale.id,
        product_id: invItem.product_id,
        quantity: sellQty,
        unit_price: Number(invItem.selling_price),
        unit_cost: Number(invItem.purchase_price),
        total_price: total
      });

      await supabase
        .from('inventory')
        .update({ quantity: Number(invItem.quantity) - sellQty, updated_at: new Date().toISOString() })
        .eq('id', invItem.id);

      await supabase.from('stock_movements').insert({
        shop_id: profile.id,
        product_id: invItem.product_id,
        movement_type: 'SALE_OUT',
        quantity: -sellQty,
        reference_id: saleNum,
        notes: 'Shop sale deduction'
      });

      addToast('success', 'Sale Recorded', `${saleNum} saved to PostgreSQL.`);
      setIsModalOpen(false);
      await onRefresh();
    } catch (err) {
      addToast('error', 'Sale Recording Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Vegetable Shop Sales &amp; POS Ledger</h2>
          <p className="text-xs text-[#A1A1AA]">Record retail &amp; bulk shop sales with automatic stock deduction</p>
        </div>
        <button
          onClick={() => {
            setSelectedInvId(inventory[0]?.id || '');
            setIsModalOpen(true);
          }}
          className="px-4 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Record New Sale
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                <th className="py-3 px-4">Sale #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Items Sold</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Revenue (LKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#34353B]">
              {sales.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 text-white font-semibold">{s.sale_number}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(s.sale_date)}</td>
                  <td className="py-3 px-4 text-[#A1A1AA]">
                    {(s.sale_items || []).map((si) => `${si.products?.product_name || 'Item'} (${si.quantity})`).join(', ')}
                  </td>
                  <td className="py-3 px-4"><Badge variant="neutral">{s.payment_method}</Badge></td>
                  <td className="py-3 px-4 text-white font-semibold">{formatLKR(s.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Vegetable Shop Sale">
        <form onSubmit={handleRecordSale} className="space-y-4 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Select Product from Inventory *</label>
            <select
              value={selectedInvId}
              onChange={(e) => setSelectedInvId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            >
              {inventory.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.products?.product_name} ({inv.quantity} {inv.unit} avail • {formatLKR(inv.selling_price)}/{inv.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Quantity Sold *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional customer or receipt note"
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
              {saving ? 'Saving...' : 'Confirm Sale'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const ExpensesView = ({ supabase, profile, expenses, setExpenses, sales, onRefresh }) => {
  const { addToast } = useToast();
  const [category, setCategory] = useState('Transportation');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayISO());
  const [description, setDescription] = useState('');

  const totalRevenue = useMemo(() => sales.reduce((s, x) => s + Number(x.total_amount || 0), 0), [sales]);
  const totalCogs = useMemo(() => sales.reduce((s, x) => s + Number(x.cogs_amount || 0), 0), [sales]);
  const grossProfit = totalRevenue - totalCogs;
  const operatingExpenses = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount || 0), 0), [expenses]);
  const operatingProfit = grossProfit - operatingExpenses;

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (numAmt <= 0) return;
    if (!supabase) {
      setExpenses((prev) => [
        {
          id: `local-exp-${Date.now()}`,
          shop_id: profile.id,
          expense_category: category,
          amount: numAmt,
          expense_date: expenseDate,
          description
        },
        ...prev
      ]);
      setAmount('');
      setDescription('');
      addToast('success', 'Expense Logged', `${category}: ${formatLKR(numAmt)}`);
      return;
    }
    await supabase.from('expenses').insert({
      shop_id: profile.id,
      expense_category: category,
      amount: numAmt,
      expense_date: expenseDate,
      description: description.trim()
    });
    setAmount('');
    setDescription('');
    addToast('success', 'Expense Saved', 'Operating expense recorded in PostgreSQL.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Operating Expenses &amp; Net Profitability</h2>
        <p className="text-xs text-[#A1A1AA]">Distinguishes Gross Profit (Sales - COGS) from Operating Profit (Gross Profit - Operating Expenses)</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Gross Profit (Sales - COGS)</span>
          <p className="text-xl font-semibold text-white mt-1">{formatLKR(grossProfit)}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Total Operating Expenses</span>
          <p className="text-xl font-semibold text-[#F59E0B] mt-1">{formatLKR(operatingExpenses)}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Net Operating Profit</span>
          <p className={`text-xl font-semibold mt-1 ${operatingProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
            {formatLKR(operatingProfit)}
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="Amount (Rs.)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <input
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <input
            type="text"
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <button type="submit" className="py-2 rounded-lg bg-white text-[#101113] font-semibold">
            + Log Expense
          </button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4 text-right">Amount (LKR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#34353B]">
            {expenses.map((exp) => (
              <tr key={exp.id}>
                <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(exp.expense_date)}</td>
                <td className="py-3 px-4 text-white font-medium">{exp.expense_category}</td>
                <td className="py-3 px-4 text-[#A1A1AA]">{exp.description || '—'}</td>
                <td className="py-3 px-4 text-right font-semibold text-white">{formatLKR(exp.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

const AIInsightsView = ({ inventory, supplierProducts, onNavigate }) => {
  const recommendations = useMemo(() => {
    return inventory.map((item) => {
      const bestOffer = supplierProducts
        .filter((sp) =>
          (sp.products?.product_name || '').toLowerCase().includes((item.products?.product_name || '').split(' (')[0].toLowerCase())
        )
        .sort((a, b) => Number(a.wholesale_price) - Number(b.wholesale_price))[0];
      const needsRestock = Number(item.quantity) <= Number(item.reorder_level);
      const expiringSoon = item.expiry_date && item.expiry_date <= daysFromNowISO(3);
      return { item, bestOffer, needsRestock, expiringSoon };
    });
  }, [inventory, supplierProducts]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Shop Owner AI Purchasing &amp; Spoilage Intelligence</h2>
          <p className="text-xs text-[#A1A1AA]">Automated replenishment triggers, supplier arbitrage &amp; shelf-life risk monitoring</p>
        </div>
        <button
          onClick={() => onNavigate('marketplace')}
          className="px-4 py-2 rounded-lg bg-white text-[#101113] text-xs font-semibold"
        >
          Open B2B Marketplace &rarr;
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map(({ item, bestOffer, needsRestock, expiringSoon }) => (
          <Card key={item.id} className="p-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">{item.products?.product_name}</span>
              <Badge variant={expiringSoon ? 'danger' : needsRestock ? 'warning' : 'success'}>
                {expiringSoon ? 'Spoilage Risk' : needsRestock ? 'Restock Recommended' : 'Optimal Stock'}
              </Badge>
            </div>
            <p className="text-[#A1A1AA]">
              Current Stock: <strong className="text-white">{item.quantity} {item.unit}</strong> (Reorder threshold: {item.reorder_level} {item.unit})
            </p>
            {bestOffer && (
              <p className="text-[#10B981]">
                Best Marketplace Rate: {formatLKR(bestOffer.wholesale_price)}/kg from {bestOffer.suppliers?.supplier_name} ({bestOffer.suppliers?.district})
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

const ReportsView = ({ sales, purchases, inventory, expenses }) => {
  const exportCsv = (filename, rows) => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Business Intelligence Reports &amp; CSV Exports</h2>
          <p className="text-xs text-[#A1A1AA]">Download audit-ready LKR ledgers for sales, wholesale purchases, inventory &amp; expenses</p>
        </div>
        <button
          onClick={() => window.print()}
          className="px-3.5 py-2 rounded-lg bg-[#27282D] border border-[#34353B] text-xs text-white flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" /> Print Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {[
          {
            title: 'Sales Revenue Report',
            count: `${sales.length} transactions`,
            onExport: () =>
              exportCsv(
                'freshmate-sales-report.csv',
                sales.map((s) => ({
                  sale_number: s.sale_number,
                  sale_date: s.sale_date,
                  total_amount_lkr: s.total_amount,
                  payment_method: s.payment_method
                }))
              )
          },
          {
            title: 'Purchase Order Report',
            count: `${purchases.length} orders`,
            onExport: () =>
              exportCsv(
                'freshmate-purchase-report.csv',
                purchases.map((p) => ({
                  order_number: p.order_number,
                  order_date: p.order_date,
                  total_amount_lkr: p.total_amount,
                  status: p.status
                }))
              )
          },
          {
            title: 'Inventory Valuation Report',
            count: `${inventory.length} SKUs`,
            onExport: () =>
              exportCsv(
                'freshmate-inventory-report.csv',
                inventory.map((i) => ({
                  product: i.products?.product_name,
                  quantity: i.quantity,
                  unit: i.unit,
                  purchase_price_lkr: i.purchase_price,
                  selling_price_lkr: i.selling_price
                }))
              )
          },
          {
            title: 'Operating Expense Report',
            count: `${expenses.length} entries`,
            onExport: () =>
              exportCsv(
                'freshmate-expense-report.csv',
                expenses.map((e) => ({
                  date: e.expense_date,
                  category: e.expense_category,
                  amount_lkr: e.amount,
                  description: e.description
                }))
              )
          }
        ].map((rep) => (
          <Card key={rep.title} className="p-5 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">{rep.title}</h3>
              <p className="text-[#71717A] mt-1">{rep.count}</p>
            </div>
            <button
              onClick={rep.onExport}
              className="w-full py-2 rounded-lg bg-white text-[#101113] font-semibold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// SECTION 19A: SUPPLIER PORTAL (CATALOGUE & INCOMING ORDER FULFILLMENT)
// ============================================================================
const SupplierPortalView = ({
  supabase,
  profile,
  suppliers,
  products,
  setProducts,
  supplierProducts,
  setSupplierProducts,
  purchases,
  setPurchases,
  deliveryJobs,
  setDeliveryJobs,
  feeRules,
  onRefresh
}) => {
  const { addToast } = useToast();
  const mySupplierRecord = useMemo(
    () => suppliers.find((s) => s.owner_user_id === profile?.id) || suppliers[0],
    [suppliers, profile]
  );

  const [prodName, setProdName] = useState('');
  const [category, setCategory] = useState('Vegetables');
  const [availQty, setAvailQty] = useState('250');
  const [wholesalePrice, setWholesalePrice] = useState('210');
  const [qualityGrade, setQualityGrade] = useState('Grade A');
  const [saving, setSaving] = useState(false);

  const handleAddListing = async (e) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    setSaving(true);
    try {
      if (!supabase) {
        const newProd = { id: `local-sp-prod-${Date.now()}`, product_name: prodName.trim(), category, unit: 'Kilograms' };
        setProducts((prev) => [newProd, ...prev]);
        setSupplierProducts((prev) => [
          {
            id: `local-sp-${Date.now()}`,
            supplier_id: mySupplierRecord?.id || 'demo-s-1',
            suppliers: mySupplierRecord,
            product_id: newProd.id,
            products: newProd,
            available_quantity: Number(availQty),
            min_order_quantity: 10,
            wholesale_price: Number(wholesalePrice),
            quality_grade: qualityGrade,
            availability_status: 'Available'
          },
          ...prev
        ]);
        setProdName('');
        addToast('success', 'Marketplace Listing Published', `${prodName} is now live for vegetable shops.`);
        return;
      }

      const { data: createdProd, error: pErr } = await supabase
        .from('products')
        .insert({ product_name: prodName.trim(), category, unit: 'Kilograms' })
        .select()
        .single();
      if (pErr) throw pErr;

      await supabase.from('supplier_products').insert({
        supplier_id: mySupplierRecord.id,
        product_id: createdProd.id,
        available_quantity: Number(availQty),
        min_order_quantity: 10,
        wholesale_price: Number(wholesalePrice),
        quality_grade: qualityGrade
      });

      setProdName('');
      addToast('success', 'Listing Saved', 'Wholesale listing published in PostgreSQL.');
      await onRefresh();
    } catch (err) {
      addToast('error', 'Failed to Publish Listing', err.message);
    } finally {
      setSaving(false);
    }
  };

  const myListings = useMemo(
    () => supplierProducts.filter((sp) => !mySupplierRecord || sp.supplier_id === mySupplierRecord.id),
    [supplierProducts, mySupplierRecord]
  );

  const incomingOrders = useMemo(
    () => purchases.filter((po) => !mySupplierRecord || po.supplier_id === mySupplierRecord.id),
    [purchases, mySupplierRecord]
  );

  const handleOrderStatusChange = async (order, nextStatus) => {
    const pickupCoords = SRI_LANKA_DISTRICT_COORDS[mySupplierRecord?.district] || { lat: 6.9497, lng: 80.7891 };
    const shopDistrict = order.shop_profile?.district || 'Colombo';
    const destCoords = SRI_LANKA_DISTRICT_COORDS[shopDistrict] || { lat: 6.9547, lng: 79.8825 };
    const distKm = haversineKm(pickupCoords.lat, pickupCoords.lng, destCoords.lat, destCoords.lng);
    const totalWeight = (order.purchase_order_items || []).reduce((s, it) => s + Number(it.quantity || 0), 0) || 50;
    const estFee = calculateDeliveryFeeLKR(distKm, totalWeight, 'Small delivery van', feeRules);
    const estMins = Math.max(20, Math.round((distKm / 38) * 60));

    if (!supabase) {
      setPurchases((prev) => prev.map((p) => (p.id === order.id ? { ...p, status: nextStatus } : p)));
      if (nextStatus === 'Accepted' && !order.delivery_job) {
        const newJob = {
          id: `local-dj-${Date.now()}`,
          purchase_order_id: order.id,
          purchase_orders: order,
          supplier_id: mySupplierRecord?.id || order.supplier_id,
          suppliers: mySupplierRecord || order.suppliers,
          shop_id: order.shop_id,
          shop_profile: order.shop_profile || { business_name: 'Partner Vegetable Shop', district: shopDistrict, phone: '+94 77 000 0000' },
          delivery_partner_id: null,
          pickup_address: mySupplierRecord?.address || `${mySupplierRecord?.district || 'Nuwara Eliya'} Agri Hub`,
          pickup_latitude: pickupCoords.lat,
          pickup_longitude: pickupCoords.lng,
          destination_address: order.shop_profile?.business_address || `${shopDistrict} Vegetable Market`,
          destination_latitude: destCoords.lat,
          destination_longitude: destCoords.lng,
          total_weight: totalWeight,
          delivery_fee: estFee,
          distance_km: distKm,
          estimated_duration_minutes: estMins,
          supplier_ready: true,
          delivery_status: 'Available',
          payment_status: 'Pending',
          created_at: new Date().toISOString()
        };
        setDeliveryJobs((prev) => [newJob, ...prev]);
        setPurchases((prev) => prev.map((p) => (p.id === order.id ? { ...p, delivery_job: newJob } : p)));
      }
      addToast('success', 'Order Status Updated', `Order ${order.order_number} marked as ${nextStatus} & broadcast to delivery fleet.`);
      return;
    }

    await supabase.from('purchase_orders').update({ status: nextStatus }).eq('id', order.id);

    if (nextStatus === 'Accepted') {
      const { data: existingJob } = await supabase
        .from('delivery_jobs')
        .select('id')
        .eq('purchase_order_id', order.id)
        .maybeSingle();

      if (!existingJob) {
        await supabase.from('delivery_jobs').insert({
          purchase_order_id: order.id,
          supplier_id: mySupplierRecord?.id || order.supplier_id,
          shop_id: order.shop_id,
          pickup_address: mySupplierRecord?.address || `${mySupplierRecord?.district || 'Nuwara Eliya'} Collection Point`,
          pickup_latitude: pickupCoords.lat,
          pickup_longitude: pickupCoords.lng,
          destination_address: order.shop_profile?.business_address || `${shopDistrict} Vegetable Shop`,
          destination_latitude: destCoords.lat,
          destination_longitude: destCoords.lng,
          total_weight: totalWeight,
          delivery_fee: estFee,
          distance_km: distKm,
          estimated_duration_minutes: estMins,
          supplier_ready: true,
          delivery_status: 'Available'
        });
      }
    }

    await supabase.from('notifications').insert({
      user_id: order.shop_id,
      title: `Purchase Order ${order.order_number} ${nextStatus}`,
      message: `${mySupplierRecord?.supplier_name || 'Your supplier'} updated order status to ${nextStatus}.`,
      notification_type: 'order'
    });
    addToast('success', 'Order Status Updated', `Order ${order.order_number} marked as ${nextStatus}.`);
    await onRefresh();
  };

  const handleConfirmDriverPickup = async (job) => {
    if (!supabase) {
      setDeliveryJobs((prev) =>
        prev.map((j) =>
          j.id === job.id ? { ...j, delivery_status: 'Pickup Confirmed', pickup_at: new Date().toISOString() } : j
        )
      );
      addToast('success', 'Pickup Verified by Supplier', 'Produce handover confirmed.');
      return;
    }
    await supabase
      .from('delivery_jobs')
      .update({ delivery_status: 'Pickup Confirmed', pickup_at: new Date().toISOString() })
      .eq('id', job.id);
    addToast('success', 'Pickup Verified by Supplier', 'Produce handover confirmed.');
    await onRefresh();
  };

  const handleMarkHarvestReady = async (job) => {
    if (!supabase) {
      setDeliveryJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, supplier_ready: true } : j)));
      addToast('success', 'Harvest Marked Ready', 'Delivery partner notified for pickup.');
      return;
    }
    await supabase.from('delivery_jobs').update({ supplier_ready: true }).eq('id', job.id);
    if (job.delivery_partners?.user_id) {
      await supabase.from('notifications').insert({
        user_id: job.delivery_partners.user_id,
        title: 'Vegetables Packed & Ready for Pickup',
        message: `${mySupplierRecord?.supplier_name} has packed the produce for collection.`,
        notification_type: 'order'
      });
    }
    addToast('success', 'Harvest Marked Ready', 'Delivery partner notified for pickup.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Supplier &amp; Grower Wholesale Portal</h2>
        <p className="text-xs text-[#A1A1AA]">
          {mySupplierRecord?.supplier_name || profile?.business_name} • Publish wholesale produce &amp; manage shop orders
        </p>
      </div>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-white mb-3">Publish New Wholesale Produce Listing</h3>
        <form onSubmit={handleAddListing} className="grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
          <input
            type="text"
            required
            value={prodName}
            onChange={(e) => setProdName(e.target.value)}
            placeholder="Produce name (e.g. Carrot)"
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={availQty}
            onChange={(e) => setAvailQty(e.target.value)}
            placeholder="Qty (kg)"
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <input
            type="number"
            min="1"
            required
            value={wholesalePrice}
            onChange={(e) => setWholesalePrice(e.target.value)}
            placeholder="Price/kg (Rs.)"
            className="px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="py-2 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7]"
          >
            {saving ? 'Publishing...' : '+ Publish Listing'}
          </button>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Active Wholesale Catalogue ({myListings.length})</h3>
          {myListings.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4">No active wholesale produce listings published yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {myListings.map((sp) => (
                <div key={sp.id} className="p-3 rounded-lg bg-[#18191C] border border-[#34353B] flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{sp.products?.product_name}</p>
                    <p className="text-[#71717A]">{sp.available_quantity} kg available • {sp.quality_grade}</p>
                  </div>
                  <span className="text-white font-semibold">{formatLKR(sp.wholesale_price)} / kg</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Incoming Shop Purchase Orders ({incomingOrders.length})</h3>
          {incomingOrders.length === 0 ? (
            <p className="text-xs text-[#71717A] py-4">No incoming purchase orders from vegetable shops yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {incomingOrders.map((po) => (
                <div key={po.id} className="p-3.5 rounded-lg bg-[#18191C] border border-[#34353B] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold">{po.order_number}</span>
                    <Badge variant={po.status === 'Delivered' ? 'success' : 'white'}>{po.status}</Badge>
                  </div>
                  <p className="text-[#A1A1AA]">
                    Order Date: {formatDateLK(po.order_date)} • Total: <strong className="text-white">{formatLKR(po.total_amount)}</strong>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {po.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => handleOrderStatusChange(po, 'Accepted')}
                          className="px-3 py-1.5 rounded bg-white text-[#101113] text-xs font-semibold"
                        >
                          Accept &amp; Request Delivery
                        </button>
                        <button
                          onClick={() => handleOrderStatusChange(po, 'Rejected')}
                          className="px-3 py-1.5 rounded bg-[#EF4444]/20 text-[#EF4444] text-xs font-medium"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {['Accepted', 'Processing'].includes(po.status) && (
                      <button
                        onClick={() => handleOrderStatusChange(po, 'Dispatched')}
                        className="px-3 py-1.5 rounded bg-white text-[#101113] text-xs font-semibold"
                      >
                        Mark Dispatched
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Supplier Delivery Dispatch & Driver Handover Section */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Assigned Delivery Fleet &amp; Pickup Handover</h3>
            <p className="text-xs text-[#A1A1AA]">Verify assigned delivery partners, signal harvest readiness, and confirm produce handover</p>
          </div>
          <Badge variant="neutral">{deliveryJobs.length} Shipments</Badge>
        </div>
        {deliveryJobs.length === 0 ? (
          <p className="text-xs text-[#71717A] py-4">Accept a purchase order above to automatically dispatch a delivery request to nearby drivers.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deliveryJobs.map((job) => (
              <div key={job.id} className="p-4 rounded-xl bg-[#18191C] border border-[#34353B] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    {job.purchase_orders?.order_number || `Shipment #${String(job.id).slice(-5)}`} • {job.total_weight} kg
                  </span>
                  <Badge variant={job.delivery_status === 'Delivered' ? 'success' : 'white'}>{job.delivery_status}</Badge>
                </div>
                <p className="text-[#A1A1AA]">
                  Destination: <strong className="text-white">{job.destination_address}</strong> ({job.distance_km} km)
                </p>
                <p className="text-[#A1A1AA]">
                  Assigned Driver:{' '}
                  <strong className="text-white">
                    {job.delivery_partners
                      ? `${job.delivery_partners.profiles?.full_name || 'Partner'} (${job.delivery_partners.vehicle_type} • ${job.delivery_partners.vehicle_number})`
                      : 'Awaiting Driver Acceptance'}
                  </strong>
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {!job.supplier_ready && (
                    <button
                      onClick={() => handleMarkHarvestReady(job)}
                      className="px-3 py-1.5 rounded bg-[#27282D] border border-[#34353B] text-white hover:bg-[#303136]"
                    >
                      Notify Vegetables Ready
                    </button>
                  )}
                  {['Accepted', 'Going to Pickup', 'Arrived at Pickup'].includes(job.delivery_status) && (
                    <button
                      onClick={() => handleConfirmDriverPickup(job)}
                      className="px-3 py-1.5 rounded bg-white text-[#101113] font-semibold"
                    >
                      Confirm Driver Pickup
                    </button>
                  )}
                  {job.pickup_at && (
                    <span className="text-[11px] text-[#10B981] self-center">
                      Picked up at {new Date(job.pickup_at).toLocaleTimeString('en-LK')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

// ============================================================================
// SECTION 19B: DELIVERY PARTNER PORTAL, LIVE GPS TRACKING & EARNINGS
// ============================================================================
const DeliveryPartnerPortalView = ({
  supabase,
  profile,
  partnerRecord,
  deliveryJobs,
  setDeliveryJobs,
  earnings,
  setEarnings,
  onRefresh,
  defaultSubTab = 'jobs'
}) => {
  const { addToast } = useToast();
  const [subTab, setSubTab] = useState(defaultSubTab);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const [gpsLastUpdated, setGpsLastUpdated] = useState(null);
  const [isTrackingGps, setIsTrackingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [pickupModalJob, setPickupModalJob] = useState(null);
  const [pickupNotes, setPickupNotes] = useState('');
  const [pickupPhotoFile, setPickupPhotoFile] = useState(null);

  const [deliveryModalJob, setDeliveryModalJob] = useState(null);
  const [receiverName, setReceiverName] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryPhotoFile, setDeliveryPhotoFile] = useState(null);

  useEffect(() => {
    setSubTab(defaultSubTab);
  }, [defaultSubTab]);

  const myPartnerId = partnerRecord?.id || 'demo-dp-1';

  const availableJobs = useMemo(
    () => deliveryJobs.filter((j) => ['Available', 'Awaiting Assignment'].includes(j.delivery_status) && !j.delivery_partner_id),
    [deliveryJobs]
  );

  const myActiveJob = useMemo(
    () =>
      deliveryJobs.find(
        (j) =>
          j.delivery_partner_id === myPartnerId &&
          ['Accepted', 'Going to Pickup', 'Arrived at Pickup', 'Pickup Confirmed', 'In Transit', 'Arrived at Destination'].includes(j.delivery_status)
      ),
    [deliveryJobs, myPartnerId]
  );

  const myHistoryJobs = useMemo(
    () =>
      deliveryJobs.filter(
        (j) => j.delivery_partner_id === myPartnerId && ['Delivered', 'Cancelled'].includes(j.delivery_status)
      ),
    [deliveryJobs, myPartnerId]
  );

  const todaysEarnings = useMemo(
    () =>
      earnings
        .filter((e) => e.delivery_partner_id === myPartnerId && String(e.created_at || '').slice(0, 10) === todayISO())
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [earnings, myPartnerId]
  );

  const totalDistanceTravelled = useMemo(
    () => myHistoryJobs.filter((j) => j.delivery_status === 'Delivered').reduce((s, j) => s + Number(j.distance_km || 0), 0),
    [myHistoryJobs]
  );

  const requestBrowserLocation = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Browser Geolocation API is unavailable on this device. Use external navigation below.');
      return;
    }
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6))
        };
        setGpsCoords(coords);
        setGpsLastUpdated(new Date().toISOString());

        if (myActiveJob && supabase) {
          await supabase.from('delivery_locations').upsert({
            delivery_id: myActiveJob.id,
            delivery_partner_id: myPartnerId,
            latitude: coords.latitude,
            longitude: coords.longitude,
            recorded_at: new Date().toISOString()
          });
        }
      },
      (err) => {
        setGpsError(
          err.code === 1
            ? 'GPS location permission was denied. Enable browser location access or launch external navigation.'
            : 'Unable to acquire GPS fix. Check device location services or open external navigation.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  }, [myActiveJob, myPartnerId, supabase]);

  useEffect(() => {
    if (!myActiveJob || typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsTrackingGps(false);
      return;
    }
    setIsTrackingGps(true);
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const coords = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6))
        };
        setGpsCoords(coords);
        setGpsError('');
        setGpsLastUpdated(new Date().toISOString());

        if (supabase) {
          await supabase.from('delivery_locations').upsert({
            delivery_id: myActiveJob.id,
            delivery_partner_id: myPartnerId,
            latitude: coords.latitude,
            longitude: coords.longitude,
            recorded_at: new Date().toISOString()
          });
        }
      },
      (err) => {
        setGpsError(
          err.code === 1
            ? 'GPS permission denied. Live coordinates are paused; use external navigation.'
            : 'GPS signal interrupted.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
      setIsTrackingGps(false);
    };
  }, [myActiveJob, myPartnerId, supabase]);

  const handleAcceptJob = async (job) => {
    if (myActiveJob) {
      addToast('error', 'Active Delivery in Progress', 'Complete your current delivery before accepting a new assignment.');
      return;
    }
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      if (!supabase) {
        if (job.delivery_partner_id) {
          addToast('error', 'Job Unavailable', 'Another delivery partner already accepted this job.');
          return;
        }
        setDeliveryJobs((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  delivery_partner_id: myPartnerId,
                  delivery_partners: {
                    ...(partnerRecord || { vehicle_type: 'Small delivery van', vehicle_number: 'WP-LB-4821' }),
                    profiles: profile
                  },
                  delivery_status: 'Accepted',
                  accepted_at: nowIso
                }
              : j
          )
        );
        addToast('success', 'Delivery Job Accepted', 'Proceed to supplier pickup location.');
        setSubTab('active');
        return;
      }

      const { data: claimed, error } = await supabase
        .from('delivery_jobs')
        .update({
          delivery_partner_id: myPartnerId,
          delivery_status: 'Accepted',
          accepted_at: nowIso
        })
        .eq('id', job.id)
        .is('delivery_partner_id', null)
        .select()
        .maybeSingle();

      if (error) throw error;
      if (!claimed) {
        addToast('error', 'Job Already Assigned', 'Another delivery partner accepted this job first.');
        await onRefresh();
        return;
      }

      await supabase.from('notifications').insert({
        user_id: job.shop_id,
        title: 'Delivery Partner Assigned',
        message: `${profile.full_name} (${partnerRecord?.vehicle_type || 'Vehicle'}) accepted your delivery.`,
        notification_type: 'order'
      });

      addToast('success', 'Delivery Job Accepted', 'Navigate to supplier pickup location.');
      setSubTab('active');
      await onRefresh();
    } catch (err) {
      addToast('error', 'Assignment Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceStatus = async (job, nextStatus) => {
    setSubmitting(true);
    try {
      if (!supabase) {
        setDeliveryJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, delivery_status: nextStatus } : j)));
        addToast('success', 'Delivery Status Updated', `Marked as ${nextStatus}`);
        return;
      }
      const { error } = await supabase
        .from('delivery_jobs')
        .update({ delivery_status: nextStatus })
        .eq('id', job.id)
        .eq('delivery_partner_id', myPartnerId);
      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: job.shop_id,
        title: `Delivery Update: ${nextStatus}`,
        message: `Your produce shipment is now: ${nextStatus}.`,
        notification_type: 'order'
      });

      addToast('success', 'Status Updated', `Marked as ${nextStatus}`);
      await onRefresh();
    } catch (err) {
      addToast('error', 'Update Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPickupSubmit = async (e) => {
    e.preventDefault();
    if (!pickupModalJob) return;
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      if (!supabase) {
        setDeliveryJobs((prev) =>
          prev.map((j) =>
            j.id === pickupModalJob.id
              ? { ...j, delivery_status: 'Pickup Confirmed', pickup_at: nowIso }
              : j
          )
        );
        addToast('success', 'Pickup Confirmed', 'Vegetables collected. Route updated to vegetable shop destination.');
        setPickupModalJob(null);
        setPickupNotes('');
        setPickupPhotoFile(null);
        return;
      }

      const { error } = await supabase
        .from('delivery_jobs')
        .update({ delivery_status: 'Pickup Confirmed', pickup_at: nowIso })
        .eq('id', pickupModalJob.id)
        .eq('delivery_partner_id', myPartnerId);
      if (error) throw error;

      addToast('success', 'Pickup Confirmed', 'Route switched to vegetable shop destination.');
      setPickupModalJob(null);
      setPickupNotes('');
      setPickupPhotoFile(null);
      await onRefresh();
    } catch (err) {
      addToast('error', 'Pickup Confirmation Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeliverySubmit = async (e) => {
    e.preventDefault();
    if (!deliveryModalJob || !receiverName.trim()) return;
    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      if (!supabase) {
        if (deliveryModalJob.delivery_status === 'Delivered') {
          addToast('error', 'Duplicate Confirmation Blocked', 'This delivery is already marked Delivered.');
          setDeliveryModalJob(null);
          return;
        }
        setDeliveryJobs((prev) =>
          prev.map((j) =>
            j.id === deliveryModalJob.id
              ? { ...j, delivery_status: 'Delivered', delivered_at: nowIso }
              : j
          )
        );
        setEarnings((prev) => [
          {
            id: `local-earn-${Date.now()}`,
            delivery_partner_id: myPartnerId,
            delivery_id: deliveryModalJob.id,
            delivery_jobs: deliveryModalJob,
            amount: Number(deliveryModalJob.delivery_fee || 0),
            payment_status: 'Pending',
            created_at: nowIso
          },
          ...prev
        ]);
        addToast('success', 'Delivery Completed', `${formatLKR(deliveryModalJob.delivery_fee)} added to Pending Earnings.`);
        setDeliveryModalJob(null);
        setReceiverName('');
        setDeliveryNotes('');
        setDeliveryPhotoFile(null);
        setSubTab('earnings');
        return;
      }

      const { data: updatedJob, error } = await supabase
        .from('delivery_jobs')
        .update({ delivery_status: 'Delivered', delivered_at: nowIso })
        .eq('id', deliveryModalJob.id)
        .eq('delivery_partner_id', myPartnerId)
        .select()
        .maybeSingle();
      if (error) throw error;

      await supabase.from('delivery_earnings').upsert({
        delivery_partner_id: myPartnerId,
        delivery_id: deliveryModalJob.id,
        amount: Number(deliveryModalJob.delivery_fee || 0),
        payment_status: 'Pending'
      });

      addToast('success', 'Delivery Completed', `${formatLKR(updatedJob?.delivery_fee || deliveryModalJob.delivery_fee)} logged as Pending Earnings.`);
      setDeliveryModalJob(null);
      setReceiverName('');
      setDeliveryNotes('');
      setDeliveryPhotoFile(null);
      setSubTab('earnings');
      await onRefresh();
    } catch (err) {
      addToast('error', 'Delivery Confirmation Failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#18191C] border border-[#34353B] p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-white">Delivery Partner GPS Logistics Portal</h2>
            <Badge variant={partnerRecord?.verification_status === 'Verified' ? 'success' : 'neutral'}>
              {partnerRecord?.verification_status || 'Verified'} Fleet
            </Badge>
          </div>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            {partnerRecord?.vehicle_type || 'Small delivery van'} ({partnerRecord?.vehicle_number || 'WP-LB-4821'}) • Capacity:{' '}
            {partnerRecord?.vehicle_capacity_kg || 500} kg • {partnerRecord?.operating_district || profile?.district}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={requestBrowserLocation}
            className="px-3.5 py-2 rounded-lg bg-[#27282D] border border-[#34353B] text-xs text-white hover:bg-[#303136] flex items-center gap-1.5"
          >
            <Crosshair className="w-3.5 h-3.5" />
            {gpsCoords ? 'Refresh Live GPS' : 'Enable Live GPS'}
          </button>
          <div className="inline-flex rounded-lg bg-[#101113] p-1 border border-[#34353B]">
            {[
              { id: 'jobs', label: `Available (${availableJobs.length})` },
              { id: 'active', label: myActiveJob ? 'Active Route (1)' : 'Active Route' },
              { id: 'earnings', label: 'Earnings' },
              { id: 'history', label: 'History' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  subTab === t.id ? 'bg-[#303136] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Available Deliveries</span>
          <p className="text-xl font-semibold text-white mt-1.5">{availableJobs.length}</p>
          <p className="text-[11px] text-[#71717A] mt-1">Open wholesale dispatches</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">My Active Deliveries</span>
          <p className="text-xl font-semibold text-white mt-1.5">{myActiveJob ? 1 : 0}</p>
          <p className="text-[11px] text-[#71717A] mt-1">{myActiveJob ? myActiveJob.delivery_status : 'Ready for assignment'}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Completed Deliveries</span>
          <p className="text-xl font-semibold text-white mt-1.5">
            {myHistoryJobs.filter((j) => j.delivery_status === 'Delivered').length}
          </p>
          <p className="text-[11px] text-[#71717A] mt-1">Verified shop handovers</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Today&apos;s Earnings</span>
          <p className="text-xl font-semibold text-[#10B981] mt-1.5">{formatLKR(todaysEarnings)}</p>
          <p className="text-[11px] text-[#71717A] mt-1">LKR logistics payouts</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Total Distance Travelled</span>
          <p className="text-xl font-semibold text-white mt-1.5">{totalDistanceTravelled.toFixed(1)} km</p>
          <p className="text-[11px] text-[#71717A] mt-1">Completed route mileage</p>
        </Card>
      </div>

      {subTab === 'jobs' && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-white">Available Wholesale Delivery Jobs</h3>
          {availableJobs.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No Open Delivery Jobs Right Now"
              description="When farmers or wholesalers confirm retail shop purchase orders, transport jobs appear here automatically."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {availableJobs.map((job) => (
                <Card key={job.id} className="p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-white">
                          {job.purchase_orders?.order_number || `Job #${String(job.id).slice(-5)}`}
                        </span>
                        <p className="text-[11px] text-[#71717A] mt-0.5">
                          {job.distance_km} km • Est. {job.estimated_duration_minutes} mins • {job.total_weight} kg load
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-[#10B981]">{formatLKR(job.delivery_fee)}</p>
                        <span className="text-[10px] text-[#71717A]">Estimated Fee</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-[#18191C] border border-[#34353B] space-y-2 text-xs">
                      <div>
                        <span className="text-[10px] uppercase text-[#71717A] block">Pickup Location (Supplier)</span>
                        <p className="text-white font-medium">{job.suppliers?.supplier_name || 'Registered Supplier'}</p>
                        <p className="text-[#A1A1AA]">{job.pickup_address}</p>
                      </div>
                      <div className="pt-2 border-t border-[#34353B]">
                        <span className="text-[10px] uppercase text-[#71717A] block">Delivery Destination (Vegetable Shop)</span>
                        <p className="text-white font-medium">{job.shop_profile?.business_name || 'Retail Vegetable Shop'}</p>
                        <p className="text-[#A1A1AA]">{job.destination_address}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleAcceptJob(job)}
                    disabled={submitting || Boolean(myActiveJob)}
                    className="w-full py-2.5 rounded-lg bg-white text-[#101113] text-xs font-semibold hover:bg-[#E4E4E7] disabled:opacity-50"
                  >
                    {myActiveJob ? 'Finish Current Delivery First' : 'Accept Delivery Job'}
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'active' && (
        <div className="space-y-5">
          {!myActiveJob ? (
            <EmptyState
              icon={Navigation}
              title="No Active Delivery Assigned"
              description="Accept an available delivery assignment from the Available Jobs tab to launch turn-by-turn routing and live GPS tracking."
              actionLabel="View Available Jobs"
              onAction={() => setSubTab('jobs')}
            />
          ) : (
            <>
              <DeliveryLogisticsMap
                pickupLat={myActiveJob.pickup_latitude}
                pickupLng={myActiveJob.pickup_longitude}
                pickupLabel={myActiveJob.suppliers?.supplier_name}
                pickupAddress={myActiveJob.pickup_address}
                destLat={myActiveJob.destination_latitude}
                destLng={myActiveJob.destination_longitude}
                destLabel={myActiveJob.shop_profile?.business_name}
                destAddress={myActiveJob.destination_address}
                driverLat={gpsCoords?.latitude}
                driverLng={gpsCoords?.longitude}
                routePhase={['Pickup Confirmed', 'In Transit', 'Arrived at Destination'].includes(myActiveJob.delivery_status) ? 'to_destination' : 'to_pickup'}
                onRequestMyLocation={requestBrowserLocation}
                gpsError={gpsError}
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <Card className="p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">1. Supplier Pickup Details</span>
                    <Badge variant={['Pickup Confirmed', 'In Transit', 'Arrived at Destination'].includes(myActiveJob.delivery_status) ? 'success' : 'white'}>
                      {['Pickup Confirmed', 'In Transit', 'Arrived at Destination'].includes(myActiveJob.delivery_status) ? 'Collected' : 'Pending Pickup'}
                    </Badge>
                  </div>
                  <p className="text-white font-medium">{myActiveJob.suppliers?.supplier_name}</p>
                  <p className="text-[#A1A1AA]">{myActiveJob.pickup_address}</p>
                  {myActiveJob.suppliers?.phone && (
                    <a
                      href={`tel:${myActiveJob.suppliers.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#27282D] text-white hover:bg-[#303136]"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Supplier ({myActiveJob.suppliers.phone})
                    </a>
                  )}
                </Card>

                <Card className="p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">2. Vegetable Shop Destination</span>
                    <Badge variant="neutral">{myActiveJob.total_weight} kg</Badge>
                  </div>
                  <p className="text-white font-medium">{myActiveJob.shop_profile?.business_name || 'Retail Vegetable Shop'}</p>
                  <p className="text-[#A1A1AA]">{myActiveJob.destination_address}</p>
                  {myActiveJob.shop_profile?.phone && (
                    <a
                      href={`tel:${myActiveJob.shop_profile.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#27282D] text-white hover:bg-[#303136]"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Shop ({myActiveJob.shop_profile.phone})
                    </a>
                  )}
                </Card>

                <Card className="p-5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">3. Workflow Step Actions</span>
                    <Badge variant="white">{myActiveJob.delivery_status}</Badge>
                  </div>
                  <p className="text-[11px] text-[#71717A]">
                    {isTrackingGps && gpsLastUpdated
                      ? `Live GPS Active • Last Ping: ${new Date(gpsLastUpdated).toLocaleTimeString('en-LK')}`
                      : 'Click "Enable Live GPS" above to broadcast real coordinates.'}
                  </p>

                  <div className="flex flex-col gap-2 pt-1">
                    {myActiveJob.delivery_status === 'Accepted' && (
                      <button
                        onClick={() => handleAdvanceStatus(myActiveJob, 'Going to Pickup')}
                        className="w-full py-2 rounded-lg bg-white text-[#101113] font-semibold"
                      >
                        Start Trip to Pickup
                      </button>
                    )}
                    {myActiveJob.delivery_status === 'Going to Pickup' && (
                      <button
                        onClick={() => handleAdvanceStatus(myActiveJob, 'Arrived at Pickup')}
                        className="w-full py-2 rounded-lg bg-white text-[#101113] font-semibold"
                      >
                        Mark Arrived at Pickup
                      </button>
                    )}
                    {['Accepted', 'Going to Pickup', 'Arrived at Pickup'].includes(myActiveJob.delivery_status) && (
                      <button
                        onClick={() => setPickupModalJob(myActiveJob)}
                        className="w-full py-2 rounded-lg bg-[#27282D] border border-white text-white font-semibold hover:bg-[#303136]"
                      >
                        Confirm Pickup &amp; Photo
                      </button>
                    )}
                    {myActiveJob.delivery_status === 'Pickup Confirmed' && (
                      <button
                        onClick={() => handleAdvanceStatus(myActiveJob, 'In Transit')}
                        className="w-full py-2 rounded-lg bg-white text-[#101113] font-semibold"
                      >
                        Start Transit to Shop
                      </button>
                    )}
                    {myActiveJob.delivery_status === 'In Transit' && (
                      <button
                        onClick={() => handleAdvanceStatus(myActiveJob, 'Arrived at Destination')}
                        className="w-full py-2 rounded-lg bg-white text-[#101113] font-semibold"
                      >
                        Mark Arrived at Destination
                      </button>
                    )}
                    {['Pickup Confirmed', 'In Transit', 'Arrived at Destination'].includes(myActiveJob.delivery_status) && (
                      <button
                        onClick={() => setDeliveryModalJob(myActiveJob)}
                        className="w-full py-2 rounded-lg bg-[#10B981] text-[#101113] font-bold"
                      >
                        Confirm Final Delivery
                      </button>
                    )}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === 'earnings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4">
              <span className="text-xs text-[#A1A1AA]">Pending Payouts</span>
              <p className="text-xl font-semibold text-white mt-1">
                {formatLKR(
                  earnings
                    .filter((e) => e.delivery_partner_id === myPartnerId && e.payment_status === 'Pending')
                    .reduce((s, e) => s + Number(e.amount || 0), 0)
                )}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-[#A1A1AA]">Approved for Settlement</span>
              <p className="text-xl font-semibold text-white mt-1">
                {formatLKR(
                  earnings
                    .filter((e) => e.delivery_partner_id === myPartnerId && e.payment_status === 'Approved')
                    .reduce((s, e) => s + Number(e.amount || 0), 0)
                )}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-[#A1A1AA]">Total Settled (Paid)</span>
              <p className="text-xl font-semibold text-[#10B981] mt-1">
                {formatLKR(
                  earnings
                    .filter((e) => e.delivery_partner_id === myPartnerId && e.payment_status === 'Paid')
                    .reduce((s, e) => s + Number(e.amount || 0), 0)
                )}
              </p>
            </Card>
          </div>

          {earnings.filter((e) => e.delivery_partner_id === myPartnerId).length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No Delivery Earnings Recorded Yet"
              description="Complete wholesale vegetable deliveries to accumulate LKR delivery fees."
            />
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Shipment Ref</th>
                    <th className="py-3 px-4">Delivery Fee (LKR)</th>
                    <th className="py-3 px-4">Settlement Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34353B]">
                  {earnings
                    .filter((e) => e.delivery_partner_id === myPartnerId)
                    .map((e) => (
                      <tr key={e.id}>
                        <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(e.created_at)}</td>
                        <td className="py-3 px-4 text-white font-medium">{String(e.delivery_id).slice(0, 8).toUpperCase()}</td>
                        <td className="py-3 px-4 font-semibold text-white">{formatLKR(e.amount)}</td>
                        <td className="py-3 px-4">
                          <Badge variant={e.payment_status === 'Paid' ? 'success' : 'neutral'}>{e.payment_status}</Badge>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          {myHistoryJobs.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No Completed or Cancelled Deliveries"
              description="Your completed wholesale vegetable routes will be archived here."
            />
          ) : (
            <Card className="overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#34353B] bg-[#18191C] text-[#71717A]">
                    <th className="py-3 px-4">Completed Date</th>
                    <th className="py-3 px-4">Route</th>
                    <th className="py-3 px-4">Distance / Load</th>
                    <th className="py-3 px-4">Fee</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34353B]">
                  {myHistoryJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="py-3 px-4 text-[#A1A1AA]">{formatDateLK(j.delivered_at || j.created_at)}</td>
                      <td className="py-3 px-4 text-white">{j.pickup_address} &rarr; {j.destination_address}</td>
                      <td className="py-3 px-4 text-[#A1A1AA]">{j.distance_km} km • {j.total_weight} kg</td>
                      <td className="py-3 px-4 font-semibold text-white">{formatLKR(j.delivery_fee)}</td>
                      <td className="py-3 px-4">
                        <Badge variant={j.delivery_status === 'Delivered' ? 'success' : 'danger'}>{j.delivery_status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(pickupModalJob)}
        onClose={() => setPickupModalJob(null)}
        title="Confirm Vegetable Pickup at Supplier"
        subtitle={`Supplier: ${pickupModalJob?.suppliers?.supplier_name || ''} • ${pickupModalJob?.total_weight || 0} kg`}
      >
        <form onSubmit={handleConfirmPickupSubmit} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-lg bg-[#202125] border border-[#34353B] space-y-1">
            <p className="text-white font-semibold">Pickup Checklist</p>
            <p className="text-[#A1A1AA]">Address: {pickupModalJob?.pickup_address}</p>
            <p className="text-[#A1A1AA]">Total Cargo Weight: {pickupModalJob?.total_weight} kg</p>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Upload Pickup Proof Photo (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPickupPhotoFile(e.target.files?.[0] || null)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Crate Count / Quality Inspection Notes</label>
            <input
              type="text"
              value={pickupNotes}
              onChange={(e) => setPickupNotes(e.target.value)}
              placeholder="e.g. 12 plastic crates loaded in good condition"
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPickupModalJob(null)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
              {submitting ? 'Confirming...' : 'Confirm Pickup & Start Route'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deliveryModalJob)}
        onClose={() => setDeliveryModalJob(null)}
        title="Confirm Final Delivery at Vegetable Shop"
        subtitle={`Destination: ${deliveryModalJob?.destination_address || ''}`}
      >
        <form onSubmit={handleConfirmDeliverySubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Shop Receiver Full Name *</label>
            <input
              type="text"
              required
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="Name of shop owner or storekeeper receiving goods"
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Upload Proof of Delivery Photo (Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setDeliveryPhotoFile(e.target.files?.[0] || null)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Handover Notes</label>
            <input
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="e.g. Unloaded at shop back entrance, all weights verified"
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDeliveryModalJob(null)} className="px-4 py-2 rounded-lg bg-[#27282D] text-[#A1A1AA]">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-[#10B981] text-[#101113] font-bold">
              {submitting ? 'Completing...' : 'Complete Delivery & Log Earnings'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// SECTION 20: ADMINISTRATOR GOVERNANCE PANEL
// ============================================================================
const AdminPanelView = ({
  supabase,
  allProfiles,
  suppliers,
  setSuppliers,
  deliveryPartners,
  setDeliveryPartners,
  deliveryJobs,
  deliveryEarnings,
  setDeliveryEarnings,
  feeRules = DEFAULT_FEE_RULES,
  setFeeRules,
  onRefresh
}) => {
  const { addToast } = useToast();

  const handleVerifySupplier = async (supplierId, status) => {
    if (!supabase) {
      setSuppliers((prev) => prev.map((s) => (s.id === supplierId ? { ...s, verification_status: status } : s)));
      addToast('success', 'Supplier Status Updated', `Marked as ${status}`);
      return;
    }
    await supabase.from('suppliers').update({ verification_status: status }).eq('id', supplierId);
    addToast('success', 'Supplier Status Updated', `Marked as ${status}`);
    await onRefresh();
  };

  const handleVerifyDriver = async (partnerId, status) => {
    if (!supabase) {
      setDeliveryPartners((prev) => prev.map((d) => (d.id === partnerId ? { ...d, verification_status: status } : d)));
      addToast('success', 'Delivery Partner Updated', `Status set to ${status}`);
      return;
    }
    await supabase.from('delivery_partners').update({ verification_status: status }).eq('id', partnerId);
    addToast('success', 'Delivery Partner Updated', `Status set to ${status}`);
    await onRefresh();
  };

  const handleApprovePayout = async (earningId, nextStatus) => {
    if (!supabase) {
      setDeliveryEarnings((prev) =>
        prev.map((e) =>
          e.id === earningId
            ? { ...e, payment_status: nextStatus, payment_date: nextStatus === 'Paid' ? todayISO() : e.payment_date }
            : e
        )
      );
      addToast('success', 'Payout Status Updated', `Marked as ${nextStatus}`);
      return;
    }
    await supabase
      .from('delivery_earnings')
      .update({ payment_status: nextStatus, payment_date: nextStatus === 'Paid' ? todayISO() : null })
      .eq('id', earningId);
    addToast('success', 'Payout Status Updated', `Marked as ${nextStatus}`);
    await onRefresh();
  };

  const handleUpdateFeeRule = (vehicleType, field, value) => {
    if (!setFeeRules) return;
    setFeeRules((prev) => ({
      ...prev,
      [vehicleType]: { ...(prev[vehicleType] || DEFAULT_FEE_RULES[vehicleType]), [field]: Number(value) }
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Platform Administration &amp; GPS Logistics Governance</h2>
        <p className="text-xs text-[#A1A1AA]">Verify agricultural suppliers &amp; delivery partners, configure LKR freight tariffs &amp; approve driver payouts</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Registered Users</span>
          <p className="text-xl font-semibold text-white mt-1">{allProfiles.length}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Verified Suppliers</span>
          <p className="text-xl font-semibold text-[#10B981] mt-1">
            {suppliers.filter((s) => s.verification_status === 'Verified').length}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Delivery Fleet</span>
          <p className="text-xl font-semibold text-white mt-1">{deliveryPartners.length}</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Active Deliveries</span>
          <p className="text-xl font-semibold text-white mt-1">
            {deliveryJobs.filter((j) => !['Delivered', 'Cancelled'].includes(j.delivery_status)).length}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Completed Deliveries</span>
          <p className="text-xl font-semibold text-[#10B981] mt-1">
            {deliveryJobs.filter((j) => j.delivery_status === 'Delivered').length}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[#A1A1AA]">Total Freight Fees</span>
          <p className="text-lg font-semibold text-white mt-1">
            {formatLKR(deliveryJobs.reduce((s, j) => s + Number(j.delivery_fee || 0), 0))}
          </p>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">Delivery Partner Fleet Verification</h3>
        {deliveryPartners.length === 0 ? (
          <p className="text-xs text-[#71717A]">No delivery partners registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#34353B] text-[#71717A]">
                  <th className="py-2.5 px-3">Driver Name</th>
                  <th className="py-2.5 px-3">Vehicle &amp; Plate</th>
                  <th className="py-2.5 px-3">District / Capacity</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34353B]">
                {deliveryPartners.map((dp) => (
                  <tr key={dp.id}>
                    <td className="py-3 px-3 text-white font-medium">{dp.profiles?.full_name || 'Delivery Partner'}</td>
                    <td className="py-3 px-3 text-[#A1A1AA]">{dp.vehicle_type} ({dp.vehicle_number})</td>
                    <td className="py-3 px-3 text-[#A1A1AA]">{dp.operating_district} • {dp.vehicle_capacity_kg} kg</td>
                    <td className="py-3 px-3">
                      <Badge variant={dp.verification_status === 'Verified' ? 'success' : 'danger'}>
                        {dp.verification_status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button
                        onClick={() => handleVerifyDriver(dp.id, 'Verified')}
                        className="px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                      >
                        Verify
                      </button>
                      <button
                        onClick={() => handleVerifyDriver(dp.id, 'Suspended')}
                        className="px-2.5 py-1 rounded bg-[#27282D] text-[#EF4444]"
                      >
                        Suspend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">LKR Delivery Tariff Configuration (Per Vehicle Class)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#34353B] text-[#71717A]">
                <th className="py-2 px-3">Vehicle Type</th>
                <th className="py-2 px-3">Base Fee (LKR)</th>
                <th className="py-2 px-3">Rate / km (LKR)</th>
                <th className="py-2 px-3">Rate / kg (LKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#34353B]">
              {VEHICLE_TYPES.map((vt) => {
                const rule = feeRules[vt] || DEFAULT_FEE_RULES[vt];
                return (
                  <tr key={vt}>
                    <td className="py-2.5 px-3 text-white font-medium">{vt}</td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        value={rule.base_fee_lkr}
                        onChange={(e) => handleUpdateFeeRule(vt, 'base_fee_lkr', e.target.value)}
                        className="w-24 px-2 py-1 rounded bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        value={rule.per_km_lkr}
                        onChange={(e) => handleUpdateFeeRule(vt, 'per_km_lkr', e.target.value)}
                        className="w-24 px-2 py-1 rounded bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        step="0.5"
                        value={rule.per_kg_lkr}
                        onChange={(e) => handleUpdateFeeRule(vt, 'per_kg_lkr', e.target.value)}
                        className="w-24 px-2 py-1 rounded bg-[#191A1E] border border-[#34353B] text-white"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {deliveryEarnings.length > 0 && (
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Delivery Partner Earnings &amp; Payout Approvals</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#34353B] text-[#71717A]">
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Amount (LKR)</th>
                  <th className="py-2 px-3">Payment Status</th>
                  <th className="py-2 px-3 text-right">Settlement Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34353B]">
                {deliveryEarnings.map((earn) => (
                  <tr key={earn.id}>
                    <td className="py-2.5 px-3 text-[#A1A1AA]">{formatDateLK(earn.created_at)}</td>
                    <td className="py-2.5 px-3 text-white font-semibold">{formatLKR(earn.amount)}</td>
                    <td className="py-2.5 px-3">
                      <Badge variant={earn.payment_status === 'Paid' ? 'success' : 'neutral'}>{earn.payment_status}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      {earn.payment_status === 'Pending' && (
                        <button
                          onClick={() => handleApprovePayout(earn.id, 'Approved')}
                          className="px-2.5 py-1 rounded bg-[#27282D] text-white"
                        >
                          Approve
                        </button>
                      )}
                      {earn.payment_status !== 'Paid' && (
                        <button
                          onClick={() => handleApprovePayout(earn.id, 'Paid')}
                          className="px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">Supplier Verification Queue</h3>
        {suppliers.length === 0 ? (
          <p className="text-xs text-[#71717A]">No registered agricultural suppliers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#34353B] text-[#71717A]">
                  <th className="py-2.5 px-3">Supplier Name</th>
                  <th className="py-2.5 px-3">Type &amp; District</th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34353B]">
                {suppliers.map((sup) => (
                  <tr key={sup.id}>
                    <td className="py-3 px-3 text-white font-medium">{sup.supplier_name}</td>
                    <td className="py-3 px-3 text-[#A1A1AA]">{sup.supplier_type} • {sup.district}</td>
                    <td className="py-3 px-3 text-[#A1A1AA]">{sup.contact_person} ({sup.phone})</td>
                    <td className="py-3 px-3">
                      <Badge variant={sup.verification_status === 'Verified' ? 'success' : 'neutral'}>
                        {sup.verification_status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button
                        onClick={() => handleVerifySupplier(sup.id, 'Verified')}
                        className="px-2.5 py-1 rounded bg-white text-[#101113] font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleVerifySupplier(sup.id, 'Suspended')}
                        className="px-2.5 py-1 rounded bg-[#27282D] text-[#EF4444]"
                      >
                        Suspend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

// ============================================================================
// SECTION 21: NOTIFICATIONS CENTER & BUSINESS SETTINGS
// ============================================================================
const NotificationsView = ({ supabase, notifications, setNotifications }) => {
  const { addToast } = useToast();

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (supabase) {
      const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
      for (const id of unreadIds) {
        await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      }
    }
    addToast('success', 'Notifications Cleared', 'All alerts marked as read.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Real-Time Operational Alerts &amp; Notifications</h2>
          <p className="text-xs text-[#A1A1AA]">Low stock warnings, expiry reminders, purchase order updates &amp; fleet dispatches</p>
        </div>
        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            className="px-3.5 py-2 rounded-lg bg-[#27282D] border border-[#34353B] text-xs text-white hover:bg-[#303136]"
          >
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No Notifications Yet"
          description="Operational alerts for stock thresholds, harvest reservations, and delivery updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id} className={`p-4 flex items-start justify-between gap-3 text-xs ${!n.is_read ? 'border-white/40' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{n.title}</span>
                  {!n.is_read && <Badge variant="white">New</Badge>}
                </div>
                <p className="text-[#A1A1AA]">{n.message}</p>
              </div>
              <span className="text-[11px] text-[#71717A] shrink-0">{formatDateLK(n.created_at)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const SettingsView = ({
  supabase,
  profile,
  setProfile,
  onOpenDbModal,
  onSeedDemoData,
  seeding
}) => {
  const { addToast } = useToast();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [businessName, setBusinessName] = useState(profile?.business_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [district, setDistrict] = useState(profile?.district || 'Colombo');
  const [address, setAddress] = useState(profile?.business_address || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setBusinessName(profile?.business_name || '');
    setPhone(profile?.phone || '');
    setDistrict(profile?.district || 'Colombo');
    setAddress(profile?.business_address || '');
  }, [profile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = {
        ...profile,
        full_name: fullName.trim(),
        business_name: businessName.trim(),
        phone: phone.trim(),
        district,
        business_address: address.trim()
      };
      if (supabase && profile?.id) {
        const { error } = await supabase
          .from('profiles')
          .update({
            full_name: updated.full_name,
            business_name: updated.business_name,
            phone: updated.phone,
            district: updated.district,
            business_address: updated.business_address
          })
          .eq('id', profile.id);
        if (error) throw error;
      }
      setProfile(updated);
      addToast('success', 'Business Profile Saved', 'Your FreshMate LK account details have been updated.');
    } catch (err) {
      addToast('error', 'Update Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold text-white">Business Profile &amp; System Settings</h2>
        <p className="text-xs text-[#A1A1AA]">Manage your Sri Lankan vegetable shop profile, Supabase connection &amp; demo seed data</p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Owner / Contact Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Business Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">District</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
              >
                {SRI_LANKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Business Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#191A1E] border border-[#34353B] text-white"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-white text-[#101113] font-semibold">
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </Card>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div>
          <h3 className="text-sm font-semibold text-white">Database &amp; Demonstration Dataset Controls</h3>
          <p className="text-[#A1A1AA] mt-0.5">
            Inspect the Supabase PostgreSQL schema or populate tagged [DEMO] Sri Lankan produce data into your workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenDbModal}
            className="px-3.5 py-2 rounded-lg bg-[#27282D] border border-[#34353B] text-white hover:bg-[#303136]"
          >
            View SQL Schema
          </button>
          {supabase && (
            <button
              type="button"
              onClick={onSeedDemoData}
              disabled={seeding}
              className="px-3.5 py-2 rounded-lg bg-white text-[#101113] font-semibold hover:bg-[#E4E4E7]"
            >
              {seeding ? 'Populating...' : 'Populate [DEMO] Produce Data'}
            </button>
          )}
        </div>
      </Card>
    </div>
  );
};

// ============================================================================
// SECTION 22: MAIN APPLICATION SHELL & WORKSPACE CONTROLLER
// ============================================================================
const FreshMateWorkspace = () => {
  const { addToast } = useToast();
  const [sbConfig, setSbConfig] = useState(() => getEnvConfig());
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);

  const supabase = useMemo(() => {
    if (!sbConfig.url || !sbConfig.anonKey) return null;
    return createDirectSupabaseClient(sbConfig.url, sbConfig.anonKey);
  }, [sbConfig]);

  const [session, setSession] = useState(null);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [startupSplashActive, setStartupSplashActive] = useState(true);
  const [profile, setProfile] = useState(null);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Core Workspace State
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierProducts, setSupplierProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [allProfiles, setAllProfiles] = useState([]);
  const [purchaseCart, setPurchaseCart] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [deliveryJobs, setDeliveryJobs] = useState([]);
  const [deliveryEarnings, setDeliveryEarnings] = useState([]);
  const [cultivationPlans, setCultivationPlans] = useState([]);
  const [upcomingHarvests, setUpcomingHarvests] = useState([]);
  const [harvestPreorders, setHarvestPreorders] = useState([]);
  const [feeRules, setFeeRules] = useState(DEFAULT_FEE_RULES);
  const [seeding, setSeeding] = useState(false);

  const [externalOpenSale, setExternalOpenSale] = useState(false);
  const [externalOpenStock, setExternalOpenStock] = useState(false);

  const initInteractiveSandbox = useCallback((role = 'shop_owner') => {
    const sandboxProfile = {
      id: role === 'delivery_partner' ? 'sandbox-dp-user-001' : 'sandbox-shop-001',
      full_name:
        role === 'delivery_partner'
          ? 'Chamara Silva'
          : role === 'supplier'
          ? 'Nimal Rathnayake'
          : 'Kasun Perera',
      email:
        role === 'delivery_partner'
          ? 'chamara.fleet@freshmatelk.lk'
          : role === 'supplier'
          ? 'nimal@kandapolafarms.lk'
          : 'kasun@lankafresh.lk',
      phone: '+94 77 123 4567',
      business_name:
        role === 'delivery_partner'
          ? 'WP-LB-4821 Logistics'
          : role === 'supplier'
          ? 'Kandapola Highland Growers Co-op'
          : 'Lanka Fresh Vegetable Mart',
      business_type:
        role === 'delivery_partner'
          ? 'Small delivery van'
          : role === 'supplier'
          ? 'Commercial Farm / Grower'
          : 'Retail Vegetable Shop',
      business_address: 'No. 42, Manning Market Road, Peliyagoda',
      district: role === 'supplier' ? 'Nuwara Eliya' : 'Colombo',
      role,
      preferred_lang: 'en'
    };
    const demo = buildDemoDataset(sandboxProfile.id);
    const demoPartner = {
      id: 'demo-dp-1',
      user_id: 'sandbox-dp-user-001',
      profiles: {
        id: 'sandbox-dp-user-001',
        full_name: 'Chamara Silva',
        phone: '+94 77 891 4420',
        district: 'Colombo'
      },
      vehicle_type: 'Small delivery van',
      vehicle_number: 'WP-LB-4821',
      vehicle_capacity_kg: 650,
      operating_district: 'Colombo',
      operating_area: 'Peliyagoda / Wattala / Kelaniya',
      verification_status: 'Verified',
      availability_status: 'Online',
      is_demo: true
    };
    const demoJob = {
      id: 'demo-dj-1',
      purchase_order_id: demo.demoPurchases[0].id,
      purchase_orders: demo.demoPurchases[0],
      supplier_id: demo.demoSuppliers[0].id,
      suppliers: demo.demoSuppliers[0],
      shop_id: 'sandbox-shop-001',
      shop_profile: {
        business_name: 'Lanka Fresh Vegetable Mart',
        business_address: 'No. 42, Manning Market Road, Peliyagoda',
        district: 'Colombo',
        phone: '+94 77 123 4567'
      },
      delivery_partner_id: null,
      pickup_address: 'High Forest Road, Kandapola, Nuwara Eliya',
      pickup_latitude: 6.9497,
      pickup_longitude: 80.7891,
      destination_address: 'No. 42, Manning Market Road, Peliyagoda, Colombo',
      destination_latitude: 6.9547,
      destination_longitude: 79.8825,
      total_weight: 66.76,
      delivery_fee: 4850,
      distance_km: 138.4,
      estimated_duration_minutes: 215,
      supplier_ready: true,
      delivery_status: 'Available',
      payment_status: 'Pending',
      is_demo: true,
      created_at: new Date().toISOString()
    };
    demo.demoPurchases[0].delivery_job = demoJob;

    setProfile(sandboxProfile);
    setAllProfiles([sandboxProfile]);
    setProducts(demo.demoProducts);
    setSuppliers(demo.demoSuppliers);
    setSupplierProducts(demo.demoSupplierProducts);
    setInventory(demo.demoInventory);
    setSales(demo.demoSales);
    setPurchases(demo.demoPurchases);
    setExpenses(demo.demoExpenses);
    setNotifications(demo.demoNotifications);
    setDeliveryPartners([demoPartner]);
    setDeliveryJobs([demoJob]);
    setDeliveryEarnings([]);
    setCultivationPlans(demo.demoCultivationPlans || []);
    setUpcomingHarvests(demo.demoUpcomingHarvests || []);
    setHarvestPreorders([]);
    setSandboxMode(true);
    setActiveNav(
      role === 'delivery_partner'
        ? 'delivery-dashboard'
        : role === 'supplier'
        ? 'ai-smart-farming'
        : 'dashboard'
    );
    setAuthLoading(false);
  }, []);

  // Branded App Startup Splash Screen timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setStartupSplashActive(false);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  // Verify live Supabase connection & restore session
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      if (!supabase) {
        setConnectionStatus('disconnected');
        setAuthLoading(false);
        return;
      }
      try {
        const { error: pingErr } = await supabase.from('products').select('id').limit(1);
        if (mounted) {
          setConnectionStatus(pingErr ? 'schema_pending' : 'connected');
        }
      } catch {
        if (mounted) setConnectionStatus('connected');
      }

      const { data } = await supabase.auth.getSession();
      if (mounted) {
        setSession(data?.session || null);
        setAuthLoading(false);
      }
    };
    init();

    if (supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
        setSession(sess);
        if (sess) setSandboxMode(false);
      });
      return () => {
        mounted = false;
        sub?.subscription?.unsubscribe();
      };
    }
    return () => {
      mounted = false;
    };
  }, [supabase]);

  // Load authenticated user workspace from Supabase PostgreSQL
  const loadWorkspaceData = useCallback(async () => {
    if (!supabase || !session?.user?.id) return;
    const uid = session.user.id;
    try {
      let { data: prof } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
      if (!prof) {
        const meta = session.user.user_metadata || {};
        const fallbackProf = {
          id: uid,
          full_name: meta.full_name || session.user.email.split('@')[0],
          email: session.user.email,
          phone: meta.phone || '+94 77 000 0000',
          business_name: meta.business_name || 'FreshMate Partner Business',
          business_type: meta.business_type || 'Retail Vegetable Shop',
          business_address: meta.business_address || 'Colombo, Sri Lanka',
          district: meta.district || 'Colombo',
          role: meta.role || 'shop_owner'
        };
        await supabase.from('profiles').upsert(fallbackProf);
        prof = fallbackProf;
      }

      setProfile(prof);
      if (prof?.role === 'supplier' && activeNav === 'dashboard') {
        setActiveNav('ai-smart-farming');
      } else if (prof?.role === 'delivery_partner' && activeNav === 'dashboard') {
        setActiveNav('delivery-dashboard');
      }

      const [
        prodRes,
        supRes,
        spRes,
        invRes,
        poRes,
        salesRes,
        expRes,
        notifRes,
        allProfRes,
        dpRes,
        djRes,
        deRes,
        cpRes,
        uhRes,
        hpRes
      ] = await Promise.all([
        supabase.from('products').select('*').order('product_name'),
        supabase.from('suppliers').select('*').order('supplier_name'),
        supabase.from('supplier_products').select('*, products(*), suppliers(*)'),
        supabase
          .from('inventory')
          .select('*, products(*)')
          .eq('shop_id', uid)
          .eq('is_archived', false)
          .order('updated_at', { ascending: false }),
        supabase
          .from('purchase_orders')
          .select('*, suppliers(*), purchase_order_items(*, products(*))')
          .order('created_at', { ascending: false }),
        supabase
          .from('sales')
          .select('*, sale_items(*, products(*))')
          .eq('shop_id', uid)
          .order('sale_date', { ascending: false }),
        supabase
          .from('expenses')
          .select('*')
          .eq('shop_id', uid)
          .order('expense_date', { ascending: false }),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('profiles').select('*'),
        supabase.from('delivery_partners').select('*, profiles(*)'),
        supabase
          .from('delivery_jobs')
          .select('*, suppliers(*), purchase_orders(*), delivery_partners(*, profiles(*))')
          .order('created_at', { ascending: false }),
        supabase.from('delivery_earnings').select('*').order('created_at', { ascending: false }),
        supabase.from('cultivation_plans').select('*').order('created_at', { ascending: false }),
        supabase.from('upcoming_harvest_listings').select('*, suppliers(*)').order('expected_harvest_date', { ascending: true }),
        supabase.from('harvest_preorders').select('*').order('created_at', { ascending: false })
      ]);

      const profMap = {};
      (allProfRes.data || []).forEach((p) => {
        profMap[p.id] = p;
      });
      const enrichedJobs = (djRes.data || []).map((j) => ({
        ...j,
        shop_profile: profMap[j.shop_id] || null
      }));
      const jobByPoId = {};
      enrichedJobs.forEach((j) => {
        jobByPoId[j.purchase_order_id] = j;
      });
      const enrichedPos = (poRes.data || []).map((po) => ({
        ...po,
        shop_profile: profMap[po.shop_id] || null,
        delivery_job: jobByPoId[po.id] || null
      }));

      setProducts(prodRes.data || []);
      setSuppliers(supRes.data || []);
      setSupplierProducts(spRes.data || []);
      setInventory(invRes.data || []);
      setPurchases(enrichedPos);
      setSales(salesRes.data || []);
      setExpenses(expRes.data || []);
      setNotifications(notifRes.data || []);
      setAllProfiles(allProfRes.data || []);
      setDeliveryPartners(dpRes.data || []);
      setDeliveryJobs(enrichedJobs);
      setDeliveryEarnings(deRes.data || []);
      setCultivationPlans(cpRes.data || []);
      setUpcomingHarvests(uhRes.data || []);
      setHarvestPreorders(hpRes.data || []);
    } catch (err) {
      console.error('Workspace data sync warning:', err);
    }
  }, [supabase, session, activeNav]);

  useEffect(() => {
    if (session?.user?.id) {
      loadWorkspaceData();
    }
  }, [session, loadWorkspaceData]);

  // Populate demo seed data into live Supabase if user requests it
  const handleSeedDemoData = async () => {
    if (!supabase || !profile?.id) return;
    setSeeding(true);
    try {
      const demo = buildDemoDataset(profile.id);
      for (const p of demo.demoProducts.slice(0, 5)) {
        const { data: insProd } = await supabase
          .from('products')
          .insert({
            product_name: p.product_name,
            category: p.category,
            unit: p.unit,
            shelf_life_days: p.shelf_life_days,
            description: p.description,
            is_demo: true
          })
          .select()
          .single();
        if (insProd) {
          await supabase.from('inventory').insert({
            shop_id: profile.id,
            product_id: insProd.id,
            quantity: 35,
            unit: p.unit,
            purchase_price: 220,
            selling_price: 295,
            reorder_level: 12,
            expiry_date: daysFromNowISO(6),
            is_demo: true
          });
        }
      }
      for (const s of demo.demoSuppliers) {
        await supabase.from('suppliers').insert({
          supplier_name: s.supplier_name,
          supplier_type: s.supplier_type,
          contact_person: s.contact_person,
          phone: s.phone,
          email: s.email,
          address: s.address,
          district: s.district,
          verification_status: 'Verified',
          rating: s.rating,
          is_demo: true
        });
      }
      addToast('success', '[DEMO] Data Populated', 'Sri Lankan produce & verified suppliers added to your database.');
      await loadWorkspaceData();
    } catch (err) {
      addToast('error', 'Seed Error', err.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleSignOut = async () => {
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setSandboxMode(false);
    setProfile(null);
  };

  const handleSwitchSandboxRole = (nextRole) => {
    setProfile((prev) => ({ ...prev, role: nextRole }));
    setActiveNav(
      nextRole === 'delivery_partner'
        ? 'delivery-dashboard'
        : nextRole === 'supplier'
        ? 'ai-smart-farming'
        : nextRole === 'admin'
        ? 'admin-panel'
        : 'dashboard'
    );
    addToast('info', 'Sandbox Role Switched', `Viewing ${nextRole.replace('_', ' ').toUpperCase()} portal.`);
  };

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);

  const navItems = useMemo(() => {
    const role = profile?.role || 'shop_owner';
    if (role === 'delivery_partner') {
      return [
        { id: 'delivery-dashboard', label: 'Delivery Dashboard', icon: Truck },
        { id: 'delivery-active', label: 'Active GPS Route', icon: Navigation },
        { id: 'delivery-earnings', label: 'Earnings & Payouts', icon: Wallet },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        { id: 'settings', label: 'Settings', icon: Settings }
      ];
    }
    if (role === 'supplier') {
      return [
        { id: 'ai-smart-farming', label: 'AI Smart Farming Advisor', icon: Sprout },
        { id: 'supplier-portal', label: 'Supplier Portal', icon: Truck },
        { id: 'marketplace', label: 'B2B Marketplace', icon: Store },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        { id: 'settings', label: 'Settings', icon: Settings }
      ];
    }
    if (role === 'admin') {
      return [
        { id: 'admin-panel', label: 'Admin Governance', icon: ShieldCheck },
        { id: 'dashboard', label: 'Shop Overview', icon: LayoutDashboard },
        { id: 'marketplace', label: 'B2B Marketplace', icon: Store },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        { id: 'settings', label: 'Settings', icon: Settings }
      ];
    }
    return [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'inventory', label: 'Inventory', icon: Package },
      { id: 'marketplace', label: 'Supplier Marketplace', icon: Store },
      { id: 'suppliers', label: 'Suppliers', icon: Users },
      { id: 'purchases', label: 'Purchase Orders', icon: ClipboardList },
      { id: 'sales', label: 'Sales', icon: Receipt },
      { id: 'expenses', label: 'Expenses', icon: Wallet },
      { id: 'ai-insights', label: 'AI Insights', icon: BrainCircuit },
      { id: 'reports', label: 'Reports', icon: BarChart3 },
      { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
      { id: 'settings', label: 'Settings', icon: Settings }
    ];
  }, [profile, unreadCount]);

  if (authLoading || startupSplashActive) {
    return (
      <StartupSplashScreen
        statusText={
          authLoading
            ? 'Connecting to FreshMate LK Supply-Chain Services...'
            : 'Loading Workspace & Live Agricultural Data...'
        }
      />
    );
  }

  if (!session && !sandboxMode) {
    return (
      <>
        <AuthScreen
          supabase={supabase}
          onEnterSandbox={initInteractiveSandbox}
          onOpenDbSetup={() => setIsDbModalOpen(true)}
          connectionStatus={connectionStatus}
        />
        <SupabaseConfigModal
          isOpen={isDbModalOpen}
          onClose={() => setIsDbModalOpen(false)}
          config={sbConfig}
          onSaveConfig={setSbConfig}
          connectionStatus={connectionStatus}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#101113] text-white flex flex-col lg:flex-row">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#18191C] border-r border-[#34353B] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-[#34353B] flex items-center justify-between">
          <FreshMateLogo size="sm" />
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#71717A] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 flex-1 overflow-y-auto space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveNav(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  active ? 'bg-[#303136] text-white font-semibold' : 'text-[#A1A1AA] hover:text-white hover:bg-[#27282D]/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white text-[#101113] text-[10px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-[#34353B] space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-[#202125] border border-[#34353B]">
            <p className="font-semibold text-white truncate">{profile?.business_name}</p>
            <p className="text-[11px] text-[#71717A] truncate mt-0.5">
              {profile?.full_name} • {profile?.district}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full py-2 px-3 rounded-lg bg-[#27282D] text-[#A1A1AA] hover:text-white flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            {sandboxMode ? 'Exit Sandbox' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Global Header Bar */}
        <header className="h-14 bg-[#18191C] border-b border-[#34353B] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-[#27282D] text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-2.5" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalSearch.trim()) {
                    setActiveNav('marketplace');
                  }
                }}
                placeholder="Quick search produce, suppliers or orders..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#101113] border border-[#34353B] text-xs text-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {sandboxMode && profile && (
              <div className="hidden md:flex items-center bg-[#202125] border border-[#34353B] rounded-lg p-0.5 text-[11px]">
                {[
                  { id: 'shop_owner', label: 'Shop Owner' },
                  { id: 'supplier', label: 'Supplier' },
                  { id: 'delivery_partner', label: 'Delivery Partner' },
                  { id: 'admin', label: 'Admin' }
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleSwitchSandboxRole(r.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      profile.role === r.id ? 'bg-[#303136] text-white font-medium' : 'text-[#71717A] hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setIsDbModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#202125] border border-[#34353B] text-[11px] text-[#A1A1AA] hover:text-white"
            >
              <span className={`w-2 h-2 rounded-full ${sandboxMode ? 'bg-[#F59E0B]' : 'bg-[#10B981]'}`} />
              <span className="hidden sm:inline">{sandboxMode ? 'Sandbox Mode' : 'Supabase Live'}</span>
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeNav === 'dashboard' && (
            <DashboardView
              inventory={inventory}
              sales={sales}
              purchases={purchases}
              expenses={expenses}
              suppliers={suppliers}
              onNavigate={setActiveNav}
              onQuickSale={() => {
                setActiveNav('sales');
                setExternalOpenSale(true);
              }}
              onQuickStock={() => {
                setActiveNav('inventory');
                setExternalOpenStock(true);
              }}
            />
          )}

          {activeNav === 'inventory' && (
            <InventoryView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              inventory={inventory}
              setInventory={setInventory}
              products={products}
              setProducts={setProducts}
              suppliers={suppliers}
              onRefresh={loadWorkspaceData}
              externalOpenAdd={externalOpenStock}
              setExternalOpenAdd={setExternalOpenStock}
            />
          )}

          {activeNav === 'marketplace' && (
            <MarketplaceView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              supplierProducts={supplierProducts}
              purchaseCart={purchaseCart}
              setPurchaseCart={setPurchaseCart}
              onProceedToOrder={() => setActiveNav('purchases')}
              upcomingHarvests={upcomingHarvests}
              setUpcomingHarvests={setUpcomingHarvests}
              harvestPreorders={harvestPreorders}
              setHarvestPreorders={setHarvestPreorders}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'ai-smart-farming' && (
            <AISmartFarmingAdvisorView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              suppliers={suppliers}
              supplierProducts={supplierProducts}
              purchases={purchases}
              sales={sales}
              cultivationPlans={cultivationPlans}
              setCultivationPlans={setCultivationPlans}
              upcomingHarvests={upcomingHarvests}
              setUpcomingHarvests={setUpcomingHarvests}
              harvestPreorders={harvestPreorders}
              setHarvestPreorders={setHarvestPreorders}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'suppliers' && (
            <SuppliersView suppliers={suppliers} supplierProducts={supplierProducts} />
          )}

          {activeNav === 'purchases' && (
            <PurchaseOrdersView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              suppliers={suppliers}
              supplierProducts={supplierProducts}
              purchases={purchases}
              setPurchases={setPurchases}
              inventory={inventory}
              setInventory={setInventory}
              purchaseCart={purchaseCart}
              setPurchaseCart={setPurchaseCart}
              deliveryJobs={deliveryJobs}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'sales' && (
            <SalesView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              inventory={inventory}
              setInventory={setInventory}
              sales={sales}
              setSales={setSales}
              onRefresh={loadWorkspaceData}
              externalOpenSale={externalOpenSale}
              setExternalOpenSale={setExternalOpenSale}
            />
          )}

          {activeNav === 'expenses' && (
            <ExpensesView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              expenses={expenses}
              setExpenses={setExpenses}
              sales={sales}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'ai-insights' && (
            <AIInsightsView
              inventory={inventory}
              sales={sales}
              supplierProducts={supplierProducts}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              sales={sales}
              purchases={purchases}
              inventory={inventory}
              expenses={expenses}
            />
          )}

          {activeNav === 'supplier-portal' && (
            <SupplierPortalView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              suppliers={suppliers}
              products={products}
              setProducts={setProducts}
              supplierProducts={supplierProducts}
              setSupplierProducts={setSupplierProducts}
              purchases={purchases}
              setPurchases={setPurchases}
              deliveryJobs={deliveryJobs}
              setDeliveryJobs={setDeliveryJobs}
              feeRules={feeRules}
              onRefresh={loadWorkspaceData}
            />
          )}

          {(activeNav === 'delivery-dashboard' ||
            activeNav === 'delivery-active' ||
            activeNav === 'delivery-earnings') && (
            <DeliveryPartnerPortalView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              partnerRecord={deliveryPartners.find((dp) => dp.user_id === profile?.id) || deliveryPartners[0]}
              deliveryJobs={deliveryJobs}
              setDeliveryJobs={setDeliveryJobs}
              earnings={deliveryEarnings}
              setEarnings={setDeliveryEarnings}
              onRefresh={loadWorkspaceData}
              defaultSubTab={
                activeNav === 'delivery-active'
                  ? 'active'
                  : activeNav === 'delivery-earnings'
                  ? 'earnings'
                  : 'jobs'
              }
            />
          )}

          {activeNav === 'admin-panel' && (
            <AdminPanelView
              supabase={sandboxMode ? null : supabase}
              allProfiles={allProfiles}
              suppliers={suppliers}
              setSuppliers={setSuppliers}
              deliveryPartners={deliveryPartners}
              setDeliveryPartners={setDeliveryPartners}
              deliveryJobs={deliveryJobs}
              deliveryEarnings={deliveryEarnings}
              setDeliveryEarnings={setDeliveryEarnings}
              feeRules={feeRules}
              setFeeRules={setFeeRules}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeNav === 'notifications' && (
            <NotificationsView
              supabase={sandboxMode ? null : supabase}
              notifications={notifications}
              setNotifications={setNotifications}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              supabase={sandboxMode ? null : supabase}
              profile={profile}
              setProfile={setProfile}
              onOpenDbModal={() => setIsDbModalOpen(true)}
              onSeedDemoData={handleSeedDemoData}
              seeding={seeding}
            />
          )}
        </main>
      </div>

      <SupabaseConfigModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        config={sbConfig}
        onSaveConfig={setSbConfig}
        connectionStatus={connectionStatus}
      />
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <FreshMateWorkspace />
    </ToastProvider>
  );
}