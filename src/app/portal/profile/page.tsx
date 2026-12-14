import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { PageTitle } from "@/components/dash/ui";
import { ProfileForm } from "./Form";

export default async function Profile() {
  const { user, customer: c } = await requireCustomer();
  return (
    <>
      <PageTitle title="Profile" sub={`Account ${c.accountNumber}`} actions={<Link href="/account/security" className="btn-outline-dark btn-sm">Password &amp; security</Link>} />
      <div className="max-w-3xl"><ProfileForm p={{ name: user.name, email: user.email, phone: user.phone ?? "", companyName: c.companyName ?? "", addressLine1: c.addressLine1 ?? "", addressLine2: c.addressLine2 ?? "", city: c.city ?? "", state: c.state ?? "", postalCode: c.postalCode ?? "", country: c.country }} /></div>
    </>
  );
}
