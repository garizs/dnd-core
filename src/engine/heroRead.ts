import type { Sheet } from "../derive.js";
import type { Ability } from "../catalog.js";
import { me } from "../skills/kit/index.js";
import { impositions } from "./impose.js";
import { conditions, skills, stats } from "../skills/kit/index.js";
import { heroSpellLimit } from "../progression.js";
import { ref } from "./book.js";
import { ability, seed } from "./frame.js";
import { roll } from "./checks.js";
import { loudArmor, matchesStat, mods, untrainedArmor } from "./sources.js";
import { isImmune, span } from "./life.js";
import { rollBonus } from "./value.js";
import type { Signal } from "./frame.js";
import type { Run } from "./runtime.js";

const readers = new WeakMap<Sheet, { r: Run; id: string }>();
export function bindSheet(sheet: Sheet, r: Run, id: string) {
  readers.set(sheet, { r, id });
  return sheet;
}
type Context = { sheet: Sheet; kind: "check" | "attack" | "save"; ability?: Ability; skillId?: string; initiative?: boolean; purpose?: string };

/** PHB 173, 175. Всегда учитываем преимущества один раз и отмечаем обе
 * стороны отмены. Значение проверки и пассивное число уже пришли из value. */
export function checkSources(ctx: Context) {
  const view = readers.get(ctx.sheet), adv: string[] = [], dis: string[] = [];
  const a = ability(ctx.ability);
  if (!view) return { adv, dis, dice: [] };
  const { r, id } = view;
  if (a?.id === "dex" || a?.id === "str") for (const gear of untrainedArmor(r,r.actor(id))) dis.push(gear.name);
  const what = Object.values(skills).find(s => s.id === ctx.skillId) ?? a;
  const stat = ctx.initiative ? stats.initiative : ctx.purpose === "death" ? stats.death
    : ctx.kind === "check" ? what ? stats.check(what) : stats.checks
    : ctx.kind === "save" ? a ? stats.save(a) : stats.saves : stats.attack;
  const check = roll(ctx.kind === "check" ? "ability" : ctx.kind, stat, id, 0, { ability: a });
  const signal: Signal = { key: "", actor: id, victim: id, at: ctx.initiative ? "initiative" : ctx.kind, check };
  for (const gear of loudArmor(r, r.actor(id), stat, signal)) dis.push(gear.name);
  for (const { mod, f } of mods(r, id, "adv", signal, id, stat)) {
    if (!matchesStat(f, mod.what, stat)) continue;
    (mod.mode === "advantage" ? adv : dis).push(f.entry?.name ?? f.part?.name ?? stat.name);
  }
  return { adv, dis, dice: rollBonus(r,stat,id,signal).dice };
}
export function passiveCheck(sheet: Sheet, skillId: keyof Sheet["passive"], advantage: boolean, disadvantage: boolean) {
  const { adv, dis } = checkSources({ sheet, kind: "check", skillId, ability: sheet.skills[skillId]!.ability });
  const up = advantage || adv.length > 0, down = disadvantage || dis.length > 0;
  const change = 5 * (Number(up) - Number(down) - Number(!!adv.length) + Number(!!dis.length));
  const base = sheet.passive[skillId];
  const result = !change ? base : { value: base.value + change, parts: [...base.parts, {
    label: change > 0 ? "Преимущество" : "Помеха", value: change }] };
  return { result, reasons: [...adv, ...dis], cancelled: up && down };
}
export function protectedFrom(sheet: Sheet, key: string) {
  const state = Object.values(conditions).find(s => s.id === key), view = readers.get(sheet);
  return state && view && isImmune(view.r, view.id, state) ? "Невосприимчивость" : undefined;
}

/** Наложение, которое уже разрешено за пределами личного листа. Показываем
 * эффекты с собственным сроком и без ещё не принятых решений заклинателя. */
export function receivedChoices(sheet: Sheet) {
  const view = readers.get(sheet);
  if (!view) return [];
  const { r, id } = view, frame = seed(r, id);
  return r.book.entries.flatMap(spell => {
    if (spell.kind !== "spell" || spell.level > heroSpellLimit) return [];
    const specs = impositions(spell);
    return specs.flatMap(({ main, select, part, steps }, index) => {
      // Другой заклинатель сохраняет свою часть эффекта и концентрацию.
      // Лист принимает только наложение цели и его оставшийся срок.
      const time = main.lasts?.t === "spell" ? steps.find(s=>s.to===me && s.lasts?.t !== "spell")?.lasts : main.lasts;
      if (!time || part.at?.a === "role" && part.at.who === me) return [];
      const term = time.t === "concentration" ? time.upTo : time;
      if (!("n" in term && typeof term.n === "number" || term.t === "turn" || term.t === "bySlot" || term.t === "rest" || term.t === "forever")) return [];
      const expiry = span({ ...frame, slot:spell.level }, term);
      const options = select ? select.from : [undefined];
      return options.map(option => {
        const choices = select && option ? { [ref(select)]:[ref(option)] } : undefined;
        const name = [spell.name, specs.length > 1 && part.name, option?.name].filter(Boolean).join(" · ");
        const key = [ref(spell), ref(main.what), index, option?.id].join("/");
        return { key, name, art:ref(spell), op:{ op:"apply" as const, ref:ref(main.what), choices, expiry, slot:spell.level } };
      });
    });
  }).sort((a,b) => a.name.localeCompare(b.name, "ru"));
}
