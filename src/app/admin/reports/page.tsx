import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel } from "@/components/dash/ui";

const REPORTS = [
  { key: "shipments", title: "Shipments", text: "All shipments with route, mode, status and dates.", perm: "shipments.view" },
  { key: "invoices", title: "Invoices & payments", text: "Invoice register with totals, status and payment dates.", perm: "invoices.view" },
  { key: "quotes", title: "Quotations", text: "Quotation requests, amounts and outcomes.", perm: "quotes.manage" },
  { key: "vault", title: "Vault inventory", text: "Items in storage with location and intake dates.", perm: "vault.view" },
  { key: "customers", title: "Customers", text: "Customer accounts (business contact details only).", perm: "customers.view" },
] as const;

export default async function Reports() {
  const { user } = await requireStaff("reports.export");
  return (
    <>
      <PageTitle title="Reports & export" sub="CSV exports for permitted business reporting. Each export is recorded in the audit log." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {REPORTS.filter((r) => can(user.role, r.perm)).map((r) => (
          <Panel key={r.key} title={r.title}>
            <p className="text-[14px] text-ink/70">{r.text}</p>
            <form action="/api/admin/export" method="get" className="mt-4 flex flex-wrap items-end gap-2 text-[12px]">
              <input type="hidden" name="type" value={r.key} />
              <label>From<input type="date" name="from" className="input h-9" /></label>
              <label>To<input type="date" name="to" className="input h-9" /></label>
              <button className="btn-dark btn-sm h-9">Download CSV</button>
            </form>
          </Panel>
        ))}
      </div>
      {user.role === "SUPER_ADMIN" && (
        <Panel title="Full company data export" className="mt-6">
          <p className="text-[14px] text-ink/70">For a complete export of all company data (including documents), use the database backup procedure in <code>docs/BACKUP_AND_RECOVERY.md</code>. Full exports are performed by the Super Administrator on the hosting environment, not through the browser.</p>
        </Panel>
      )}
    </>
  );
}
