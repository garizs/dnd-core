// Существа SRD частями: форма всех записей и примеры из книги. Числа целиком сверяет tools/creatures.mjs --check.
import { actor, arena, at, book, forecast, kit, load, Run } from '../tools/battle/core.mjs';
import { act as run, combatant, next, scene } from './battle-mob.mjs';
const { liveOn } = await load("engine/sources");
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sharesSpace } from '@garizs/dnd-core/data/sharedSpace';
import { canGrip } from '@garizs/dnd-core/creature';
import { doubtOf, evades, formsOf, guardOf, healsAtStart, inorganicOf, magicOf, offTurn, playsAct, playsTrait, saveBonus, reactsEveryTurn, savesBetter, strikesMagical } from '@garizs/dnd-core/creature';
import { bookCreatures } from '@garizs/dnd-core/book';
import { creature, creatures } from '@garizs/dnd-core/data/creatures';
import { creatureCards } from '@garizs/dnd-core/data/creatureCards';
import { blockOf } from '../tools/srd/block.mjs';

const all = Object.values(creatures), act = (id, name) => creature(id).acts.find(a => a.id === name);
const d = (n, s, plus) => ({ n, d: s, ...(plus ? { plus } : {}) }), parts = (...list) => ({ kind: 'damage', parts: list.map(([dice, type]) => ({ dice, type })) });
const save = (ability, dc, half) => ({ kind: 'save', ability, dc: { fixed: dc }, ...(half ? { half: true } : {}) });
const again = (ability, dc) => ({ at: { of: 'target', at: 'turnEnd' }, check: save(ability, dc) });
/** Все последствия вместе с вложенными. */
const deep = outcome => Object.values(outcome).flat().flatMap(e => [e, ...(e.kind === 'check' ? deep(e.outcome) : [])]);

/** Лягушка и морской конёк безвредны, у визгуна есть только реакция. */
const idle = ['frog', 'sea-horse'];
/** Что запускает событие, а не свой ход: реакции, легендарные действия, регенерация. */
const onEvent = c => c.acts.filter(a => a.when.kind === 'event' && !a.spell);

// Генератор берёт карточки из Core, а исходные действия и заклинания из соседнего листа.
test('записи совпадают со сборщиком и с SRD, слова мастеру у арбалета дроу тоже оттуда', () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/creatures.mjs', import.meta.url)), '--check'], { encoding: 'utf8' });
  assert.equal(status, 0, stdout + stderr);
  assert.match(creature('drow').hitRuling, /8 или ниже/);
});

test('Манящая песнь гарпии лишает дееспособности только очарованного (SRD 5.1, с. 321)', () => {
  for(const [immune,charm,stunned] of [[null,true,true],["charmed",false,false],["incapacitated",true,false]]) {
    const a=combatant("harpy");
    const b=actor("b",{position:at(1),species:"creature:subject"});
    const w=arena(book.extend([{...b,parts:[],guards:immune?[kit.immuneTo([kit.conditions[immune]])]:[]}]),[a,b]);
    const song=run(w,{type:"use",actor:"a",skill:"skill:mob:luring-song"});
    assert.ok(song.path.some(q=>q.purpose==="save" && q.who==="b" && q.dc===11));
    const live=id=>liveOn(new Run(w),"b",kit.conditions[id]);
    assert.equal(!!live("charmed"),charm);
    assert.equal(!!live("incapacitated"),stunned);
    if(stunned)assert.equal(live("incapacitated").parent,live("charmed").key);
    run(w,{type:"manual",actor:"a",change:{op:"apply",targets:["a"],ref:"effect:stunned"}});
    assert.ok(!live("charmed") && !live("incapacitated"));
  }
});

