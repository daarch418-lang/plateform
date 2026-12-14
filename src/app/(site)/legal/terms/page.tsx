import { getProfile } from "@/lib/settings";
import { PageHero } from "@/components/ui/PageHero";

export const metadata = { title: "Terms of Service" };

export default async function Terms() {
  const p = await getProfile();
  const who = p.legalName || p.brandName;
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms of Service" />
      <article className="container-site py-16 max-w-3xl prose-site">
        <p><b>Template notice for the company:</b> replace this page with terms prepared by counsel, including your standard trading conditions, limits of liability for carriage and storage, and claims procedures.</p>
        <p>These terms govern use of the {who} website and customer portal. Services are provided under the quotation, booking confirmation, bill of lading or storage agreement that applies to each shipment or storage arrangement.</p>
        <p>Quotations are valid until the date shown and are subject to space, equipment and carrier confirmation. Prices are in US dollars.</p>
        <p>Tracking information reflects milestones recorded by our operations team and carriers. Estimated delivery dates are estimates, not guarantees.</p>
        <p>You are responsible for keeping your account credentials confidential and for enabling multi-factor authentication where offered.</p>
      </article>
    </>
  );
}
