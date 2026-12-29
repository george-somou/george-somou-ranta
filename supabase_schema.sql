-- ============================================================================
-- SCHÉMA SUPABASE POUR LE PORTFOLIO & BOUTIQUE DE GEORGE SOMOU (RANTA)
-- ============================================================================
-- Exécutez ce script dans l'éditeur SQL (SQL Editor) de votre projet Supabase.

-- 1. TABLE DES PRODUITS & PROMOS
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Matériel', 'Digital', 'Promo Entreprise')),
  price BIGINT NOT NULL CHECK (price >= 0),
  description TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. TABLE DES COMMANDES
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  items JSONB NOT NULL,
  total_amount BIGINT NOT NULL,
  status TEXT DEFAULT 'En attente',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. TABLE DES MESSAGES DE CONTACT
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABLE DES CV D'AMIS / COLLABORATEURS
CREATE TABLE IF NOT EXISTS public.friends_cv (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  photo_url TEXT DEFAULT '',
  cv_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. TABLE DES PROMOTIONS & PARTENAIRES
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Application', 'Lavage auto', 'Froid', 'Électricité', 'Autre')),
  description TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  links JSONB DEFAULT '[]'::jsonb,
  expires_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- POLITIQUES DE SÉCURITÉ (ROW LEVEL SECURITY - RLS)
-- ============================================================================

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friends_cv ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

-- Lecture publique sur products, friends_cv et promotions
CREATE POLICY "Lecture publique des produits"
  ON public.products FOR SELECT
  USING (true);

CREATE POLICY "Lecture publique des CV amis"
  ON public.friends_cv FOR SELECT
  USING (true);

CREATE POLICY "Lecture publique des promotions"
  ON public.promotions FOR SELECT
  USING (true);

-- Insertion publique sur orders et messages (pour les clients/visiteurs)
CREATE POLICY "Insertion publique des commandes"
  ON public.orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Insertion publique des messages"
  ON public.messages FOR INSERT
  WITH CHECK (true);

-- Écriture / Modification / Suppression réservées à l'administrateur authentifié
CREATE POLICY "Admin gère les produits"
  ON public.products FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin lit et gère les commandes"
  ON public.orders FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin lit et gère les messages"
  ON public.messages FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin gère les CV amis"
  ON public.friends_cv FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admin gère les promotions"
  ON public.promotions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- INSTRUCTIONS POUR SUPABASE STORAGE (BUCKET : product-images)
-- ============================================================================
-- 1. Dans le menu gauche de Supabase, allez dans "Storage".
-- 2. Cliquez sur "New bucket".
-- 3. Nommez le bucket exactement : product-images
-- 4. Cochez "Public bucket" (pour que les images et CV soient visibles sur le site).
-- 5. Dans Storage > Policies, ajoutez une politique sur "product-images" :
--    - SELECT : autorisé pour tout le monde (public).
--    - INSERT / UPDATE / DELETE : autorisé uniquement pour le rôle "authenticated".
