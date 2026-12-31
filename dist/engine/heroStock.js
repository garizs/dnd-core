import { usesResourceId } from "../resources.js";
import { partUses } from "./hero.js";
import { amount, levels } from "./numbers.js";
import { resource } from "./price.js";
import { seed } from "./frame.js";
/** Список для описи запасов. Цена и максимум принадлежат исходной части умения. */
export function sheetStocks(r, u, initial) {
    const f = seed(r, u.id);
    const out = new Map();
    function fromPool(pool) {
        if (pool.renew !== "short" && pool.renew !== "long")
            return;
        const { max, die } = resource(f, pool);
        if (max > 0)
            out.set(pool.id, { id: pool.id, name: pool.name, max, reset: pool.renew,
                ...(die && { die: "к" + die }) });
    }
    for (const id of r.book.ownedBy(u)) {
        const entry = r.book.of("skill", id);
        if (!entry || !("from" in entry) || "item" in entry.from || "everyone" in entry.from)
            continue;
        const prefix = "feat" in entry.from ? "feat:" : "race" in entry.from ? "trait:" : "";
        function inspect(costs, part) {
            for (const cost of costs) {
                if (cost.c === "either")
                    for (const way of cost.of)
                        inspect(way, part);
                if (cost.c === "spend")
                    fromPool(cost.from);
                if (cost.c !== "uses" || cost.renew !== "short" && cost.renew !== "long" || cost.per || !entry || !("parts" in entry))
                    continue;
                const id = usesResourceId(prefix + entry.id, part);
                const max = amount(f, cost.n);
                const named = initial.find(row => row.id === entry.id || partUses[row.id] === entry.id + "/" + part);
                if (max > 0 && !named)
                    out.set(id, { id, name: part ? entry.parts[part]?.name ?? entry.name : entry.name, max, reset: cost.renew });
            }
        }
        inspect(entry.cost ?? [], 0);
        entry.parts.forEach((part, index) => {
            if (part.needs?.some(c => c.if === "level" && levels(u, c.cls) < c.min))
                return;
            inspect(part.cost ?? [], index);
        });
    }
    return [...out.values()];
}
