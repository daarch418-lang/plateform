import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle } from "@/components/dash/ui";
import { AccessForm } from "./Form";
export default async function Access() {
  const { customer } = await requireCustomer();
  const items = await db.vaultInventory.findMany({ where: { customerId: customer.id, status: "IN_STORAGE" }, select: { id: true, reference: true, description: true } });
  return (<><PageTitle title="Request authorized access" sub="Visits to the vault are by approved appointment only." /><div className="max-w-3xl"><AccessForm items={items.map((i) => ({ id: i.id, label: `${i.reference} — ${i.description}` }))} /></div></>);
}
