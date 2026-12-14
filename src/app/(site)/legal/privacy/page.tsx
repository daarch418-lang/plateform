import { getProfile } from "@/lib/settings";
import { PageHero } from "@/components/ui/PageHero";

export const metadata = { title: "Privacy Policy" };

export default async function Privacy() {
  const p = await getProfile();
  const who = p.legalName || p.brandName;
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" />
      <article className="container-site py-16 max-w-3xl prose-site">
        <p><b>Template notice for the company:</b> review this policy with counsel before launch and keep it consistent with your actual data practices and applicable US state privacy laws (for example, CCPA/CPRA where applicable).</p>
        <p>{who} collects the information you give us — such as your name, company, email, phone number, addresses, shipment details and documents — to quote, book, move, store and invoice your goods and to communicate with you.</p>
        <p>We record technical information needed to secure our service, including the IP address seen by our servers, browser type, and sign-in activity. Security records are kept to detect and investigate misuse and may be shared with our hosting provider or law enforcement where legally required.</p>
        <p>We share data with carriers, customs brokers, payment processors and service providers only as needed to perform the services you request. We do not sell personal information.</p>
        <p>Payment card details are entered directly with our payment processor and are never stored on our servers.</p>
        <p>You may request access to, correction of, or deletion of your personal information, subject to records we are legally required to keep. Contact us{p.email ? ` at ${p.email}` : ""}.</p>
      </article>
    </>
  );
}
