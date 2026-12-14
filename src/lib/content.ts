import type { ShippingMethod } from "@prisma/client";
import type { IconName } from "@/components/ui/Icons";

export type Service = {
  slug: string;
  icon: IconName;
  title: string;
  short: string;
  method: ShippingMethod;
  image: string;
  intro: string;
  points: string[];
  process: { title: string; text: string }[];
  suited: string[];
};

const IMG = "/media/img";

export const SERVICES: Service[] = [
  {
    slug: "sea-freight",
    icon: "ship",
    title: "International Sea Freight",
    short: "FCL and LCL ocean freight across major global trade lanes.",
    method: "SEA",
    image: `${IMG}/ship-colorful.jpg`,
    intro: "Cost-effective ocean transport for large and bulk cargo. We book space with ocean carriers, coordinate drayage to and from the terminal, and manage the documentation that moves with your container.",
    points: ["Full container load (20′, 40′, 40′ HC)", "Less-than-container consolidation", "Port-to-port or door-to-door", "Bill of lading and cargo documentation", "Coordination with terminal and drayage partners"],
    process: [
      { title: "Quotation", text: "Share origin, destination, cargo and ready date. We return a written quotation with what is and is not included." },
      { title: "Booking", text: "Space is booked with the carrier and a pickup is scheduled for the container or loose cargo." },
      { title: "Departure", text: "Cargo is received at the terminal, loaded and departs. Milestones are posted as they occur." },
      { title: "Arrival & delivery", text: "Customs coordination at destination, then final-mile delivery or pickup." },
    ],
    suited: ["Manufacturers and importers", "Bulk and palletised goods", "Non-urgent, cost-sensitive cargo"],
  },
  {
    slug: "air-freight",
    icon: "plane",
    title: "Air Freight",
    short: "Time-critical cargo moved on scheduled air services.",
    method: "AIR",
    image: `${IMG}/air-hold.jpg`,
    intro: "When transit time matters, air freight moves cargo in days rather than weeks. We arrange airline capacity, airport handling and documentation, and keep you informed at every handover.",
    points: ["Airport-to-airport and door-to-door", "Consolidated and direct shipments", "Air waybill preparation", "Dangerous goods screening (where permitted)", "Coordinated pickup and delivery"],
    process: [
      { title: "Quotation", text: "Chargeable weight is calculated from actual and volumetric weight." },
      { title: "Tender", text: "Cargo is collected and tendered to the airline or its handling agent." },
      { title: "Flight", text: "Departure and arrival milestones are recorded against your tracking reference." },
      { title: "Clearance & delivery", text: "Import clearance is coordinated and cargo is delivered to the consignee." },
    ],
    suited: ["Urgent replenishment", "High-value, low-volume goods", "Perishable or time-sensitive cargo"],
  },
  {
    slug: "road-transportation",
    icon: "truck",
    title: "Road Transportation",
    short: "Full truckload and LTL across the continental United States.",
    method: "ROAD",
    image: `${IMG}/truck-highway.jpg`,
    intro: "Domestic and cross-border trucking for palletised and loose cargo, from single pallets to dedicated trailers.",
    points: ["Full truckload (FTL)", "Less-than-truckload (LTL)", "Port and rail drayage", "Liftgate and inside delivery on request", "Appointment scheduling"],
    process: [
      { title: "Quote", text: "Lane, weight, pallet count and accessorials determine the rate." },
      { title: "Dispatch", text: "A carrier is assigned and pickup is confirmed." },
      { title: "Transit", text: "Pickup and delivery milestones are posted to your tracking page." },
      { title: "Proof of delivery", text: "Signed POD is uploaded to your account." },
    ],
    suited: ["Domestic distribution", "Port drayage", "Retail and e-commerce replenishment"],
  },
  {
    slug: "express-shipping",
    icon: "express",
    title: "Express Shipping",
    short: "Priority handling for urgent parcels and small freight.",
    method: "EXPRESS",
    image: `${IMG}/truck-desert.jpg`,
    intro: "A priority service for documents, samples and small consignments that need the fastest available routing.",
    points: ["Same-day collection where available", "Priority routing", "Documents and small parcels", "Delivery confirmation"],
    process: [
      { title: "Request", text: "Book online or through your account manager." },
      { title: "Collection", text: "Priority pickup from your address." },
      { title: "Routing", text: "Fastest available air or ground routing." },
      { title: "Delivery", text: "Confirmation posted to your account." },
    ],
    suited: ["Contracts and legal documents", "Product samples", "Spare parts"],
  },
  {
    slug: "freight-forwarding",
    icon: "forwarding",
    title: "Freight Forwarding",
    short: "One partner coordinating every leg of a multimodal move.",
    method: "SEA",
    image: `${IMG}/port-ship-cranes.jpg`,
    intro: "We act on your behalf to plan and coordinate multimodal shipments — choosing carriers, consolidating cargo and managing the paperwork between legs.",
    points: ["Multimodal routing (sea, air, road)", "Carrier selection and booking", "Consolidation", "Shipment documentation", "Single point of contact"],
    process: [
      { title: "Plan", text: "We design a route around cost, transit time and cargo needs." },
      { title: "Book", text: "Each leg is booked and confirmed." },
      { title: "Coordinate", text: "Handovers between carriers are managed and recorded." },
      { title: "Deliver", text: "Final delivery with full documentation in your account." },
    ],
    suited: ["Importers and exporters", "Project and multi-leg cargo", "Businesses without an in-house logistics team"],
  },
  {
    slug: "customs-clearance",
    icon: "customs",
    title: "Customs Clearance",
    short: "Documentation and coordination for import and export clearance.",
    method: "SEA",
    image: `${IMG}/containers-overhead.jpg`,
    intro: "We prepare and coordinate the documents required for import and export clearance and work with licensed customs brokers where a filing must be made by a licensed broker.",
    points: ["Commercial invoice and packing list review", "HS classification support", "Coordination with licensed customs brokers", "Duty and tax estimates", "Holds and examinations follow-up"],
    process: [
      { title: "Documents", text: "Upload commercial documents to your account." },
      { title: "Review", text: "We check completeness and flag issues before arrival." },
      { title: "Filing", text: "Entry is filed via a licensed broker." },
      { title: "Release", text: "Release is confirmed and delivery proceeds." },
    ],
    suited: ["First-time importers", "Regulated goods", "Time-sensitive arrivals"],
  },
  {
    slug: "door-to-door",
    icon: "doorToDoor",
    title: "Door-to-Door Delivery",
    short: "Collection at origin through to delivery at the consignee.",
    method: "ROAD",
    image: `${IMG}/trucks-golden.jpg`,
    intro: "A single booking covering pickup, main transport, clearance coordination and final delivery.",
    points: ["Pickup at shipper's premises", "Main-leg transport by sea, air or road", "Clearance coordination", "Final-mile delivery and POD"],
    process: [
      { title: "Book", text: "One booking, one reference." },
      { title: "Collect", text: "Cargo is collected at origin." },
      { title: "Move", text: "Main transport and handovers are tracked." },
      { title: "Deliver", text: "Delivered and signed for at destination." },
    ],
    suited: ["SMEs shipping internationally", "Relocations of business assets", "Trade show freight"],
  },
  {
    slug: "commercial-cargo",
    icon: "container",
    title: "Commercial Cargo",
    short: "Palletised, crated and oversized commercial freight.",
    method: "SEA",
    image: `${IMG}/terminal.jpg`,
    intro: "Handling for commercial consignments that need careful packing, securing and handling plans.",
    points: ["Palletised and crated cargo", "Out-of-gauge planning", "Cargo securing guidance", "Handling instructions on documents"],
    process: [
      { title: "Survey", text: "We review dimensions, weight and handling needs." },
      { title: "Plan", text: "Equipment and route are selected." },
      { title: "Move", text: "Cargo is moved and milestones recorded." },
      { title: "Deliver", text: "Delivery with handling instructions observed." },
    ],
    suited: ["Machinery and equipment", "Construction materials", "Industrial supplies"],
  },
  {
    slug: "international-distribution",
    icon: "distribution",
    title: "International Distribution",
    short: "Storage, pick-and-pack and onward distribution.",
    method: "ROAD",
    image: `${IMG}/warehouse-aisle.jpg`,
    intro: "Combine storage with outbound distribution: receive stock, hold it in inventory, and ship orders onward as they are needed.",
    points: ["Inbound receiving", "Inventory records in your portal", "Order picking and dispatch", "Onward domestic and international shipping"],
    process: [
      { title: "Receive", text: "Inbound cargo is checked in against your records." },
      { title: "Store", text: "Stock is placed in a recorded location." },
      { title: "Release", text: "Orders are released on your instruction." },
      { title: "Ship", text: "Onward shipments are booked and tracked." },
    ],
    suited: ["Importers distributing nationally", "E-commerce brands", "Seasonal inventory"],
  },
];

export const serviceBySlug = (slug: string) => SERVICES.find((s) => s.slug === slug);

export const VAULT_SERVICES: { icon: IconName; title: string; text: string }[] = [
  { icon: "warehouse", title: "Secure Cargo Storage", text: "Short- and long-term storage for cargo awaiting onward shipment or collection." },
  { icon: "inventory", title: "Commercial Inventory Storage", text: "Palletised and racked storage with inventory records visible in your account." },
  { icon: "document", title: "Document Vault", text: "Storage of original commercial and legal documents, with logged retrieval." },
  { icon: "vault", title: "High-Value Goods Storage", text: "Segregated storage for high-value items with access by appointment only." },
  { icon: "scan", title: "Inventory Management", text: "Intake, location and release recorded against every item." },
  { icon: "access", title: "Authorized Access", text: "Visits by named, pre-approved persons only, requested and approved through the portal." },
];