test('317 существ: у каждого есть действия, номера не повторяются, пустых исходов без мастера нет', () => {
  assert.equal(all.length, 317);
  assert.equal(all.flatMap(c=>c.acts.filter(a=>a.spell)).length,313);
  for (const c of all) {
    assert.equal(c.acts.length > 0, !idle.includes(c.id), c.id);
    assert.equal(new Set(c.acts.map(a => a.id)).size, c.acts.length, c.id);
    for (const a of c.acts) {
      // Рецепт не копирует исполнение заклинания: оно в книге по его ссылке.
      // Для старшего круга вне книги обязательна явная пометка мастеру.
      if(a.spell) {
        const spell=book.of("spell","spell:"+a.id);
        if(!spell)assert.ok(a.spell.level>=7 && a.manual?.reason, c.id+"/"+a.id);
        else {
          assert.equal(spell.level,a.spell.level,c.id+"/"+a.id);
          assert.equal(spell.name,a.name,c.id+"/"+a.id);
          if(spell.use==="card")assert.equal(a.card,true,c.id+"/"+a.id);
          else assert.ok(spell.parts.length && spell.parts.every(p=>p.do?.length || p.mods?.length || p.anyway?.length), c.id+"/"+a.id);
        }
      } else assert.ok(a.manual?.reason || deep(a.outcome).length, `${c.id}/${a.id}: пусто`);
      assert.ok(Object.values(a.outcome).every(list => list.length), `${c.id}/${a.id}: пустой исход`);
      assert.equal(a.source.book, 'SRD 5.1');
      assert.ok(a.source.page >= 261 && a.source.page <= 403, `${c.id}/${a.id}: страница ${a.source.page}`);
    }
  }
});

// SRD 5.1, с. 315 и 402. Засады здесь нет: моба прячет мастер.
test('«Ловкий побег» и «Хитрое действие»: Рывок и Отход бонусным действием, больше ни у кого', () => {
  const quick = all.flatMap(c => c.acts.filter(a => a.when.kind === 'turn' && !a.spell && a.outcome.always?.some(e => e.kind === 'use')).map(a => [c.id, a.name, a.cost, a.target, a.outcome.always]));
  const row = (id, name, way) => [id, name, [{ economy: 'bonus' }], { kind: 'self' }, [{ kind: 'use', mechanic: 'base:' + way }]];
  assert.deepEqual(quick, [row('goblin', 'Ловкий побег: Отход', 'disengage'), row('spy', 'Хитрое действие: Рывок', 'dash'), row('spy', 'Хитрое действие: Отход', 'disengage')]);
});

test('Имена русские: у существ, действий, наложений и вопросов мастеру', () => {
  const words = c => [c.name, ...(c.traits ?? []).flatMap(t => [t.name, ...(t.asks ?? []).map(d => d.text)]), ...(c.forms ?? []).map(f => f.name), c.languages, ...c.acts.flatMap(a => [a.name, a.manual?.reason, ...deep(a.outcome).flatMap(e => e.kind === 'ask' ? e.text : e.kind === 'apply' ? e.effect.name : [])])].filter(v => v !== undefined);
  assert.deepEqual(all.flatMap(c => words(c).filter(v => !v || /[a-z]/i.test(v)).map(v => `${c.id}: ${v}`)), []);
});

test('Мультиатака называет только свои действия, и набор всегда можно начать', () => {
  assert.equal(all.filter(c => c.multi).length, 142);
  for (const c of all) for (const { id, n } of c.multi?.flat() ?? []) assert.ok(n > 0 && c.acts.some(a => a.id === id), `${c.id}: ${id}`);
  for (const c of all.filter(v => v.multi)) {
    const t=book.creatures.get("creature:"+c.id);
    assert.ok(t.card.multiattack?.length || t.card.forms?.some(form=>form.multiattack?.length), c.id);
    for(const p of t.card.multiattack??[]) {
      assert.equal(p.how.id,kit.action.id,c.id);
      assert.ok(p.do?.length,c.id);
    }
  }
});

