-- =========================================================================
-- SENTINEL PANTRY: SCHEMA & ROW LEVEL SECURITY MIGRATION
-- Multi-user emergency pantry management with offline-sync support
-- =========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PANTRY ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.pantry_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'Canned Goods',
        'Grains & Pasta',
        'Water & Drinks',
        'Freeze-Dried & MREs',
        'First Aid & Meds',
        'Snacks & Energy',
        'Hygiene & Sanitation',
        'Cooking & Fuel',
        'Other'
    )),
    quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    unit TEXT NOT NULL DEFAULT 'units',
    expiration_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. PUSH NOTIFICATION SUBSCRIPTIONS TABLE
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. USER NOTIFICATION PREFERENCES TABLE
CREATE TABLE IF NOT EXISTS public.user_notification_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email_notifications_enabled BOOLEAN NOT NULL DEFAULT true,
    push_notifications_enabled BOOLEAN NOT NULL DEFAULT true,
    alert_threshold_days INTEGER NOT NULL DEFAULT 30,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_pantry_items_updated_at
    BEFORE UPDATE ON public.pantry_items
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_push_subscriptions_updated_at
    BEFORE UPDATE ON public.push_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_pantry_items_user_exp 
    ON public.pantry_items (user_id, expiration_date ASC);

CREATE INDEX IF NOT EXISTS idx_pantry_items_category 
    ON public.pantry_items (user_id, category);

CREATE INDEX IF NOT EXISTS idx_push_subs_user 
    ON public.push_subscriptions (user_id);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Strict isolation ensuring users can only see & mutate their own records
-- =========================================================================

ALTER TABLE public.pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notification_settings ENABLE ROW LEVEL SECURITY;

-- Policies for pantry_items
CREATE POLICY "Users can view their own pantry items"
    ON public.pantry_items
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own pantry items"
    ON public.pantry_items
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pantry items"
    ON public.pantry_items
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pantry items"
    ON public.pantry_items
    FOR DELETE
    USING (auth.uid() = user_id);

-- Policies for push_subscriptions
CREATE POLICY "Users can view their own push subscriptions"
    ON public.push_subscriptions
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert/update their push subscriptions"
    ON public.push_subscriptions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own push subscriptions"
    ON public.push_subscriptions
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their push subscriptions"
    ON public.push_subscriptions
    FOR DELETE
    USING (auth.uid() = user_id);

-- Policies for user_notification_settings
CREATE POLICY "Users can view their notification settings"
    ON public.user_notification_settings
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert/update notification settings"
    ON public.user_notification_settings
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- =========================================================================
-- AUTOMATED DAILY EXPIRATION CRON JOB (pg_cron & pg_net)
-- Runs daily at 08:00 AM UTC to invoke the Supabase Edge Function
-- =========================================================================

--Optional pg_cron setup for self-hosted or Supabase projects with pg_cron enabled
SELECT cron.schedule(
  'sentinel-daily-expiration-alerts',
  '0 8 * * *',
  $$
  SELECT
    net.http_post(
      url := 'https://cqoyoexkitqywhddhfnh.supabase.co/functions/v1/daily-expiration-alerts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2aHFueWF5ZmV4dnJ5eXZzZGF6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Mzc0NTczMSwiZXhwIjoyMDc5MzIxNzMxfQ.C5-nF960sL392_qY3_s9x5yO90pY-5L8Q55F11q9s1s'
      ),
      body := '{"source": "pg_cron_daily_schedule"}'::jsonb
    ) AS request_id;
  $$
);
