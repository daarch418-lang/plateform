/**
 * Brand icon set, backed by Phosphor Icons (https://phosphoricons.com, MIT licence) — a professionally
 * drawn, consistent family. The app refers to icons by these semantic names so the underlying
 * family can be changed in one place.
 *
 * `accent` (default true) renders Phosphor's duotone weight; `accent={false}` renders the regular weight.
 * The SSR entry works in both server and client components.
 */
import type { SVGProps } from "react";
// One module per icon (not the 9,000-icon barrel) keeps compile time and bundles small.
import { AirplaneTilt } from "@phosphor-icons/react/dist/ssr/AirplaneTilt";
import { Bell } from "@phosphor-icons/react/dist/ssr/Bell";
import { Boat } from "@phosphor-icons/react/dist/ssr/Boat";
import { Calculator } from "@phosphor-icons/react/dist/ssr/Calculator";
import { Calendar } from "@phosphor-icons/react/dist/ssr/Calendar";
import { CalendarCheck } from "@phosphor-icons/react/dist/ssr/CalendarCheck";
import { ChartLineUp } from "@phosphor-icons/react/dist/ssr/ChartLineUp";
import { ClipboardText } from "@phosphor-icons/react/dist/ssr/ClipboardText";
import { Clock } from "@phosphor-icons/react/dist/ssr/Clock";
import { CraneTower } from "@phosphor-icons/react/dist/ssr/CraneTower";
import { Envelope } from "@phosphor-icons/react/dist/ssr/Envelope";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";
import { FilmSlate } from "@phosphor-icons/react/dist/ssr/FilmSlate";
import { FlagCheckered } from "@phosphor-icons/react/dist/ssr/FlagCheckered";
import { Gear } from "@phosphor-icons/react/dist/ssr/Gear";
import { GlobeHemisphereWest } from "@phosphor-icons/react/dist/ssr/GlobeHemisphereWest";
import { Headset } from "@phosphor-icons/react/dist/ssr/Headset";
import { House } from "@phosphor-icons/react/dist/ssr/House";
import { HouseLine } from "@phosphor-icons/react/dist/ssr/HouseLine";
import { Key } from "@phosphor-icons/react/dist/ssr/Key";
import { Lightning } from "@phosphor-icons/react/dist/ssr/Lightning";
import { ListChecks } from "@phosphor-icons/react/dist/ssr/ListChecks";
import { Lock } from "@phosphor-icons/react/dist/ssr/Lock";
import { MapPin } from "@phosphor-icons/react/dist/ssr/MapPin";
import { Megaphone } from "@phosphor-icons/react/dist/ssr/Megaphone";
import { Path } from "@phosphor-icons/react/dist/ssr/Path";
import { Phone } from "@phosphor-icons/react/dist/ssr/Phone";
import { Receipt } from "@phosphor-icons/react/dist/ssr/Receipt";
import { Scan } from "@phosphor-icons/react/dist/ssr/Scan";
import { SealCheck } from "@phosphor-icons/react/dist/ssr/SealCheck";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { ShippingContainer } from "@phosphor-icons/react/dist/ssr/ShippingContainer";
import { Stack } from "@phosphor-icons/react/dist/ssr/Stack";
import { TreeStructure } from "@phosphor-icons/react/dist/ssr/TreeStructure";
import { TruckTrailer } from "@phosphor-icons/react/dist/ssr/TruckTrailer";
import { User } from "@phosphor-icons/react/dist/ssr/User";
import { UsersThree } from "@phosphor-icons/react/dist/ssr/UsersThree";
import { Vault } from "@phosphor-icons/react/dist/ssr/Vault";
import { Warehouse } from "@phosphor-icons/react/dist/ssr/Warehouse";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

const ICONS = {
  ship: Boat,
  plane: AirplaneTilt,
  truck: TruckTrailer,
  express: Lightning,
  forwarding: Path,
  customs: SealCheck,
  doorToDoor: HouseLine,
  container: ShippingContainer,
  distribution: TreeStructure,
  vault: Vault,
  warehouse: Warehouse,
  document: FileText,
  access: Key,
  inventory: Stack,
  shield: ShieldCheck,
  clock: Clock,
  globe: GlobeHemisphereWest,
  milestones: ListChecks,
  crane: CraneTower,
  pin: MapPin,
  flag: FlagCheckered,
  phone: Phone,
  mail: Envelope,
  chart: ChartLineUp,
  user: User,
  users: UsersThree,
  bell: Bell,
  support: Headset,
  invoice: Receipt,
  booking: CalendarCheck,
  quote: Calculator,
  home: House,
  settings: Gear,
  log: ClipboardText,
  media: FilmSlate,
  megaphone: Megaphone,
  lock: Lock,
  calendar: Calendar,
  scan: Scan,
} satisfies Record<string, PhosphorIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 28, accent = true, ...rest }: { name: IconName; size?: number; accent?: boolean } & Omit<SVGProps<SVGSVGElement>, "name" | "ref">) {
  const Glyph = ICONS[name];
  return <Glyph size={size} weight={accent ? "duotone" : "regular"} aria-hidden="true" focusable="false" {...rest} />;
}
