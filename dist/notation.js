/** "2к6 + 3", "1к20 − 1", "5" */
export function formatDice(expr) {
    const parts = [];
    for (const t of expr.dice) {
        const abs = Math.abs(t.n);
        const term = `${abs}к${t.d}`;
        if (parts.length === 0)
            parts.push(t.n < 0 ? `−${term}` : term);
        else
            parts.push(t.n < 0 ? `− ${term}` : `+ ${term}`);
    }
    if (expr.flat !== 0 || parts.length === 0) {
        const abs = Math.abs(expr.flat);
        if (parts.length === 0)
            parts.push(expr.flat < 0 ? `−${abs}` : `${abs}`);
        else
            parts.push(expr.flat < 0 ? `− ${abs}` : `+ ${abs}`);
    }
    return parts.join(" ");
}
export function formatMod(v) {
    return v >= 0 ? `+${v}` : `−${Math.abs(v)}`;
}