test('Адская гончая: укус двумя видами урона и дыхание с перезарядкой', () => {
  const bite = act('hell-hound', 'bite'), breath = act('hell-hound', 'fire-breath');
  assert.deepEqual([bite.name, bite.check, bite.target], ['Укус', { kind: 'attack', mode: 'melee', bonus: { fixed: 5 } }, { kind: 'creature', count: 1, reach: 5, who: 'enemy', sight: false }]);
  assert.deepEqual(bite.outcome.hit, [parts([d(1, 8, 3), 'piercing'], [d(2, 6), 'fire'])]);
  assert.deepEqual(breath.cost, [{ economy: 'action' }, { recharge: 5 }]);
  assert.deepEqual([breath.target, breath.check, breath.outcome], [{ kind: 'area', shape: 'cone', size: 15, reach: 0, from: 'self' }, save('dex', 12, true), { fail: [parts([d(6, 6), 'fire'])] }]);
  assert.deepEqual(creature('hell-hound').mods[0], { to: ['attack'], mode: 'advantage', when: { pack: true }, label: 'Тактика стаи' });
});

test('Ветеран: два длинных меча и один короткий, арбалет дальнобойный', () => {
  assert.deepEqual(creature('veteran').multi, [[{ id: 'longsword', n: 2 }, { id: 'shortsword', n: 1 }]]);
  const { check, target } = act('veteran', 'heavy-crossbow');
  assert.deepEqual([check.mode, target.reach, target.long], ['ranged', 100, 400]);
});

test('Фанатик культа: кинжал в руке и в полёте, ячейки, заклинания', () => {
  const c=creature("cult-fanatic"), thrown=act(c.id,"dagger:thrown");
  assert.deepEqual([c.multi,c.slots,c.hp],[[[{id:"dagger",n:2}]],[4,3],{dice:d(6,8,6)}]);
  assert.deepEqual([thrown.name,thrown.check.mode,thrown.target.reach,thrown.target.long],["Кинжал","ranged",20,60]);
  function cast(id,slot) {
    const w=scene(c.id);
    w.state.actors.b.languages=w.state.actors.a.languages;
    const part=book.creatures.get("creature:"+c.id).parts.findIndex(p=>p.do?.[0]?.what?.[0]?.id===id);
    assert.ok(part>=0,id);
    const r=run(w,{type:"use",actor:"a",skill:"creature:"+c.id,part,slot,targets:["b"]});
    assert.equal(w.state.actors.a.turn.action,0);
    assert.deepEqual(w.state.actors.a.slots,{1:4-Number(slot===1),2:3-Number(slot===2)});
    assert.ok(r.notices.some(n=>n.kind==="use" && n.source==="spell:"+id));
    return {w,r};
  }
  const fire=cast("sacred-flame",0).r;
  const rolls=r=>r.path.filter(q=>q.kind==="roll");
  assert.deepEqual(rolls(fire).map(q=>[q.purpose,q.sides,q.count]),[["save",20,1],["damage",8,1]]);
  assert.equal(rolls(fire)[0].dc,11);
  assert.equal(rolls(fire)[0].ability,"dex");
  assert.equal(rolls(fire)[1].damageType,"radiant");
  for(const slot of [1,2]){
    const hit=cast("inflict-wounds",slot).r;
    assert.equal(rolls(hit)[0].plan.groups[0].flat,3);
    assert.deepEqual(rolls(hit).map(q=>[q.purpose,q.sides,q.count]),[["attack",20,1],["damage",10,2+slot]]);
    assert.equal(rolls(hit)[1].damageType,"necrotic");
  }
  const {w,r}=cast("hold-person",2);
  assert.equal(rolls(r)[0].dc,11);
  assert.equal(rolls(r)[0].ability,"wis");
  assert.ok(liveOn(new Run(w),"b",kit.conditions.paralyzed));
  next(w);
  const retry=next(w,q=>q.purpose==="save"?[20]:undefined);
  assert.ok(rolls(retry).some(q=>q.purpose==="save" && q.ability==="wis" && q.dc===11));
  assert.ok(!liveOn(new Run(w),"b",kit.conditions.paralyzed));
  assert.ok(cast("command",1).r.path.some(q=>q.kind==="choose" && q.options.length>1));
});

