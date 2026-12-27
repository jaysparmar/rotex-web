-- These models were in schema.prisma without a migration. IF NOT EXISTS keeps this
-- safe on databases that already got the tables through `prisma db push`.
CREATE TABLE IF NOT EXISTS "FormConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'forms',
    "data" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "ProductTypeConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'product-types',
    "data" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "SeoPage" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "data" JSONB NOT NULL,
    "updatedAt" DATETIME NOT NULL
);
