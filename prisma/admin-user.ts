// Admin user management CLI (no UI by design).
//
//   npm run admin:user -- list
//   npm run admin:user -- perms
//   npm run admin:user -- create --email a@x.com --password secret [--name "A"] [--role COMPANY_ADMIN] [--companies slug-a,slug-b] [--perm products,categories,media]
//   npm run admin:user -- set-role --email a@x.com --role SUPERADMIN|COMPANY_ADMIN
//   npm run admin:user -- set-companies --email a@x.com --companies slug-a,slug-b   (empty value clears)
//   npm run admin:user -- grant  --email a@x.com --perm home,industries
//   npm run admin:user -- revoke --email a@x.com --perm home
//   npm run admin:user -- reset-password --email a@x.com --password newsecret
//   npm run admin:user -- delete --email a@x.com
//
// Changes take effect on the user's next request; no re-login needed.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { parseArgs } from "node:util";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import {
  DEFAULT_COMPANY_ADMIN_PERMISSIONS,
  PERMISSIONS,
  ROLES,
  isPermission,
  parsePermissions,
  type Permission,
  type Role,
} from "../src/lib/permissions";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL!.replace(/^file:/, ""),
});
const prisma = new PrismaClient({ adapter });

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    email: { type: "string" },
    password: { type: "string" },
    name: { type: "string" },
    role: { type: "string" },
    companies: { type: "string" },
    perm: { type: "string" },
  },
});

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function need<K extends keyof typeof values>(key: K): string {
  const v = values[key];
  if (typeof v !== "string" || !v.trim()) fail(`--${key} is required`);
  return v.trim();
}

function list(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseRole(raw: string): Role {
  const upper = raw.toUpperCase();
  if (!(ROLES as readonly string[]).includes(upper)) fail(`--role must be one of ${ROLES.join(", ")}`);
  return upper as Role;
}

function parsePerms(raw: string | undefined): Permission[] {
  const keys = list(raw);
  const bad = keys.filter((k) => !isPermission(k));
  if (bad.length) fail(`unknown permission(s): ${bad.join(", ")}. Run "perms" to list valid keys.`);
  return keys as Permission[];
}

async function companyIdsFromSlugs(slugs: string[]): Promise<string[]> {
  if (!slugs.length) return [];
  const companies = await prisma.company.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
  const missing = slugs.filter((s) => !companies.some((c) => c.slug === s));
  if (missing.length) {
    const all = await prisma.company.findMany({ select: { slug: true }, orderBy: { slug: "asc" } });
    fail(`unknown company slug(s): ${missing.join(", ")}. Available: ${all.map((c) => c.slug).join(", ") || "(none)"}`);
  }
  return companies.map((c) => c.id);
}

async function findUser(email: string) {
  const user = await prisma.adminUser.findUnique({ where: { email } });
  if (!user) fail(`no admin user with email ${email}`);
  return user;
}

async function printUsers(where?: { email: string }) {
  const users = await prisma.adminUser.findMany({
    where,
    orderBy: { createdAt: "asc" },
    include: { companies: { include: { company: { select: { slug: true } } } } },
  });
  if (!users.length) return console.log("No admin users.");
  for (const u of users) {
    const isSuper = u.role === "SUPERADMIN";
    console.log(`${u.email}${u.name ? ` (${u.name})` : ""}`);
    console.log(`  role:        ${u.role}`);
    console.log(`  companies:   ${isSuper ? "all" : u.companies.map((c) => c.company.slug).join(", ") || "(none)"}`);
    console.log(`  permissions: ${isSuper ? "all" : parsePermissions(u.permissions).join(", ") || "(none)"}`);
  }
}

async function main() {
  const command = positionals[0];

  switch (command) {
    case "list":
      return printUsers();

    case "perms":
      for (const p of PERMISSIONS) console.log(`${p.key.padEnd(22)} ${p.group.padEnd(8)} ${p.label}`);
      return;

    case "create": {
      const email = need("email");
      const password = need("password");
      const role = values.role ? parseRole(values.role) : "COMPANY_ADMIN";
      const perms = values.perm !== undefined ? parsePerms(values.perm) : DEFAULT_COMPANY_ADMIN_PERMISSIONS;
      const companyIds = await companyIdsFromSlugs(list(values.companies));
      if (await prisma.adminUser.findUnique({ where: { email } })) fail(`${email} already exists`);
      if (role === "COMPANY_ADMIN" && !companyIds.length) {
        console.warn("Warning: company admin created without --companies; they will see no products or categories.");
      }
      await prisma.adminUser.create({
        data: {
          email,
          password: await bcrypt.hash(password, 10),
          name: values.name ?? null,
          role,
          permissions: JSON.stringify(perms),
          companies: { create: companyIds.map((companyId) => ({ companyId })) },
        },
      });
      return printUsers({ email });
    }

    case "set-role": {
      const email = need("email");
      const role = parseRole(need("role"));
      const user = await findUser(email);
      if (user.role === "SUPERADMIN" && role !== "SUPERADMIN") {
        const supers = await prisma.adminUser.count({ where: { role: "SUPERADMIN" } });
        if (supers <= 1) fail("refusing to demote the last superadmin");
      }
      await prisma.adminUser.update({ where: { email }, data: { role } });
      return printUsers({ email });
    }

    case "set-companies": {
      const email = need("email");
      const user = await findUser(email);
      const companyIds = await companyIdsFromSlugs(list(values.companies));
      await prisma.$transaction([
        prisma.adminUserCompany.deleteMany({ where: { adminUserId: user.id } }),
        prisma.adminUserCompany.createMany({ data: companyIds.map((companyId) => ({ adminUserId: user.id, companyId })) }),
      ]);
      return printUsers({ email });
    }

    case "grant":
    case "revoke": {
      const email = need("email");
      const user = await findUser(email);
      const keys = parsePerms(need("perm"));
      const current = new Set(parsePermissions(user.permissions));
      for (const k of keys) {
        if (command === "grant") current.add(k);
        else current.delete(k);
      }
      await prisma.adminUser.update({ where: { email }, data: { permissions: JSON.stringify([...current]) } });
      if (user.role === "SUPERADMIN") console.log("Note: superadmins have every permission regardless.");
      return printUsers({ email });
    }

    case "reset-password": {
      const email = need("email");
      const password = need("password");
      await findUser(email);
      await prisma.adminUser.update({ where: { email }, data: { password: await bcrypt.hash(password, 10) } });
      console.log(`Password updated for ${email}`);
      return;
    }

    case "delete": {
      const email = need("email");
      const user = await findUser(email);
      if (user.role === "SUPERADMIN") {
        const supers = await prisma.adminUser.count({ where: { role: "SUPERADMIN" } });
        if (supers <= 1) fail("refusing to delete the last superadmin");
      }
      await prisma.adminUser.delete({ where: { email } });
      console.log(`Deleted ${email}`);
      return;
    }

    default:
      console.log(
        "Usage: npm run admin:user -- <list|perms|create|set-role|set-companies|grant|revoke|reset-password|delete> [options]\nSee prisma/admin-user.ts for details.",
      );
      if (command) process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
