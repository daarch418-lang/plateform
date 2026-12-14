import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle } from "@/components/dash/ui";
import { BookingForm } from "./BookingForm";

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  const { customer } = await requireCustomer();
  const qid = (await searchParams).quote;
  const q = qid ? await db.quotation.findFirst({ where: { id: qid, customerId: customer.id, status: "ACCEPTED", booking: null } }) : null;
  return (
    <>
      <PageTitle title="Book a shipment" sub="Our team confirms each booking and assigns a tracking reference." />
      <div className="max-w-3xl">
        <BookingForm quote={q ? { id: q.id, reference: q.reference, method: q.method, origin: `${q.originCity}, ${q.originCountry}`, destination: `${q.destinationCity}, ${q.destinationCountry}`, cargo: q.cargoDescription, weight: q.weightLbs?.toString() } : null} />
      </div>
    </>
  );
}
