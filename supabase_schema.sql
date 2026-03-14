-- Tablas para SmartOrder AI MVP v2

-- 1. Tabla de Faltantes
CREATE TABLE IF NOT EXISTS shortages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabla de Proveedores
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT,
    website TEXT,
    instagram TEXT,
    contact_person TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabla de Ítems de Proveedores (Catálogo)
CREATE TABLE IF NOT EXISTS supplier_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL DEFAULT 0,
    unit TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Tabla de Pedidos (Historial)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    total NUMERIC NOT NULL DEFAULT 0,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS (Row Level Security) - Opcional para MVP público
-- Por defecto, Supabase bloquea todo si RLS está activo sin políticas.
-- Estas políticas permiten acceso público total para el MVP.

ALTER TABLE shortages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Access" ON shortages FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Access" ON suppliers FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE supplier_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Access" ON supplier_items FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Access" ON orders FOR ALL USING (true) WITH CHECK (true);
