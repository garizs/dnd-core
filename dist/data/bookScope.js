// Граница игры: заклинания, до которых герои не доходят. Что она значит и как её поднять — docs/scope.md.
// Только охват проверки. Наложение, ячейки и доступ к имеющимся карточкам этот список не меняет.
export const heroLevel = 12;
export const afterLevel12 = new Set([
    // 7 круг
    "arcane-sword", "conjure-celestial", "crown-of-stars", "delayed-blast-fireball", "divine-word",
    "dream-of-the-blue-veil", "etherealness", "finger-of-death", "fire-storm", "forcecage",
    "magnificent-mansion", "mirage-arcane", "plane-shift", "power-word-pain", "prismatic-spray",
    "project-image", "regenerate", "resurrection", "reverse-gravity", "sequester",
    "simulacrum", "symbol", "teleport", "temple-of-the-gods", "whirlwind",
    // 8 круг
    "abi-dalzims-horrid-wilting", "animal-shapes", "antimagic-field", "antipathy-sympathy", "clone",
    "control-weather", "demiplane", "dominate-monster", "earthquake", "feeblemind",
    "glibness", "holy-aura", "illusory-dragon", "incendiary-cloud", "maddening-darkness",
    "maze", "mighty-fortress", "mind-blank", "power-word-stun", "sunburst",
    "telepathy", "tsunami",
    // 9 круг
    "astral-projection", "blade-of-disaster", "foresight", "gate", "imprisonment",
    "invulnerability", "mass-heal", "mass-polymorph", "meteor-swarm", "power-word-heal",
    "power-word-kill", "prismatic-wall", "psychic-scream", "shapechange", "storm-of-vengeance",
    "time-stop", "true-polymorph", "true-resurrection", "weird", "wish",
]);
