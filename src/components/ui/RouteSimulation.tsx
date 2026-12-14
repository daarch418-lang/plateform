"use client";

/**
 * Shipment journey — an animated walkthrough of how cargo moves through each milestone of a
 * typical shipment on each mode. It is not tied to any customer's shipment; real tracking pages
 * use only milestones posted by staff.
 */
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon, type IconName } from "./Icons";

const IMG = "/media/img";

type Vehicle = "truck" | "ship" | "plane";
type Pt = [number, number];
type Leg = { vehicle: Vehicle; to: number; points: Pt[] };
type Label = "t" | "b" | "l" | "r";
type Stop = { x: number; y: number; name: string; place: string; status: string; day: string; note: string; icon: IconName; image: string; label: Label };
type Lane = { key: string; label: string; icon: IconName; summary: string; transit: string; transitImage: string; ocean?: string; stops: Stop[]; legs: Leg[] };

function arc(a: Pt, b: Pt, lift: number, n = 40): Pt[] {
  const c: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t ** 2 * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t ** 2 * b[1]];
  });
}
const line = (a: Pt, b: Pt): Pt[] => [a, b];

const SEA: Lane = (() => {
  const s: Stop[] = [
    { x: 70, y: 270, name: "Supplier warehouse", place: "Shenzhen, CN", status: "Cargo Collected", day: "Day 1", note: "Container loaded and sealed at the supplier; seal number recorded.", icon: "warehouse", image: `${IMG}/warehouse-forklift.jpg`, label: "t" },
    { x: 210, y: 270, name: "Origin port", place: "Yantian Terminal", status: "Processing", day: "Day 3", note: "Export documents lodged; container gated in and loaded on the vessel.", icon: "crane", image: `${IMG}/port-cranes.jpg`, label: "b" },
    { x: 740, y: 270, name: "US port of entry", place: "Port of Los Angeles, CA", status: "Arrived at Destination", day: "Day 19", note: "Vessel berths; container discharged to the terminal yard.", icon: "container", image: `${IMG}/port-ship-cranes.jpg`, label: "b" },
    { x: 830, y: 190, name: "US Customs (CBP)", place: "Entry filed by licensed broker", status: "Customs Processing", day: "Day 20", note: "Entry reviewed and released; duties settled.", icon: "customs", image: `${IMG}/containers-overhead.jpg`, label: "l" },
    { x: 930, y: 110, name: "Consignee", place: "Chicago, IL", status: "Delivered", day: "Day 24", note: "Delivered by truck and signed for. Proof of delivery uploaded.", icon: "flag", image: `${IMG}/truck-highway.jpg`, label: "t" },
  ];
  const P = (i: number): Pt => [s[i].x, s[i].y];
  return {
    key: "sea", label: "Ocean freight", icon: "ship", summary: "Shenzhen → Los Angeles → Chicago", transit: "24 days door to door", transitImage: `${IMG}/ship-sea.jpg`, ocean: "PACIFIC OCEAN",
    stops: s,
    legs: [
      { vehicle: "truck", to: 1, points: line(P(0), P(1)) },
      { vehicle: "ship", to: 2, points: arc(P(1), P(2), 150) },
      { vehicle: "truck", to: 3, points: line(P(2), P(3)) },
      { vehicle: "truck", to: 4, points: line(P(3), P(4)) },
    ],
  };
})();

const AIR: Lane = (() => {
  const s: Stop[] = [
    { x: 70, y: 280, name: "Shipper", place: "Frankfurt, DE", status: "Cargo Collected", day: "Day 1 · 09:00", note: "Pallets collected and labeled with the air waybill number.", icon: "inventory", image: `${IMG}/warehouse-forklift.jpg`, label: "t" },
    { x: 200, y: 280, name: "Origin airport", place: "FRA cargo terminal", status: "Processing", day: "Day 1 · 18:00", note: "Security screening, build-up onto ULD, manifested to the flight.", icon: "scan", image: `${IMG}/air-hold.jpg`, label: "b" },
    { x: 760, y: 280, name: "Destination airport", place: "JFK, New York", status: "Arrived at Destination", day: "Day 2 · 07:30", note: "Flight lands; cargo checked in at the airline warehouse.", icon: "plane", image: `${IMG}/warehouse-aisle.jpg`, label: "b" },
    { x: 845, y: 200, name: "US Customs (CBP)", place: "JFK", status: "Customs Processing", day: "Day 2 · 13:00", note: "Entry cleared; cargo released for collection.", icon: "customs", image: `${IMG}/terminal.jpg`, label: "l" },
    { x: 930, y: 120, name: "Consignee", place: "Newark, NJ", status: "Delivered", day: "Day 3 · 10:15", note: "Delivered and signed for.", icon: "flag", image: `${IMG}/trucks-golden.jpg`, label: "t" },
  ];
  const P = (i: number): Pt => [s[i].x, s[i].y];
  return {
    key: "air", label: "Air freight", icon: "plane", summary: "Frankfurt → New York JFK → Newark", transit: "3 days door to door", transitImage: `${IMG}/air-hold.jpg`, ocean: "NORTH ATLANTIC",
    stops: s,
    legs: [
      { vehicle: "truck", to: 1, points: line(P(0), P(1)) },
      { vehicle: "plane", to: 2, points: arc(P(1), P(2), 210) },
      { vehicle: "truck", to: 3, points: line(P(2), P(3)) },
      { vehicle: "truck", to: 4, points: line(P(3), P(4)) },
    ],
  };
})();