test('После попадания: волк роняет, вурдалак парализует не всех, стрела солара спрашивает мастера', () => {
  const [, fall] = act('wolf', 'bite').outcome.hit;
  assert.deepEqual([fall.check, fall.outcome.fail[0].effect.conditions], [save('str', 11), ['prone']]);
  const claws = act('ghoul', 'claws');
  assert.match(claws.manual.reason, /кроме эльфов и нежити/);
  assert.deepEqual(claws.outcome.hit[1].outcome.fail[0].effect.retry, again('con', 10));
  assert.match(act('solar', 'slaying-longbow').outcome.hit[1].text, /100 хитов или меньше/);
});

test('Красный дракон: половина урона при успехе берётся из текста', () => {
  const { target, check, outcome } = act('adult-red-dragon', 'fire-breath');
  assert.deepEqual([target.shape, target.size, check, outcome.fail], ['cone', 60, save('dex', 21, true), [parts([d(18, 6), 'fire'])]]);
});

test('Варианты дыхания: два действия с одной перезарядкой', () => {
  const w=scene("adult-brass-dragon");
  const cmd=type=>({type:"use",actor:"a",skill:"skill:mob:"+type+"-breath",direction:w.state.actors.b.position});
  const ready=()=>["fire","sleep"].map(type=>forecast(w,cmd(type)).legal);
  assert.deepEqual(ready(),[true,true]);
  run(w,cmd("fire"));
  next(w);
  next(w,q=>q.kind==="roll" && q.sides===6?[4]:undefined);
  assert.deepEqual(ready(),[false,false]);
});

// SRD 5.1, с. 326–328, 336 и 352. Облик меняет мастер, поэтому удары всех обликов лежат в одной записи.
test('Оборотни, вампир и они: облики, их удары и мультиатака', () => {
  const kinds = all.filter(c => c.forms);
  assert.deepEqual(kinds.map(c => c.id).sort(), ['oni', 'vampire', 'werebear', 'wereboar', 'wererat', 'weretiger', 'werewolf']);
  for (const c of kinds) for (const f of c.forms) for (const id of f.acts) assert.ok(c.acts.some(a => a.id === id), `${c.id}: ${id}`);
  const bear = creature('werebear');
  assert.deepEqual(bear.forms[1], { id: 'bear', name: 'Медведь', size: 'large', ac: 11, speeds: { walk: 40, climb: 30 }, acts: ['bite', 'claw', 'change-shape'] });
  assert.deepEqual([formsOf(bear, 'claw').map(f => f.name), act('werebear', 'claw').check.bonus.fixed, bear.multi], [['Медведь', 'Гибрид'], 7, [[{ id: 'claw', n: 2 }], [{ id: 'greataxe', n: 2 }]]]);
  assert.match(act('wererat', 'bite').outcome.hit[1].text, /гуманоид: спасбросок Телосложения Сл 11/);
  assert.deepEqual(act('vampire', 'bite').outcome.hit.map(e => e.kind), ['damage', 'hpMax', 'heal']);
  for (const c of kinds) assert.equal(playsAct(act(c.id, 'change-shape')), false);
  // Имена читают игроки: облик стоит только в forms. Двойник бьёт в тех же обликах, что и основной удар.
  for (const c of kinds) for (const a of c.acts) assert.doesNotMatch(a.name, /[()]/, c.id + ': ' + a.name);
  const shapes = (id, name) => formsOf(creature(id), name).map(f => f.id);
  assert.deepEqual([shapes('werewolf', 'spear:thrown'), shapes('vampire', 'unarmed-strike:grapple'), shapes('werebear', 'change-shape'), shapes('goblin', 'scimitar')], [['human'], ['vampire'], [], []]);
  // SRD 5.1, с. 336: урон глефы меньше в облике гуманоида, когти только в своём.
  assert.deepEqual([shapes('oni', 'claw'), shapes('oni', 'glaive'), shapes('oni', 'glaive:small'), shapes('oni', 'darkness')], [['oni'], ['oni', 'giant'], ['humanoid'], []]);
});

