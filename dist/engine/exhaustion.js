import { exhaustion } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { unitSource } from "./frame.js";
// PHB 2014, с. 291. Истощение из листа и полученное за столом имеет одну шкалу.
// Ступени от действующего заклинания держим отдельно от своих, они уходят вместе с ним (XGE 164).
const key = ref(exhaustion);
export const isExhaustion = (a) => a.ref === key;
export const passingExhaustion = (state, id) => state.active.reduce((n, a) => n + (a.bearer === id && isExhaustion(a) ? a.stacks : 0), 0);
export const exhaustionOf = (state, id) => Math.min(6, (state.actors[id]?.exhaustion ?? 0) + passingExhaustion(state, id));
export function exhaustionSource(r, u) {
    const stacks = exhaustionOf(r.state, u.id);
    if (!stacks)
        return;
    return unitSource(r, u, exhaustion, {
        kind: "effect", key: u.id + "/" + key, ref: key, origin: key, source: u.id, bearer: u.id, stacks,
        slot: 0, cast: "", choices: {}, expiry: [], created: 0,
    });
}
