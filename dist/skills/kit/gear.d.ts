export declare const weapons: {
    readonly club: {
        readonly kind: "weapon";
        readonly id: "club";
        readonly name: "Дубинка";
    };
    readonly dagger: {
        readonly kind: "weapon";
        readonly id: "dagger";
        readonly name: "Кинжал";
    };
    readonly greatclub: {
        readonly kind: "weapon";
        readonly id: "greatclub";
        readonly name: "Палица";
    };
    readonly handaxe: {
        readonly kind: "weapon";
        readonly id: "handaxe";
        readonly name: "Ручной топор";
    };
    readonly javelin: {
        readonly kind: "weapon";
        readonly id: "javelin";
        readonly name: "Метательное копьё";
    };
    readonly lightHammer: {
        readonly kind: "weapon";
        readonly id: "light-hammer";
        readonly name: "Лёгкий молот";
    };
    readonly mace: {
        readonly kind: "weapon";
        readonly id: "mace";
        readonly name: "Булава";
    };
    readonly quarterstaff: {
        readonly kind: "weapon";
        readonly id: "quarterstaff";
        readonly name: "Боевой посох";
    };
    readonly sickle: {
        readonly kind: "weapon";
        readonly id: "sickle";
        readonly name: "Серп";
    };
    readonly spear: {
        readonly kind: "weapon";
        readonly id: "spear";
        readonly name: "Копьё";
    };
    readonly crossbowLight: {
        readonly kind: "weapon";
        readonly id: "crossbow-light";
        readonly name: "Арбалет, лёгкий";
    };
    readonly shortbow: {
        readonly kind: "weapon";
        readonly id: "shortbow";
        readonly name: "Короткий лук";
    };
    readonly battleaxe: {
        readonly kind: "weapon";
        readonly id: "battleaxe";
        readonly name: "Боевой топор";
    };
    readonly flail: {
        readonly kind: "weapon";
        readonly id: "flail";
        readonly name: "Цеп";
    };
    readonly glaive: {
        readonly kind: "weapon";
        readonly id: "glaive";
        readonly name: "Глефа";
    };
    readonly greataxe: {
        readonly kind: "weapon";
        readonly id: "greataxe";
        readonly name: "Секира";
    };
    readonly greatsword: {
        readonly kind: "weapon";
        readonly id: "greatsword";
        readonly name: "Двуручный меч";
    };
    readonly halberd: {
        readonly kind: "weapon";
        readonly id: "halberd";
        readonly name: "Алебарда";
    };
    readonly lance: {
        readonly kind: "weapon";
        readonly id: "lance";
        readonly name: "Длинное копьё";
    };
    readonly longsword: {
        readonly kind: "weapon";
        readonly id: "longsword";
        readonly name: "Длинный меч";
    };
    readonly maul: {
        readonly kind: "weapon";
        readonly id: "maul";
        readonly name: "Молот";
    };
    readonly morningstar: {
        readonly kind: "weapon";
        readonly id: "morningstar";
        readonly name: "Моргенштерн";
    };
    readonly pike: {
        readonly kind: "weapon";
        readonly id: "pike";
        readonly name: "Пика";
    };
    readonly rapier: {
        readonly kind: "weapon";
        readonly id: "rapier";
        readonly name: "Рапира";
    };
    readonly scimitar: {
        readonly kind: "weapon";
        readonly id: "scimitar";
        readonly name: "Скимитар";
    };
    readonly shortsword: {
        readonly kind: "weapon";
        readonly id: "shortsword";
        readonly name: "Короткий меч";
    };
    readonly trident: {
        readonly kind: "weapon";
        readonly id: "trident";
        readonly name: "Трезубец";
    };
    readonly warPick: {
        readonly kind: "weapon";
        readonly id: "war-pick";
        readonly name: "Боевая кирка";
    };
    readonly warhammer: {
        readonly kind: "weapon";
        readonly id: "warhammer";
        readonly name: "Боевой молот";
    };
    readonly whip: {
        readonly kind: "weapon";
        readonly id: "whip";
        readonly name: "Кнут";
    };
    readonly crossbowHeavy: {
        readonly kind: "weapon";
        readonly id: "crossbow-heavy";
        readonly name: "Арбалет, тяжёлый";
    };
    readonly longbow: {
        readonly kind: "weapon";
        readonly id: "longbow";
        readonly name: "Длинный лук";
    };
    readonly dart: {
        readonly kind: "weapon";
        readonly id: "dart";
        readonly name: "Дротик";
    };
    readonly sling: {
        readonly kind: "weapon";
        readonly id: "sling";
        readonly name: "Праща";
    };
    readonly blowgun: {
        readonly kind: "weapon";
        readonly id: "blowgun";
        readonly name: "Духовая трубка";
    };
    readonly crossbowHand: {
        readonly kind: "weapon";
        readonly id: "crossbow-hand";
        readonly name: "Арбалет, ручной";
    };
    readonly net: {
        readonly kind: "weapon";
        readonly id: "net";
        readonly name: "Сеть";
    };
};
export declare const armors: {
    readonly paddedArmor: {
        readonly kind: "armor";
        readonly id: "padded-armor";
        readonly name: "Стёганый доспех";
        readonly armor: {
            readonly cat: "light";
            readonly base: 11;
            readonly dex: true;
            readonly max: null;
            readonly str: 0;
            readonly stealth: true;
        };
        readonly weight: 8;
        readonly gold: 5;
    };
    readonly leatherArmor: {
        readonly kind: "armor";
        readonly id: "leather-armor";
        readonly name: "Кожаный доспех";
        readonly armor: {
            readonly cat: "light";
            readonly base: 11;
            readonly dex: true;
            readonly max: null;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 10;
        readonly gold: 10;
    };
    readonly studdedLeatherArmor: {
        readonly kind: "armor";
        readonly id: "studded-leather-armor";
        readonly name: "Проклёпанная кожа";
        readonly armor: {
            readonly cat: "light";
            readonly base: 12;
            readonly dex: true;
            readonly max: null;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 13;
        readonly gold: 45;
    };
    readonly hideArmor: {
        readonly kind: "armor";
        readonly id: "hide-armor";
        readonly name: "Шкурный доспех";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 12;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 12;
        readonly gold: 10;
    };
    readonly chainShirt: {
        readonly kind: "armor";
        readonly id: "chain-shirt";
        readonly name: "Кольчужная рубаха";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 13;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 20;
        readonly gold: 50;
    };
    readonly scaleMail: {
        readonly kind: "armor";
        readonly id: "scale-mail";
        readonly name: "Чешуйчатый доспех";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 14;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: true;
        };
        readonly weight: 45;
        readonly gold: 50;
    };
    readonly breastplate: {
        readonly kind: "armor";
        readonly id: "breastplate";
        readonly name: "Кираса";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 14;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 20;
        readonly gold: 400;
    };
    readonly halfPlateArmor: {
        readonly kind: "armor";
        readonly id: "half-plate-armor";
        readonly name: "Полулаты";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 15;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: true;
        };
        readonly weight: 40;
        readonly gold: 750;
    };
    readonly ringMail: {
        readonly kind: "armor";
        readonly id: "ring-mail";
        readonly name: "Колечный доспех";
        readonly armor: {
            readonly cat: "heavy";
            readonly base: 14;
            readonly dex: false;
            readonly max: null;
            readonly str: 0;
            readonly stealth: true;
        };
        readonly weight: 40;
        readonly gold: 30;
    };
    readonly chainMail: {
        readonly kind: "armor";
        readonly id: "chain-mail";
        readonly name: "Кольчуга";
        readonly armor: {
            readonly cat: "heavy";
            readonly base: 16;
            readonly dex: false;
            readonly max: null;
            readonly str: 13;
            readonly stealth: true;
        };
        readonly weight: 55;
        readonly gold: 75;
    };
    readonly splintArmor: {
        readonly kind: "armor";
        readonly id: "splint-armor";
        readonly name: "Наборный доспех";
        readonly armor: {
            readonly cat: "heavy";
            readonly base: 17;
            readonly dex: false;
            readonly max: null;
            readonly str: 15;
            readonly stealth: true;
        };
        readonly weight: 60;
        readonly gold: 200;
    };
    readonly plateArmor: {
        readonly kind: "armor";
        readonly id: "plate-armor";
        readonly name: "Латы";
        readonly armor: {
            readonly cat: "heavy";
            readonly base: 18;
            readonly dex: false;
            readonly max: null;
            readonly str: 15;
            readonly stealth: true;
        };
        readonly weight: 65;
        readonly gold: 1500;
    };
    readonly shield: {
        readonly kind: "armor";
        readonly id: "shield";
        readonly name: "Щит";
        readonly armor: {
            readonly cat: "shield";
            readonly base: 2;
            readonly dex: false;
            readonly max: null;
            readonly str: 0;
            readonly stealth: false;
        };
        readonly weight: 6;
        readonly gold: 10;
    };
    readonly spikedArmor: {
        readonly kind: "armor";
        readonly id: "spiked-armor";
        readonly name: "Шипованный доспех";
        readonly armor: {
            readonly cat: "medium";
            readonly base: 14;
            readonly dex: true;
            readonly max: 2;
            readonly str: 0;
            readonly stealth: true;
        };
        readonly weight: 45;
        readonly gold: 75;
    };
};
export declare const tools: {
    readonly alchemistsSupplies: {
        readonly kind: "tool";
        readonly id: "alchemists-supplies";
        readonly name: "Инструменты алхимика";
    };
    readonly brewersSupplies: {
        readonly kind: "tool";
        readonly id: "brewers-supplies";
        readonly name: "Инструменты пивовара";
    };
    readonly calligraphersSupplies: {
        readonly kind: "tool";
        readonly id: "calligraphers-supplies";
        readonly name: "Инструменты каллиграфа";
    };
    readonly carpentersTools: {
        readonly kind: "tool";
        readonly id: "carpenters-tools";
        readonly name: "Инструменты плотника";
    };
    readonly cartographersTools: {
        readonly kind: "tool";
        readonly id: "cartographers-tools";
        readonly name: "Инструменты картографа";
    };
    readonly cobblersTools: {
        readonly kind: "tool";
        readonly id: "cobblers-tools";
        readonly name: "Инструменты сапожника";
    };
    readonly cooksUtensils: {
        readonly kind: "tool";
        readonly id: "cooks-utensils";
        readonly name: "Инструменты повара";
    };
    readonly glassblowersTools: {
        readonly kind: "tool";
        readonly id: "glassblowers-tools";
        readonly name: "Инструменты стеклодува";
    };
    readonly jewelersTools: {
        readonly kind: "tool";
        readonly id: "jewelers-tools";
        readonly name: "Инструменты ювелира";
    };
    readonly leatherworkersTools: {
        readonly kind: "tool";
        readonly id: "leatherworkers-tools";
        readonly name: "Инструменты кожевника";
    };
    readonly masonsTools: {
        readonly kind: "tool";
        readonly id: "masons-tools";
        readonly name: "Инструменты каменщика";
    };
    readonly paintersSupplies: {
        readonly kind: "tool";
        readonly id: "painters-supplies";
        readonly name: "Инструменты художника";
    };
    readonly pottersTools: {
        readonly kind: "tool";
        readonly id: "potters-tools";
        readonly name: "Инструменты гончара";
    };
    readonly smithsTools: {
        readonly kind: "tool";
        readonly id: "smiths-tools";
        readonly name: "Инструменты кузнеца";
    };
    readonly tinkersTools: {
        readonly kind: "tool";
        readonly id: "tinkers-tools";
        readonly name: "Инструменты жестянщика";
    };
    readonly weaversTools: {
        readonly kind: "tool";
        readonly id: "weavers-tools";
        readonly name: "Инструменты ткача";
    };
    readonly woodcarversTools: {
        readonly kind: "tool";
        readonly id: "woodcarvers-tools";
        readonly name: "Инструменты резчика по дереву";
    };
    readonly diceSet: {
        readonly kind: "tool";
        readonly id: "dice-set";
        readonly name: "Кости";
    };
    readonly playingCardSet: {
        readonly kind: "tool";
        readonly id: "playing-card-set";
        readonly name: "Карты";
    };
    readonly bagpipes: {
        readonly kind: "tool";
        readonly id: "bagpipes";
        readonly name: "Волынка";
    };
    readonly drum: {
        readonly kind: "tool";
        readonly id: "drum";
        readonly name: "Барабан";
    };
    readonly dulcimer: {
        readonly kind: "tool";
        readonly id: "dulcimer";
        readonly name: "Цимбалы";
    };
    readonly flute: {
        readonly kind: "tool";
        readonly id: "flute";
        readonly name: "Флейта";
    };
    readonly lute: {
        readonly kind: "tool";
        readonly id: "lute";
        readonly name: "Лютня";
    };
    readonly lyre: {
        readonly kind: "tool";
        readonly id: "lyre";
        readonly name: "Лира";
    };
    readonly horn: {
        readonly kind: "tool";
        readonly id: "horn";
        readonly name: "Рожок";
    };
    readonly panFlute: {
        readonly kind: "tool";
        readonly id: "pan-flute";
        readonly name: "Свирель";
    };
    readonly shawm: {
        readonly kind: "tool";
        readonly id: "shawm";
        readonly name: "Шалмей";
    };
    readonly viol: {
        readonly kind: "tool";
        readonly id: "viol";
        readonly name: "Виола";
    };
    readonly navigatorsTools: {
        readonly kind: "tool";
        readonly id: "navigators-tools";
        readonly name: "Инструменты навигатора";
    };
    readonly thievesTools: {
        readonly kind: "tool";
        readonly id: "thieves-tools";
        readonly name: "Воровские инструменты";
    };
};
