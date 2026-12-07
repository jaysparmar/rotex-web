-- AlterTable: roles + granted permissions on admin users
ALTER TABLE "AdminUser" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'COMPANY_ADMIN';
ALTER TABLE "AdminUser" ADD COLUMN "permissions" TEXT NOT NULL DEFAULT '["products","categories","media"]';

-- Existing admins keep full access.
UPDATE "AdminUser" SET "role" = 'SUPERADMIN';

-- CreateTable
CREATE TABLE "AdminUserCompany" (
    "adminUserId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,

    PRIMARY KEY ("adminUserId", "companyId"),
    CONSTRAINT "AdminUserCompany_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AdminUserCompany_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AdminUserCompany_companyId_idx" ON "AdminUserCompany"("companyId");
