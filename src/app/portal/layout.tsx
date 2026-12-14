import { requireCustomer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/settings";
import { DashShell } from "@/components/dash/DashShell";
import { logout } from "@/app/(auth)/actions";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, customer } = await requireCustomer();
  const [p, unread, openTickets] = await Promise.all([
    getProfile(),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.supportTicket.count({ where: { customerId: customer.id, status: "PENDING_CUSTOMER" } }),
  ]);
  const nav = [
    { href: "/portal", label: "Overview" },
    { href: "/portal/shipments", label: "Shipments", group: "Shipping" },
    { href: "/portal/bookings", label: "Bookings", group: "Shipping" },
    { href: "/portal/quotes", label: "Quotations", group: "Shipping" },
    { href: "/portal/vault", label: "Vault storage", group: "Storage" },
    { href: "/portal/invoices", label: "Invoices", group: "Account" },
    { href: "/portal/documents", label: "Documents", group: "Account" },
    { href: "/portal/support", label: "Support", group: "Account", badge: openTickets },
    { href: "/portal/profile", label: "Profile", group: "Account" },
  ];
  return (
    <DashShell brand={p.brandName} area="Client portal" nav={nav} userName={user.name} roleLabel={`Account ${customer.accountNumber}`} unread={unread} notificationsHref="/portal/notifications" logoutAction={logout}>
      {children}
    </DashShell>
  );
}
