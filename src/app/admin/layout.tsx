import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/settings";
import { can, ROLES, type Permission } from "@/lib/rbac";
import { DashShell, type NavItem } from "@/components/dash/DashShell";
import { directUploadsEnabled } from "@/lib/storage";
import { logout } from "@/app/(auth)/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireStaff();
  const [p, unread, newQuotes, newBookings, openTickets, pendingAccess, highEvents] = await Promise.all([
    getProfile(),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.quotation.count({ where: { status: "NEW" } }),
    db.booking.count({ where: { status: "REQUESTED" } }),
    db.supportTicket.count({ where: { status: "OPEN" } }),
    db.accessRequest.count({ where: { status: "REQUESTED" } }),
    db.securityEvent.count({ where: { severity: { in: ["HIGH", "CRITICAL"] }, ack: null } }),
  ]);
  const all: (NavItem & { perm?: Permission })[] = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/shipments", label: "Shipments", group: "Operations", perm: "shipments.view" },
    { href: "/admin/bookings", label: "Bookings", group: "Operations", perm: "bookings.manage", badge: newBookings },
    { href: "/admin/quotes", label: "Quotations", group: "Operations", perm: "quotes.manage", badge: newQuotes },
    { href: "/admin/customers", label: "Customers", group: "Operations", perm: "customers.view" },
    { href: "/admin/vault", label: "Vault inventory", group: "Vault", perm: "vault.view" },
    { href: "/admin/vault/reservations", label: "Reservations", group: "Vault", perm: "vault.manage" },
    { href: "/admin/vault/access", label: "Access requests", group: "Vault", perm: "vault.manage", badge: pendingAccess },
    { href: "/admin/invoices", label: "Invoices", group: "Finance", perm: "invoices.view" },
    { href: "/admin/reports", label: "Reports & export", group: "Finance", perm: "reports.export" },
    { href: "/admin/support", label: "Support", group: "Service", perm: "support.manage", badge: openTickets },
    { href: "/admin/content", label: "Website content", group: "Content", perm: "content.manage" },
    { href: "/admin/media", label: "Videos & media", group: "Content", perm: "content.manage" },
    { href: "/admin/announcements", label: "Announcements", group: "Content", perm: "content.manage" },
    { href: "/admin/employees", label: "Employees", group: "Administration", perm: "employees.manage" },
    { href: "/admin/security", label: "Security events", group: "Administration", perm: "security.view", badge: highEvents },
    { href: "/admin/audit", label: "Audit log", group: "Administration", perm: "security.view" },
  ];
  const nav = all.filter((n) => !n.perm || can(user.role, n.perm)).map((n) => ({ href: n.href, label: n.label, group: n.group, badge: n.badge }));
  return (
    <DashShell brand={p.brandName} area="Administration" nav={nav} userName={user.name} roleLabel={ROLES[user.role].name} unread={unread} notificationsHref="/admin/notifications" logoutAction={logout}>
      {directUploadsEnabled() && <meta name="direct-uploads" content="1" />}
      {children}
    </DashShell>
  );
}