test('Легендарные действия у 30 существ, сопротивление у 23, реакции у 12. Логова в SRD нет ни у кого', () => {
  assert.deepEqual([all.filter(c => c.legendary === 3).length, all.filter(c => c.legendaryResist === 3).length, all.filter(c => c.lair).length], [30, 23, 0]);
  assert.equal(all.filter(c => onEvent(c).some(a => a.cost.some(p => p.economy === 'reaction'))).length, 12);
  for (const c of all) {
    const list = c.acts.filter(a => a.cost.some(p => p.legendary));
    assert.equal(list.length > 0, !!c.legendary, c.id);
    for (const a of list) for (const e of deep(a.outcome)) if (e.kind === 'use') assert.ok(e.mechanic === "base:search" || c.acts.some(v => v.id === e.mechanic), `${c.id}/${a.id}`);
    for (const a of onEvent(c)) assert.ok(offTurn(a) && !playsAct(a), `${c.id}/${a.id}`);
  }
  const wing = act('adult-red-dragon', 'legend-wing-attack');
  assert.deepEqual([wing.cost, wing.when.trigger, wing.target.size, wing.check, wing.outcome.fail[0]], [[{ legendary: 2 }], 'otherTurnEnd', 10, save('dex', 22), parts([d(2, 6, 8), 'bludgeoning'])]);
  assert.deepEqual([act('knight', 'parry').outcome.always[0].effect.mods, act('marilith', 'parry').outcome.always[0].effect.mods], [[{ stat: 'ac', flat: 2 }], [{ stat: 'ac', flat: 5 }]]);
});

// Правило 9.9 спеки.
test('Регенерация: у пятерых, у каждого свои условия, тролль на нуле ждёт своего хода', () => {
  const list = all.flatMap(c => onEvent(c).filter(healsAtStart).map(a => [c.id, a.outcome.always[0].dice.fixed, a.if]));
  const awake = { hp: 'positive' }, night = { ...awake, notTookDamage: ['radiant'], notIn: ['sunlight', 'running-water'] };
  assert.deepEqual(Object.fromEntries(list.map(([id, n, when]) => [id, [n, when]])), { oni: [10, awake], 'shield-guardian': [10, awake], troll: [10, { notTookDamage: ['acid', 'fire'] }], vampire: [20, night], 'vampire-spawn': [10, night] });
  assert.deepEqual(all.filter(c => c.onZero !== 'dies').map(c => [c.id, c.onZero]), [['troll', { waitTurn: true }]]);
});

test('Защиты с условием: серебро, адамантин, заклинания, магическое оружие', () => {
  const club = magical => ({ type: 'bludgeoning', spell: false, magical });
  assert.deepEqual([guardOf(creature('ghost'), club(false)), guardOf(creature('ghost'), club(true)), guardOf(creature('werewolf'), club(true))], [{ resistant: true }, {}, {}]);
  assert.match(guardOf(creature('ghost'), club(undefined)), /магическим/);
  assert.match(guardOf(creature('werewolf'), club(false)), /материал/);
  assert.deepEqual([creature('werewolf').wards[0].except, creature('gargoyle').wards[0].except], ['silver', 'adamantine']);
  assert.deepEqual([guardOf(creature('archmage'), { type: 'fire', spell: true }), guardOf(creature('hell-hound'), { type: 'fire', spell: true })], [{ resistant: true }, { immune: true }]);
  assert.match(guardOf(creature('rakshasa'), { type: 'piercing', spell: false, magical: true }), /мировоззрение/);
});

