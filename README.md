# dnd-core

Общие правила D&D 5e 2014 для [личного листа](https://github.com/garizs/dnd-sheet) и [стола](https://github.com/garizs/dnd-vtt). Пакет ESM с типами TypeScript. Прикладной код передаёт входные данные и источник случайных чисел. За столом сервер выбирает допустимую атаку, проверяет сцену, применяет результат и решает, что видит каждый участник.

| Импорт из `@garizs/dnd-core/` | Назначение |
| --- | --- |
| `dice` | Формулы листа, ограниченный ввод стола, броски и критические попадания |
| `items`, `schema` | Оружие, настройка, подтверждённые механические свойства предметов. Для схем нужен Zod 4 |
| `combat` | Попадание, отдельные составляющие урона, сопротивления и общий результат |
| `character` | Характеристики, мастерство, хиты, спасброски от смерти и состояния |
| `actions`, `spells` | Очерёдность атак, ячейки, запрет повторного заклинания, концентрация |
| `effects` | Типы эффектов, формулы и значения по уровням |

## Пример

```ts
import { rollWeaponDamage, applyDamageTypes } from "@garizs/dnd-core/combat";

const parts = rollWeaponDamage({
  damage: "1d4+4",
  damageType: "piercing",
  extraDamage: [{ type: "psychic", dice: "3d6" }],
}, sides => sides === 4 ? 3 : 4);

if (parts) {
  const defenses = new Map([["psychic", { resistant: true }]]);
  console.log(applyDamageTypes(parts, defenses).total); // 7 + 6 = 13
}
```

Входящие игровые данные проверяются до броска. Для пользовательского ввода используйте `parseFormula` или `itemMechanics`. Функция `parseDice` предназначена для доверенных выражений листа с переменными. Отсутствие результата броска требует ручного решения. Флаг магического оружия и бонусы независимы. За одно попадание хиты меняются один раз.

## Разработка

Используйте Node.js 24 и npm. Выполните `npm ci`, затем `npm test`. Чтобы проверить пакет в приложении до выпуска, выполните `npm pack` и установите полученный архив локально.

Исходники находятся в `src`. В репозитории хранится и собранный `dist`, чтобы npm и pnpm устанавливали один архив коммита без сборки в node_modules. CI проверяет воспроизводимость. При выпуске обновите версию, пересоберите пакет, зафиксируйте изменения и укажите полный SHA проверенного коммита в зависимостях приложений. Обновляйте их lock-файлы вместе с манифестами.

Схемы профиля игры, записи персонажей, каталоги и протокол соединения принадлежат приложениям. В библиотеке нет данных книг и сохранений игроков.

## Источники

Реализации перенесены из dnd-sheet и dnd-vtt. Ссылки на разделы правил указаны в коде.
This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of
the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1
is licensed under the Creative Commons Attribution 4.0 International License available at
https://creativecommons.org/licenses/by/4.0/legalcode.
