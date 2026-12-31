/** PHB 101. В файле v1 свободные созданные ячейки уже включены в таблицу
 * общих максимумов. Пометка определяет только их срок, она не даёт новых. */
export function readCreatedSlots(u, character) {
    const raw = character?.resourceEffects?.createdSlots;
    if (!Array.isArray(raw) || raw.length !== 9)
        return;
    for (let i = 0; i < 5; i++) {
        const n = raw[i];
        if (Number.isSafeInteger(n) && n > 0 && n <= (u.slots[i + 1] ?? 0))
            (u.createdSlots ??= {})[i + 1] = n;
    }
}
export function saveCreatedSlots(file, u) {
    const prior = file.resourceEffects?.createdSlots;
    if (u.createdSlots) {
        const slots = Array.from({ length: 9 }, (_, i) => u.createdSlots[i + 1] ?? 0);
        if (Array.isArray(prior) && slots.every((n, i) => n === prior[i]))
            return false;
        if (!file.resourceEffects || typeof file.resourceEffects !== "object" || Array.isArray(file.resourceEffects))
            file.resourceEffects = {};
        file.resourceEffects.createdSlots = slots;
    }
    else if (prior && file.resourceEffects) {
        delete file.resourceEffects.createdSlots;
        if (!Object.keys(file.resourceEffects).length)
            delete file.resourceEffects;
    }
    else
        return false;
    return true;
}
export function addSlot(u, level) {
    (u.createdSlots ??= {})[level] = (u.createdSlots?.[level] ?? 0) + 1;
    u.slotMax[level] = (u.slotMax[level] ?? 0) + 1;
    u.slots[level] = (u.slots[level] ?? 0) + 1;
}
export function spendSlot(u, level, count, created) {
    u.slots[level] = u.slots[level] - count;
    if (created && u.createdSlots) {
        u.slotMax[level] = u.slotMax[level] - count;
        u.createdSlots[level] = u.createdSlots[level] - count;
        if (!u.createdSlots[level])
            delete u.createdSlots[level];
        if (!Object.keys(u.createdSlots).length)
            delete u.createdSlots;
    }
}
export function expireSlots(u) {
    for (const [k, n] of Object.entries(u.createdSlots ?? {}))
        u.slotMax[k] = (u.slotMax[k] ?? 0) - n;
    delete u.createdSlots;
}