test('Особенности данными: магия, уклонение, вопросы мастеру, книга в карточке', () => {
  const trait = (id, name) => creature(id).traits.find(t => t.id === name), plays = (id, name) => playsTrait(creature(id), trait(id, name));
  assert.deepEqual([savesBetter(creature('imp'), { magical: true }), savesBetter(creature('duergar'), { magical: true }), savesBetter(creature('duergar'), { spell: true }), savesBetter(creature('orc'), { spell: true })], [true, false, true, false]);
  assert.deepEqual([strikesMagical(creature('deva')), strikesMagical(creature('balor')), strikesMagical(creature('orc')), evades(creature('assassin'))], [true, true, false, true]);
  assert.match(doubtOf(creature('zombie'), { at: 'down', crit: false, types: ['slashing'] }), /стойкости нежити/);
  assert.equal(doubtOf(creature('zombie'), { at: 'down', crit: false, types: ['radiant'] }) ?? doubtOf(creature('zombie'), { at: 'down', crit: true, types: [] }), undefined);
  assert.deepEqual([magicOf(creature('cult-fanatic')), magicOf(creature('wolf')), saveBonus(creature('vampire'), 'dex'), saveBonus(creature('vampire'), 'str')], [{ mod: 1, dc: 11, attack: 3 }, undefined, 9, 4]);
  assert.deepEqual(['gargoyle', 'flesh-golem', 'fire-elemental', 'wolf'].map(id => inorganicOf(creature(id))), [true, false, undefined, false]);
  assert.deepEqual([plays('wolf', 'pack-tactics'), plays('goblin', 'nimble-escape'), plays('spy', 'cunning-action'), plays('troll', 'regeneration'), plays('duergar', 'duergar-resilience'), plays('lich', 'legendary-resistance'), plays('balor', 'fire-aura'), plays('gibbering-mouther', 'gibbering')], [true, false, false, true, false, true, true, false]);
});

test('В чужую клетку встают те, у кого это написано: шесть роёв', () => {
  const swarms = all.filter(c => c.traits?.some(t => t.id === 'swarm')).map(c => c.id);
  assert.deepEqual([swarms.length, all.filter(c => sharesSpace(c.id)).map(c => c.id)], [6, swarms]);
});

