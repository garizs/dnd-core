// Инфузии на конкретных вещах изобретателя, TCE RU, с. 21–23.
export const repulsion = "infusion-repulsion-shield";
export const radiant = "infusion-radiant-weapon", sharpener = "infusion-mind-sharpener";
export const maximum = 4, dawnDie = 4, chargePrice = 1;
export const chargePool = (id) => id === radiant || id === sharpener || id === repulsion;
export const chargeOf = (id) => id === radiant + "#0" ? radiant : id === sharpener + "#0" ? sharpener : id === repulsion + "#0" ? repulsion : undefined;
export const spent = (charges) => maximum - Math.max(0, Math.min(maximum, charges ?? 0));
export const dawn = (used, rolled) => Math.max(0, used - rolled);
