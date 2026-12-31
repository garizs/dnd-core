/** В дорогу: только висящее на who, раунды от «сейчас» (now.round вычтен), чужой ход в since стёрт. */
export const packEffects = (effects, who, now) => effects.filter(e => e.on === who)
    .map(e => ({ ...e, since: { ...e.since, round: e.since.round - now.round, turn: e.since.turn === who ? who : "" } }));
/** На месте: from — прежний номер героя, to — новый. Раунды прибавлены к now. Чужой источник остаётся как есть.
 *  Номер записи получает приставку нового хозяина, а приставка прежнего снимается: вернувшись, запись носит тот же номер. */
export function unpackEffects(effects, from, to, now) {
    const who = (id) => id === from ? to : id, prefix = from + "|";
    const uid = (id) => id.startsWith(prefix) ? id.slice(prefix.length) : to + "|" + id;
    return effects.map(e => ({ ...e, uid: uid(e.uid), on: who(e.on), since: { ...e.since, round: e.since.round + now.round, turn: who(e.since.turn) },
        ...(e.from === undefined ? {} : { from: who(e.from) }), ...(e.concentration === undefined ? {} : { concentration: uid(e.concentration) }) }));
}