test('Лист не загружает существ: их импортирует только book, а book — никто', () => {
  const src = new URL('../src/', import.meta.url);
  const files = fs.readdirSync(src, { recursive: true }).filter(f => f.endsWith('.ts') && !/(creatures|creatureCards|^book)\.ts$/.test(f));
  assert.ok(files.length > 40);
  const importsBook=/from ["'][^"']*\/(?:data\/(?:creatures|creatureCards)|book)\.js["']/;
  const side=files.filter(f=>!f.startsWith("engine/") && importsBook.test(fs.readFileSync(new URL(f.replace(/\\/g,"/"),src),"utf8")));
  assert.deepEqual(side,[]);
  const sheet=new URL("../../dnd-sheet/src/",import.meta.url);
  const source=fs.readdirSync(sheet,{recursive:true}).filter(f=>/\.tsx?$/.test(f));
  assert.deepEqual(source.filter(f=>/from ["']@garizs\/dnd-core\/(book|data\/(creatures|creatureCards))["']/.test(fs.readFileSync(new URL(f.replace(/\\/g,"/"),sheet),"utf8"))),[]);
});

// Б-10: числа и карточки лежат в Core один раз. Печатные числа блока и числа записи — одни и те же.
test('Книга одной строкой: числа записи совпали с блоком SRD у всех 317', () => {
  assert.equal(bookCreatures.length, 317);
  for (const one of bookCreatures) assert.deepEqual(one, blockOf(one.id, creatureCards[one.id]), one.id);
});

// SRD 5.1: перечень всех, у кого последствие действия жжёт, душит или пьёт кровь в начале хода.
test('Урон в начале хода лежит в самом действии: проглатывание, раны, стирг, поглощение', () => {
  const deep = list => list.flatMap(e => e.kind === 'check' ? deep(Object.values(e.outcome).flat()) : e.kind === 'if' ? deep([...e.then, ...e.else ?? []]) : [e]);
  const text = d => `${d.n}d${d.d}${d.plus ? '+' + d.plus : ''}`, said = e => e.kind === 'lose' ? text(e.dice) + ' lost' : `${text(e.parts[0].dice)} ${e.parts[0].type}`;
  const found = Object.fromEntries(all.flatMap(c => c.acts.filter(a => !a.spell).flatMap(a => deep(Object.values(a.outcome).flat()).flatMap(e => e.kind === 'apply' && e.effect.tick?.at.at === 'turnStart'
    ? [[`${c.id}/${a.id}`, [e.effect.tick.at.of, ...deep(e.effect.tick.outcome).map(said)].join(' ')]] : []))));
  assert.deepEqual(found, {
    'bearded-devil/glaive': 'target 1d10 lost', 'horned-devil/tail': 'target 3d6 lost', 'stirge/blood-drain': 'source 1d4+3 lost',
    'behir/swallow': 'source 6d6 acid', 'remorhaz/swallow': 'source 6d6 acid', 'purple-worm/bite': 'source 6d6 acid', 'kraken/bite': 'source 12d6 acid', 'tarrasque/swallow': 'source 16d6 acid',
    'giant-toad/swallow': 'source 3d6 acid', 'giant-frog/swallow': 'source 2d4 acid', 'gelatinous-cube/engulf': 'source 6d6 acid',
    'shambling-mound/engulf': 'source 2d8+4 bludgeoning', 'water-elemental/whelm': 'source 2d8+4 bludgeoning',
    'chain-devil/chain': 'target 2d6 piercing', 'fire-elemental/touch': 'target 1d10 fire', 'pit-fiend/bite': 'target 6d6 poison', 'rug-of-smothering/smother': 'target 2d6+3 bludgeoning', 'vrock/spores': 'target 1d10 poison' });
  // Стол их разыгрывает, мастеру остаются слова. Проглатывает своим же укусом, в карточке он напечатан один раз.
  for (const key of Object.keys(found)) { const [who, id] = key.split('/'); assert.equal(creature(who).acts.find(a => a.id === id).manual, undefined, key); }
  const [bite, swallow] = ['bite', 'swallow'].map(id => creature('tarrasque').acts.find(a => a.id === id));
  assert.deepEqual([swallow.check, swallow.outcome.hit[0], swallow.target.only, swallow.blow], [bite.check, bite.outcome.hit[0], { maxSize: 'large', grappledByActor: true }, 'bite']);
  assert.deepEqual(all.flatMap(c => c.acts.flatMap(a => a.blow ? [c.id] : [])), ['behir', 'giant-frog', 'giant-toad', 'remorhaz', 'tarrasque'].sort((a, b) => all.findIndex(c => c.id === a) - all.findIndex(c => c.id === b)));
});
// SRD 5.1, с. 305 и 307. Успех у водяного только выталкивает, у воздушного — половина урона.
test('Элементали: «Поглощение» и «Вихрь» достают соседа, половина при успехе только у вихря', () => {
  const [whelm, whirl] = [['water-elemental', 'whelm'], ['air-elemental', 'whirlwind']].map(([who, id]) => creature(who).acts.find(a => a.id === id));
  assert.deepEqual([whelm.target.reach, whelm.check.half, whirl.target.reach, whirl.check.half], [5, undefined, 5, true]);
});
test('SRD 5.1, с. 307. Водяной элементаль удерживает одного Большого или двоих не больше Среднего', () => {
  const limits = creature('water-elemental').acts.find(a => a.id === 'whelm').outcome.fail[1].target.gripLimit;
  const fits = (size, ...held) => canGrip(limits, size, held);
  assert.equal(fits('large'), true);
  assert.equal(fits('huge'), false);
  assert.equal(fits('large', 'small'), false);
  assert.equal(fits('tiny', 'large'), false);
  assert.equal(fits('medium', 'medium'), true);
  assert.equal(fits('small', 'tiny', 'tiny'), false);
});
test('«Быстрая реакция» марилит: реакция на каждый ход', () => {
  assert.deepEqual(all.filter(reactsEveryTurn).map(c => c.id), ['marilith']);
  assert.equal(playsTrait(creature('marilith'), creature('marilith').traits.find(t => t.id === 'reactive')), true);
});
