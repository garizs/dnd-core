import {
  IconAlertTriangle, IconArrowRight, IconArrowUpRight, IconArrowsHorizontal, IconBackpack, IconBackspace,
  IconBook, IconCheck, IconChevronDown, IconChevronRight, IconChevronUp, IconClock,
  IconCloudCheck, IconCoffee, IconDeviceDesktop, IconDeviceMobileRotated, IconDice5,
  IconDotsVertical, IconDownload, IconEye, IconEyeOff, IconFileCheck, IconFocus2, IconHandStop, IconHeart, IconHistory, IconHourglass,
  IconInfoCircle, IconLeaf, IconLock, IconMathSymbols, IconMedal, IconMoodSearch, IconMoon, IconNotes, IconPalette, IconPlus, IconScale,
  IconSearch, IconShield, IconShieldCheck, IconSparkles, IconSum, IconSun, IconSword, IconSwords,
  IconArrowUp, IconArrowsExchange, IconChevronsRight, IconCopy, IconInfinity, IconMinus, IconPencil,
  IconUser, IconUserCircle, IconWalk, IconWind, IconX,
} from "@tabler/icons-react";
import {
  Languages, Scale, ScrollText, Search, Shield, Swords, Wrench, X,
} from "lucide-react";
import { Shape, type ShapeId } from "./Shape.js";
import { systemGlyphs, systemIcons, type SystemGlyphId, type SystemSymbolId } from "./symbols.js";

export { symbolText, type SystemSymbolId, type SystemGlyphId } from "./symbols.js";

// Named imports keep both icon packages tree-shakeable. The registry is exhaustive.
const components = {
  IconAlertTriangle, IconArrowRight, IconArrowUpRight, IconArrowsHorizontal, IconBackpack, IconBackspace,
  IconBook, IconCheck, IconChevronDown, IconChevronRight, IconChevronUp, IconClock,
  IconCloudCheck, IconCoffee, IconDeviceDesktop, IconDeviceMobileRotated, IconDice5,
  IconDotsVertical, IconDownload, IconEye, IconEyeOff, IconFileCheck, IconFocus2, IconHandStop, IconHeart, IconHistory, IconHourglass,
  IconInfoCircle, IconLeaf, IconLock, IconMathSymbols, IconMedal, IconMoodSearch, IconMoon, IconNotes, IconPalette, IconPlus, IconScale,
  IconSearch, IconShield, IconShieldCheck, IconSparkles, IconSum, IconSun, IconSword, IconSwords,
  IconUser, IconUserCircle, IconWalk, IconWind, IconX, Languages, Scale, ScrollText, Search,
  Shield, Swords, Wrench, X,
} satisfies Record<(typeof systemIcons)[keyof typeof systemIcons]["component"], unknown>;

/** A letter sits differently in every font, so the signs which stand alone are drawn too. The letters stay for prose, see symbolText. */
const drawn: Record<SystemGlyphId, ShapeId | typeof IconX> = {
  "system:close": "no", "system:remove": "no", "system:fixed": "yes", "system:advantage": "bonus", "system:disadvantage": "down",
  "system:download": IconDownload, "system:menu-text": IconDotsVertical, "system:level-up": IconArrowUp, "system:edit": IconPencil,
  "system:duplicate": IconCopy, "system:swap": IconArrowsExchange, "system:more": IconChevronRight, "system:next-turn": IconChevronsRight,
  "system:fold": IconChevronDown, "system:increase": IconPlus, "system:decrease": IconMinus, "system:unlimited": IconInfinity,
};

type SymbolProps = { id: SystemSymbolId; size?: number; stroke?: number };

/** Decorative. The containing control supplies its own accessible name, pressed
 * state and inherited colour. A textual marker inherits font size as well. */
export function SystemSymbol({ id, size, stroke }: SymbolProps) {
  if (Object.hasOwn(systemGlyphs, id)) {
    const Sign = drawn[id as SystemGlyphId];
    return <span aria-hidden="true" className="ui-sign" data-system-symbol={id} style={size ? { fontSize: size } : undefined}>
      {typeof Sign === "string" ? <Shape id={Sign}/> : <Sign className="ui-shape" data-icon="" size="1em" stroke={stroke ?? 2.4} focusable="false"/>}
    </span>;
  }
  if (!Object.hasOwn(systemIcons, id)) return null;
  const icon = systemIcons[id as keyof typeof systemIcons];
  if (icon.source === "lucide") {
    const Icon = components[icon.component];
    return <Icon data-system-symbol={id} aria-hidden="true" focusable="false" size={size} strokeWidth={stroke}/>;
  }
  const Icon = components[icon.component];
  return <Icon data-system-symbol={id} aria-hidden="true" focusable="false" size={size} stroke={stroke}/>;
}