const ROAD: Lane = (() => {
  const s: Stop[] = [
    { x: 80, y: 260, name: "Shipper", place: "Dallas, TX", status: "Cargo Collected", day: "Day 1 · 08:00", note: "26 pallets loaded on a 53′ dry van; bill of lading signed.", icon: "warehouse", image: `${IMG}/warehouse-forklift.jpg`, label: "b" },
    { x: 380, y: 200, name: "Cross-dock", place: "Memphis, TN", status: "In Transit", day: "Day 1 · 20:00", note: "Driver change and seal check at the cross-dock.", icon: "inventory", image: `${IMG}/warehouse-aisle.jpg`, label: "t" },
    { x: 650, y: 230, name: "Linehaul", place: "I-40 / I-75", status: "In Transit", day: "Day 2 · 06:00", note: "Truck continues on linehaul toward destination.", icon: "truck", image: `${IMG}/truck-desert.jpg`, label: "b" },
    { x: 820, y: 160, name: "Final mile", place: "Atlanta, GA metro", status: "Out for Delivery", day: "Day 2 · 11:00", note: "Delivery appointment confirmed with the consignee.", icon: "doorToDoor", image: `${IMG}/trucks-golden.jpg`, label: "b" },
    { x: 930, y: 100, name: "Consignee", place: "Atlanta, GA", status: "Delivered", day: "Day 2 · 14:20", note: "Unloaded, counted and signed for.", icon: "flag", image: `${IMG}/truck-highway.jpg`, label: "t" },
  ];
  const P = (i: number): Pt => [s[i].x, s[i].y];
  return {
    key: "road", label: "Road freight", icon: "truck", summary: "Dallas → Memphis → Atlanta", transit: "2 days door to door", transitImage: `${IMG}/truck-desert.jpg`,
    stops: s,
    legs: s.slice(1).map((_, i) => ({ vehicle: "truck" as Vehicle, to: i + 1, points: line(P(i), P(i + 1)) })),
  };
})();

const LANES = [SEA, AIR, ROAD];

function segLength(pts: Pt[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}
function pointAt(pts: Pt[], t: number): { p: Pt; angle: number } {
  const total = segLength(pts);
  let target = t * total;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (target <= d || i === pts.length - 1) {
      const f = d ? Math.min(1, target / d) : 0;
      return { p: [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f], angle: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI };
    }
    target -= d;
  }
  return { p: pts[pts.length - 1], angle: 0 };
}

function VehicleGlyph({ v }: { v: Vehicle }) {
  if (v === "ship")
    return (
      <g>
        <path d="M-22 2 L22 2 L16 12 L-18 12 Z" fill="#111" />
        {[-16, -9, -2, 5].map((x, i) => <rect key={x} x={x} y={-6} width={6} height={8} fill={["#F5D329", "#fff", "#F5D329", "#858585"][i]} stroke="#111" strokeWidth={0.6} />)}
        <rect x={12} y={-10} width={6} height={12} fill="#fff" stroke="#111" strokeWidth={0.8} />
      </g>
    );
  if (v === "plane")
    return <path d="M-20 0 L14 -2 L22 0 L14 2 Z M-2 -1 L-10 -16 L-5 -16 L8 -1 Z M-2 1 L-10 16 L-5 16 L8 1 Z M-18 0 L-22 -7 L-19 -7 L-13 -1 Z M-18 0 L-22 7 L-19 7 L-13 1Z" fill="#111" stroke="#F5D329" strokeWidth={0.8} />;
  return (
    <g>
      <rect x={-20} y={-9} width={26} height={14} fill="#F5D329" stroke="#111" strokeWidth={1} />
      <path d="M6 -5 L14 -5 L19 0 L19 5 L6 5 Z" fill="#111" />
      <circle cx={-13} cy={7} r={3} fill="#111" /><circle cx={-5} cy={7} r={3} fill="#111" /><circle cx={13} cy={7} r={3} fill="#111" />
    </g>
  );
}

const DURATION_MS = 16000;

