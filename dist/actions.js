export function nextAttack(state, perAction, kind) {
    if (state.attacking && (state.attacks ?? 0) < perAction)
        return { from: "continue", attacks: (state.attacks ?? 0) + 1 };
    const pool = state.pool;
    if (pool && pool.left > 0 && (!pool.kind || pool.kind === kind))
        return { from: "pool", left: pool.left - 1 };
    return { from: "start", attacks: 1 };
}
