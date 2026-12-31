// Числа из блока SRD: что в карточке напечатано, то и берётся. Из них tools/creatures.mjs строит записи существ.
const sizes = "Tiny|Small|Medium|Large|Huge|Gargantuan";
/** Первый безусловный бросок или число урона. Нет его — пусто: сеть, паутина. */
const damageOf = hit => { const [, flat, dice] = hit.match(/^(\d+)(?: \((\d+d\d+(?: ?[+−–-] ?\d+)?)\))? [a-z]+ damage/) ?? []; return dice ? dice.replace(/ /g, "").replace(/[−–]/, "-") : flat ?? ""; };
export function blockOf(id, { english, page, source }) {
  // Варианты идут после самого блока. Скорости и чувства других обликов стоят в скобках.
  const all = source.split("\n"), variant = all.findIndex(l => l.startsWith("Variant")), lines = variant < 0 ? all : all.slice(0, variant), head = lines[1].match(new RegExp(`^(${sizes}) (swarm of Tiny beasts|[a-z]+)`)), find = re => { const found = source.match(re); if (!found) throw new Error(`${id}: в блоке нет ${re}`); return found; };
  const speeds = Object.fromEntries([...find(/^Speed (.*)$/m)[1].replace(/\([^)]*\)/g, "").matchAll(/(?:(fly|climb|swim|burrow) )?(\d+) ft\./g)].map(v => [v[1] ?? "walk", +v[2]]).filter(([k], i, all) => all.findIndex(v => v[0] === k) === i));
  const stats = [...find(/^STR DEX CON INT WIS CHA (.*)$/m)[1].matchAll(/(\d+) \([+−-]?\d+\)/g)].map(v => +v[1]);
  const attacks = lines.filter(l => l.includes("Attack:") && /to hit/.test(l)).map(l => {
    const reach = l.match(/reach (\d+) (?:ft|feet)/), hit = l.match(/ Hit: (.*)$/)?.[1] ?? "";
    return { name: l.match(/^(.+?)\. (?:Melee|Ranged)/)[1], hit: +l.match(/([+−-]\d+) to hit/)[1].replace("−", "-"), damage: damageOf(hit), ...(reach ? { reach: +reach[1] } : {}) };
  }), reaches = attacks.flatMap(a => a.reach ?? []);
  return { id, name: english, type: head[2].startsWith("swarm") ? "swarm" : head[2], size: head[1].toLowerCase(), page, ac: +find(/^Armor Class (\d+)/m)[1], hp: +find(/^Hit Points (\d+)/m)[1], speeds,
    initiative: Math.floor((stats[1] - 10) / 2), darkvision: +(source.match(/^Senses .*?darkvision (\d+)(?! ft\. \([a-z]+ form only\))\b/m)?.[1] ?? 0), reach: reaches.length ? Math.max(...reaches) : 5, cr: find(/^Challenge (\S+)/m)[1], stats, attacks, text: source };
}
