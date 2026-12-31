import { validOmens, foreteller, type Omen } from "../data/portent.js";
import { fileOmens } from "../skills/heroes/grants.js";
import { ref } from "./book.js";
import type { Active, Actor, State } from "./world.js";

interface Pool { id: string; used: number; max: number; unlimited?: boolean; portents?: Omen[]; foretold?: true }
const signs = fileOmens.faces.map(e=>ref(e));
const skill = ref(fileOmens.skill);
const turn = ref(fileOmens.turn);
export const isPrediction = (a: Active) => a.origin === skill && signs.includes(a.ref);

/** PHB 119. У прежнего профиля Знамение хранится отдельным запасом.
 * Один и тот же объект по правилам имеет либо неснятую метку, либо
 * потраченную строку профиля. Равные грани различаются порядковым номером. */
export function heroPredictions(state: State, id: string, rows: Pool[]) {
  const owner = state.actors[id], pool = rows.find(foreteller);
  if (!owner || !pool || !validOmens(pool)) return;
  state.active = state.active.filter(a=>a.source !== id || !isPrediction(a));
  pool.portents.forEach(({face,spent},i)=>{
    if (spent) return;
    const key = "omen:"+id+":"+i;
    state.active.push({ key, ref:signs[i]!, kind:"effect", origin:skill, source:id, bearer:id,
      cast:key, power:face, stacks:1, slot:0, created:state.clock.turn, choices:{}, expiry:[{rest:"long",owner:id}] });
  });
  if (pool.foretold) owner.stock[turn] = { used:1, max:1, renew:"turn" };
}

export function predicted(pool:Pool,a:Actor, active: readonly Active[]) {
  if (!foreteller(pool)) return;
  const kept = signs.map(ref=>active.find(e=>e.source === a.id && e.ref === ref && isPrediction(e))?.power);
  if (!kept.every(Boolean) && !validOmens(pool)) return;
  const portents = kept.map((face,i)=>({face:face ?? pool.portents![i]!.face,spent:!face}));
  const {foretold:_old,...row} = pool;
  return { ...row, used:portents.filter(x=>x.spent).length, portents,
    ...(a.stock[turn]?.used && {foretold:true as const}) };
}
