import type { ShipmentStatus, ShippingMethod } from "@prisma/client";

const TZ = "America/New_York";

export const money = (cents: number | null | undefined, currency = "USD") =>
  cents == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

export const date = (d: Date | string | null | undefined) =>
  d ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: TZ }).format(new Date(d)) : "—";

export const dateTime = (d: Date | string | null | undefined) =>
  d
    ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ, timeZoneName: "short" }).format(new Date(d))
    : "—";

export const lbs = (v: unknown) => (v == null ? "—" : `${Number(v).toLocaleString("en-US")} lb`);

export const TRACKING_FLOW: ShipmentStatus[] = [
  "BOOKING_RECEIVED",
  "SHIPMENT_CONFIRMED",
  "CARGO_COLLECTED",
  "PROCESSING",
  "IN_TRANSIT",
  "CUSTOMS_PROCESSING",
  "ARRIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const STATUS_LABEL: Record<ShipmentStatus, string> = {
  BOOKING_RECEIVED: "Booking Received",
  SHIPMENT_CONFIRMED: "Shipment Confirmed",
  CARGO_COLLECTED: "Cargo Collected",
  PROCESSING: "Processing",
  IN_TRANSIT: "In Transit",
  CUSTOMS_PROCESSING: "Customs Processing",
  ARRIVED_AT_DESTINATION: "Arrived at Destination",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  ON_HOLD: "On Hold",
  CANCELLED: "Cancelled",
};

export const METHOD_LABEL: Record<ShippingMethod, string> = {
  SEA: "Sea Freight",
  AIR: "Air Freight",
  ROAD: "Road Transport",
  EXPRESS: "Express",
};

export const humanize = (s: string) => s.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const US_STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
