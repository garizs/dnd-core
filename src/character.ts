export const abilities = ["str", "dex", "con", "int", "wis", "cha"] as const;
export type Ability = typeof abilities[number];

// PHB 2014 pp. 13, 15, 173. Progression is based on total character level.
export const abilityModifier = (score: number) => Math.floor((score - 10) / 2);
export const proficiencyBonus = (level: number) => Math.ceil(Math.max(1, level) / 4) + 1;

// PHB 2014 pp. 290–292. A grapple stops movement without breaking concentration.
const disabling = ["incapacitated", "paralyzed", "petrified", "stunned", "unconscious"] as const;
type Conditions = Partial<Record<typeof disabling[number], boolean>>;
export const incapacitates = (id: string) => disabling.some(k => k === id);
export const incapacitated = (effects?: Conditions) => disabling.some(k => !!effects?.[k]);
export const speedAfterExhaustion = (speed: number, level = 0) =>
  level >= 5 ? 0 : level >= 2 ? Math.floor(speed / 2) : speed;

// PHB 2014 pp. 196–198 / SRD 5.1 pp. 96–98. One hit, one health transition.
export interface Health { current: number; max: number; temp: number }
export interface DeathSaves { ok: number; fail: number; stable?: boolean }
export const stable = (s: DeathSaves) => s.fail < 3 && (!!s.stable || s.ok >= 3);

export function loseHealth(hp: Health, amount: number): Health {
  const absorbed = Math.min(hp.temp, amount);
  return { ...hp, temp: hp.temp - absorbed, current: Math.max(0, hp.current - (amount - absorbed)) };
}

/** Call on a damaging hit that leaves the hero at zero, using HP before the hit. */
export function savesAfterDamage(hp: Health, previous: DeathSaves | undefined, amount: number, critical = false): DeathSaves {
  const atZero = hp.current === 0;
  const instant = (atZero ? amount : amount - hp.temp - hp.current) >= hp.max;
  const old = atZero && previous && !stable(previous) ? previous : { ok: 0, fail: 0 };
  return { ok: old.ok, fail: instant ? 3 : Math.min(3, old.fail + (atZero ? critical ? 2 : 1 : 0)) };
}

export function deathSave(previous: DeathSaves | undefined, face: number, total = face) {
  if (previous && (stable(previous) || previous.fail >= 3)) return;
  if (face === 20) return { current: 1, saves: undefined };
  const success = face !== 1 && total >= 10;
  const ok = (previous?.ok ?? 0) + Number(success);
  const fail = Math.min(3, (previous?.fail ?? 0) + (face === 1 ? 2 : Number(!success)));
  return { current: 0, saves: ok >= 3 ? { ok: 0, fail: 0, stable: true } : { ok, fail } };
}

// PHB 2014 p. 291. The first level affects only ability checks.
export const exhaustionDisadvantage = (kind: "attack" | "save" | "check", level = 0) =>
  level >= (kind === "check" ? 1 : 3);
