import { PageTitle } from "@/components/dash/ui";
import { ReserveForm } from "./Form";
import { requireCustomer } from "@/lib/auth";
export default async function Reserve() {
  await requireCustomer();
  return (<><PageTitle title="Request storage" sub="Our vault team reviews each request and confirms location, terms and pricing." /><div className="max-w-3xl"><ReserveForm /></div></>);
}
