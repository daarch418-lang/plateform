import type { RoleKey } from "@prisma/client";

export const PERMISSIONS = {
  "customers.view": "View customer accounts",
  "customers.manage": "Create, edit and disable customer accounts",
  "shipments.view": "View all shipments",
  "shipments.manage": "Create and edit shipments, assign tracking references",
  "tracking.update": "Post tracking milestones and update shipment status",
  "quotes.manage": "Review and respond to quotation requests",
  "bookings.manage": "Confirm and manage bookings",
  "invoices.view": "View invoices and payments",
  "invoices.manage": "Create, issue and void invoices",
  "vault.view": "View vault locations and inventory",
  "vault.manage": "Manage vault inventory, reservations and access requests",
  "documents.manage": "Upload and manage shipping and storage documents",
  "support.manage": "Handle support tickets and contact enquiries",
  "content.manage": "Edit website content, media, videos and announcements",
  "analytics.view": "View operational analytics",
  "reports.export": "Export business reports",
  "employees.manage": "Invite and manage employee accounts and roles",
  "security.view": "View security events and audit logs",
  "settings.manage": "Change company settings",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLES: Record<RoleKey, { name: string; description: string; permissions: Permission[] }> = {
  SUPER_ADMIN: { name: "Super Administrator", description: "Full control of the platform", permissions: ALL },
  OPERATIONS_MANAGER: {
    name: "Operations Manager",
    description: "Oversees shipping, vault and customer operations",
    permissions: [
      "customers.view", "customers.manage", "shipments.view", "shipments.manage", "tracking.update",
      "quotes.manage", "bookings.manage", "invoices.view", "vault.view", "vault.manage",
      "documents.manage", "support.manage", "analytics.view", "reports.export",
    ],
  },
  SHIPPING_OFFICER: {
    name: "Shipping Officer",
    description: "Manages shipments, bookings and tracking milestones",
    permissions: ["customers.view", "shipments.view", "shipments.manage", "tracking.update", "quotes.manage", "bookings.manage", "documents.manage"],
  },
  VAULT_MANAGER: {
    name: "Vault Manager",
    description: "Manages vault locations, inventory and access",
    permissions: ["customers.view", "vault.view", "vault.manage", "documents.manage"],
  },
  CUSTOMER_SUPPORT: {
    name: "Customer Support",
    description: "Handles customer enquiries and tickets",
    permissions: ["customers.view", "shipments.view", "vault.view", "support.manage"],
  },
  FINANCE_OFFICER: {
    name: "Finance Officer",
    description: "Manages invoices, payments and financial reports",
    permissions: ["customers.view", "shipments.view", "invoices.view", "invoices.manage", "quotes.manage", "reports.export", "analytics.view"],
  },
  CUSTOMER: { name: "Customer", description: "Customer portal access to own records only", permissions: [] },
};

export const STAFF_ROLES: RoleKey[] = (Object.keys(ROLES) as RoleKey[]).filter((r) => r !== "CUSTOMER");

export function can(role: RoleKey | undefined | null, perm: Permission): boolean {
  if (!role) return false;
  return ROLES[role].permissions.includes(perm);
}

export const isStaff = (role: RoleKey | undefined | null) => !!role && role !== "CUSTOMER";
