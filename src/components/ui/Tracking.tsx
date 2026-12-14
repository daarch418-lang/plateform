import type { ShipmentStatus, ShippingMethod } from "@prisma/client";
import { STATUS_LABEL, TRACKING_FLOW, METHOD_LABEL, date, dateTime } from "@/lib/format";

type Ev = { id: string; status: ShipmentStatus; location: string; description: string; occurredAt: Date };
type Sh = {
  trackingRef: string; method: ShippingMethod; status: ShipmentStatus;
  originCity: string; originCountry: string; destinationCity: string; destinationCountry: string;
  cargoDescription?: string; bookingDate: Date; estimatedDelivery: Date | null; deliveredAt: Date | null;
};

/** Progress derived ONLY from the shipment's recorded status — no estimated positions. */
export function ShipmentProgress({ s }: { s: Sh }) {
  const idx = TRACKING_FLOW.indexOf(s.status);
  const pct = idx < 0 ? 0 : (idx / (TRACKING_FLOW.length - 1)) * 100;
  return (
    <div className="bg-ink text-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Tracking reference</p>
          <p className="mt-1 text-[26px] font-semibold tracking-tight">{s.trackingRef}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Current status</p>
          <p className="mt-1 text-[26px] font-semibold tracking-tight text-brand-yellow">{STATUS_LABEL[s.status]}</p>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div><p className="text-[20px] font-medium">{s.originCity}</p><p className="text-[12px] text-white/50">{s.originCountry}</p></div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">{METHOD_LABEL[s.method]}</span>
        <div className="text-right"><p className="text-[20px] font-medium">{s.destinationCity}</p><p className="text-[12px] text-white/50">{s.destinationCountry}</p></div>
      </div>
      {idx >= 0 ? (
        <div className="mt-6">
          <div className="relative h-1 bg-white/15"><div className="absolute inset-y-0 left-0 bg-brand-yellow transition-all" style={{ width: `${pct}%` }} /></div>
          <ol className="mt-4 hidden md:grid grid-cols-9 gap-2">
            {TRACKING_FLOW.map((st, i) => (
              <li key={st} className={`text-[10px] font-semibold uppercase leading-tight tracking-[0.04em] ${i <= idx ? "text-white" : "text-white/30"}`}>{STATUS_LABEL[st]}</li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="mt-6 border-l-4 border-brand-yellow pl-4 text-[14px] text-white/80">This shipment is {STATUS_LABEL[s.status].toLowerCase()}. Please contact support for details.</p>
      )}
      <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-6 sm:grid-cols-3 text-[13px]">
        <div><dt className="text-white/50">Booked</dt><dd className="mt-1 font-semibold">{date(s.bookingDate)}</dd></div>
        <div><dt className="text-white/50">{s.deliveredAt ? "Delivered" : "Estimated delivery"}</dt><dd className="mt-1 font-semibold">{date(s.deliveredAt ?? s.estimatedDelivery)}</dd></div>
        {s.cargoDescription && <div className="col-span-2 sm:col-span-1"><dt className="text-white/50">Cargo</dt><dd className="mt-1 font-semibold">{s.cargoDescription}</dd></div>}
      </dl>
    </div>
  );
}

export function EventTimeline({ events }: { events: Ev[] }) {
  if (!events.length) return <p className="text-[14px] text-mute">No milestones have been recorded yet. Updates appear here as soon as our operations team posts them.</p>;
  return (
    <ol className="relative border-l border-ink/15 ml-1.5">
      {events.map((e, i) => (
        <li key={e.id} className="relative pl-8 pb-8 last:pb-0">
          <span className={`absolute -left-[7px] top-1 h-3 w-3 ${i === 0 ? "bg-brand-yellow ring-4 ring-brand-yellow/30" : "bg-ink"}`} />
          <p className="text-[15px] font-semibold">{STATUS_LABEL[e.status]}</p>
          <p className="mt-0.5 text-[13px] text-mute">{dateTime(e.occurredAt)} · {e.location}</p>
          {e.description && <p className="mt-2 text-[14px] text-ink/75">{e.description}</p>}
        </li>
      ))}
    </ol>
  );
}
