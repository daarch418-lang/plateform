import { PageTitle } from "@/components/dash/ui";
import { TicketForm } from "./Form";
import { requireCustomer } from "@/lib/auth";
export default async function NewTicket({ searchParams }: { searchParams: Promise<{ subject?: string; category?: string }> }) {
  await requireCustomer();
  const sp = await searchParams;
  return (<><PageTitle title="New support request" /><div className="max-w-3xl"><TicketForm subject={sp.subject?.slice(0, 200)} category={sp.category} /></div></>);
}
