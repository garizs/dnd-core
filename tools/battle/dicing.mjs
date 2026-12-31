// Повторимая случайность и случайный прицел: ими ходят случайные бои и свободные сцены.
export function dicing(seed) {
  // Линейный конгруэнтный генератор, одинаковый на всех платформах.
  let n = seed >>> 0;
  const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const pick = a => a[Math.floor(random() * a.length)];
  function shuffle(a) {
    const out = [...a];
    for (let i = out.length - 1; i > 0; --i) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  return { random, pick, shuffle };
}

export function target(w, card, { pick, random }) {
  const c = { ...card.command }, a = card.aim;
  const actor = w.state.actors[c.actor];
  if (["target", "object"].includes(a.kind)) {
    if (!a.targets?.length) return;
    const n = (a.min ?? 1) + Math.floor(random() * (1 + Math.min(a.max ?? 1, a.repeat ? Infinity : a.targets.length) - (a.min ?? 1)));
    c.targets = [];
    while (c.targets.length < n) {
      const t = pick(a.targets.filter(id => a.repeat || !c.targets.includes(id)));
      if (!t) return;
      c.targets.push(t);
    }
  }
  const point = () => pick(Object.values(w.state.actors).filter(t => !t.dead && t.id !== actor.id &&
    (a.range === undefined || w.map.distance(actor.position, t.position) <= a.range)))?.position ?? actor.position;
  if (a.kind === "area" && !a.fromSelf || a.kind === "point" && !a.free) c.point = point();
  if (a.direction) c.direction = point();
  if (a.spare) c.spare = [];
  return c;
}