export function RouteSimulation({ compact = false }: { compact?: boolean }) {
  const [laneKey, setLaneKey] = useState("sea");
  const lane = LANES.find((l) => l.key === laneKey)!;
  const [progress, setProgress] = useState(0); // 0..1 over the whole lane
  const [playing, setPlaying] = useState(true);
  const raf = useRef<number>(0);
  const last = useRef<number | null>(null);
  const holdUntil = useRef(0);

  const lengths = useMemo(() => lane.legs.map((l) => segLength(l.points)), [lane]);
  const total = lengths.reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setPlaying(false); setProgress(1); }
  }, []);

  useEffect(() => { setProgress(0); last.current = null; holdUntil.current = 0; }, [laneKey]);

  useEffect(() => {
    if (!playing) { last.current = null; return; }
    const tick = (now: number) => {
      if (last.current == null) last.current = now;
      const dt = now - last.current;
      last.current = now;
      if (now >= holdUntil.current) {
        setProgress((p) => {
          const n = p + dt / DURATION_MS;
          if (n >= 1) { holdUntil.current = now + 2500; return 1; }
          return n;
        });
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  // Loop after the hold at the end.
  useEffect(() => {
    if (progress >= 1 && playing) {
      const t = setTimeout(() => { setProgress(0); }, 2500);
      return () => clearTimeout(t);
    }
  }, [progress, playing]);

  // Locate current leg.
  let dist = progress * total, legIdx = 0;
  while (legIdx < lengths.length - 1 && dist > lengths[legIdx]) { dist -= lengths[legIdx]; legIdx++; }
  const leg = lane.legs[legIdx];
  const { p, angle } = pointAt(leg.points, lengths[legIdx] ? Math.min(1, dist / lengths[legIdx]) : 0);
  const reached = progress >= 1 ? lane.stops.length - 1 : legIdx; // index of last stop passed
  const current = lane.stops[reached];
  const moving = progress < 1 && progress > 0;
  const statusNow = moving && leg.vehicle !== "truck" ? "In Transit" : moving && reached === 0 ? "Cargo Collected" : current.status;
  const flip = Math.abs(angle) > 90;

  const stageImage = moving && leg.vehicle !== "truck" ? lane.transitImage : current.image;
  const stageTitle = moving && leg.vehicle !== "truck" ? (leg.vehicle === "ship" ? "On board the vessel" : "On board the flight") : current.name;

  const labelPos = (s: Stop) => {
    switch (s.label) {
      case "b": return { x: s.x, y1: s.y + 40, y2: s.y + 57, anchor: "middle" as const };
      case "l": return { x: s.x - 30, y1: s.y - 2, y2: s.y + 15, anchor: "end" as const };
      case "r": return { x: s.x + 30, y1: s.y - 2, y2: s.y + 15, anchor: "start" as const };
      default: return { x: s.x, y1: s.y - 44, y2: s.y - 27, anchor: "middle" as const };
    }
  };

  return (
    <div className="bg-ink text-white">
      <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping bg-brand-yellow opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 bg-brand-yellow" /></span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">Shipment journey · {lane.label} · {lane.transit}</span>
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Transport mode">
          {LANES.map((l) => (
            <button key={l.key} role="tab" aria-selected={l.key === laneKey} onClick={() => { setLaneKey(l.key); setPlaying(true); }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors ${l.key === laneKey ? "bg-brand-yellow text-ink" : "bg-white/5 text-white/70 hover:bg-white/10"}`}>
              <Icon name={l.icon} size={18} accent={false} />{l.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid ${compact ? "" : "lg:grid-cols-12"}`}>
        <div className={`${compact ? "" : "lg:col-span-8"} relative flex flex-col`}>
          <div className="relative lg:flex-1 lg:min-h-[300px]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1.2px)", backgroundSize: "25px 25px" }}>
          <svg viewBox="0 0 1000 360" preserveAspectRatio="xMidYMid meet" className="block h-auto w-full lg:absolute lg:inset-0 lg:h-full" role="img" aria-label={`Animated ${lane.label.toLowerCase()} journey: ${lane.summary}`}>
            {lane.ocean && <text x="480" y="340" fill="rgba(255,255,255,0.18)" fontSize="13" letterSpacing="6" textAnchor="middle">{lane.ocean}</text>}
            {/* route */}
            {lane.legs.map((l, i) => {
              const d = l.points.map((pt, j) => `${j ? "L" : "M"}${pt[0]},${pt[1]}`).join(" ");
              const done = i < legIdx || progress >= 1;
              return (
                <g key={i}>
                  <path d={d} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} strokeDasharray={l.vehicle === "truck" ? "0" : "6 7"} />
                  {(done || i === legIdx) && (
                    <path d={d} fill="none" stroke="#F5D329" strokeWidth={2.5} pathLength={1}
                      strokeDasharray="1" strokeDashoffset={done ? 0 : 1 - (lengths[i] ? Math.min(1, dist / lengths[i]) : 0)} />
                  )}
                </g>
              );
            })}
            {/* stops */}
            {lane.stops.map((s, i) => {
              const hit = i <= reached;
              const lp = labelPos(s);
              return (
                <g key={s.name}>
                  <rect x={s.x - 18} y={s.y - 18} width={36} height={36} fill={hit ? "#F5D329" : "#111"} stroke={hit ? "#F5D329" : "rgba(255,255,255,0.35)"} strokeWidth={1.5} />
                  <Icon name={s.icon} x={s.x - 12} y={s.y - 12} size={24} accent={false} style={{ color: hit ? "#111" : "rgba(255,255,255,0.75)" }} />
                  <text x={lp.x} y={lp.y1} fill={hit ? "#fff" : "rgba(255,255,255,0.5)"} fontSize="13" fontWeight={600} textAnchor={lp.anchor}>{s.name}</text>
                  <text x={lp.x} y={lp.y2} fill="rgba(255,255,255,0.4)" fontSize="11" textAnchor={lp.anchor}>{s.place}</text>
                </g>
              );
            })}
            {/* vehicle */}
            <g transform={`translate(${p[0]},${p[1] - (leg.vehicle === "truck" ? 0 : 2)}) rotate(${flip ? angle + 180 : angle}) scale(${flip ? -1.25 : 1.25},1.25)`} style={{ transition: "none" }}>
              <VehicleGlyph v={leg.vehicle} />
            </g>
          </svg>
          </div>
          <div className="h-1 bg-white/10"><div className="h-full bg-brand-yellow" style={{ width: `${progress * 100}%` }} /></div>
          {!compact && (
            <ol className="grid grid-cols-5 gap-px bg-white/10 border-t border-white/10">
              {lane.stops.map((s, i) => {
                const hit = i <= reached, now = i === reached;
                return (
                  <li key={s.name} className="relative bg-ink">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image src={s.image} alt="" fill sizes="(max-width:1024px) 20vw, 13vw" className={`object-cover transition duration-700 ${hit ? "" : "grayscale opacity-35"}`} />
                      {now && <span className="absolute inset-x-0 top-0 h-1 bg-brand-yellow" />}
                    </div>
                    <div className="flex items-center gap-2 px-2.5 py-2.5 sm:px-3">
                      <Icon name={s.icon} size={18} accent={hit} className={hit ? "text-white shrink-0" : "text-white/35 shrink-0"} />
                      <span className={`hidden sm:block truncate text-[11px] font-semibold uppercase tracking-[0.06em] ${hit ? "text-white" : "text-white/35"}`}>{s.status}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {!compact && (
          <div className="lg:col-span-4 border-t border-white/10 lg:border-t-0 lg:border-l flex flex-col">
            <div className="relative aspect-[16/9] overflow-hidden bg-white/5">
              <AnimatePresence initial={false}>
                <motion.div key={stageImage} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
                  <Image src={stageImage} alt="" fill sizes="(max-width:1024px) 100vw, 30vw" className="object-cover" />
                </motion.div>
              </AnimatePresence>
              <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
              <span className="absolute left-4 bottom-3 right-4 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em]">
                <Icon name={moving && leg.vehicle !== "truck" ? (leg.vehicle === "ship" ? "ship" : "plane") : current.icon} size={18} />{stageTitle}
              </span>
            </div>
            <div className="p-5 sm:p-7 flex flex-1 flex-col">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">{lane.summary}</p>
              <AnimatePresence mode="wait">
                <motion.div key={statusNow + reached} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="mt-3">
                  <p className="text-[26px] font-medium leading-tight tracking-tight text-brand-yellow">{statusNow}</p>
                  <p className="mt-2 text-[14px] text-white/60">{moving && leg.vehicle !== "truck" ? `On board ${leg.vehicle === "ship" ? "the vessel" : "the flight"} to ${lane.stops[leg.to].place}` : current.note}</p>
                </motion.div>
              </AnimatePresence>
              <ol className="mt-5 space-y-2.5 text-[13px]">
                {lane.stops.map((s, i) => (
                  <li key={s.name} className={`flex items-center gap-3 ${i <= reached ? "text-white" : "text-white/30"}`}>
                    <Icon name={s.icon} size={18} accent={i <= reached} />
                    <span className="w-[78px] shrink-0 text-white/40">{s.day}</span>
                    <span>{s.status} — {s.place}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-auto pt-6 flex gap-2">
                <button onClick={() => setPlaying((v) => !v)} className="btn-outline btn-sm text-white">{playing ? "Pause" : "Play"}</button>
                <button onClick={() => { setProgress(0); setPlaying(true); }} className="btn-outline btn-sm text-white">Replay</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
