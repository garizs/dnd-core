# dnd-core

> **Разработка переехала в [garizs/dnd](https://github.com/garizs/dnd/tree/main/dnd-core).** Здесь остались история и файлы выпусков с рисунками.

Общие правила D&D 5e (2014) для [листа персонажа](https://github.com/garizs/dnd-sheet) и [стола](https://github.com/garizs/dnd-vtt). Лист и стол передают сюда состояние и выпавшие грани, а получают готовый расчёт. Своих формул у них нет.

В репозитории два пакета.

| Пакет | Где | Что внутри |
| --- | --- | --- |
| `@garizs/dnd-core` | корень | Правила: движок боя, умения, заклинания, существа, расчёт героя. Чистый TypeScript, из зависимостей только Zod |
| `@garizs/dnd-ui` | [packages/ui](packages/ui) | Общие компоненты React, стили, шрифты и реестр рисунков. Правил в нём нет |

## Документы

- [Как устроено](docs/architecture.md): части, данные, границы.
- [Как добавить умение, заклинание, моба или черту](docs/rules.md): пошагово на примере.
- [Словарь умений](src/skills/README.md): из чего собирают запись.
- [Порядок боя](docs/engine.md): что за чем происходит, со страницами книг и примерами.
- [Договор с листом и столом](docs/contracts.md): что передать, что вернётся.
- [До какого уровня](docs/scope.md): граница в 12 уровень и VI круг.
- [Выпуск](docs/release.md): как собрать и отдать пакеты.
- Почему так решили: [правила в одном месте](docs/decisions/0001-shared-rules.md), [компоненты отдельным пакетом](docs/decisions/0002-components-package.md), [одна запись на умение](docs/decisions/0004-battle-engine.md).

## Как подключить

Каждый модуль берут своим путём, общего входа нет: `@garizs/dnd-core/engine/battle` отдаёт `dist/engine/battle.js` и типы к нему.

```ts
import { attackOutcome } from "@garizs/dnd-core/combat";

attackOutcome(18, 20, 20); // { hit: true, critical: false }
```

Лист и стол закрепляют точный коммит. Пока идёт работа в соседних папках, пакеты собирает и подключает `node tools/link.mjs` из `dnd-vtt`.

## Собрать и проверить

Нужны Node.js 24 и npm. Рядом должна лежать папка `dnd-sheet`, в которой выполнены `npm ci` и `npm run data`: проверки боя берут оттуда каталог книг.

```sh
npm ci
npm test                           # сборка dist и все проверки правил
node --test test/plan.test.js      # одна проверка, после npm run build

cd packages/ui
npm ci
npm test                           # сборка без рисунков и проверки компонентов
```

`dist` хранится в Git, чтобы пакет ставился прямо из архива коммита. Изменили `src` — выполните `npm run build` и закоммитьте `dist` вместе с исходником: CI сравнивает их.

## Права

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of
the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1
is licensed under the Creative Commons Attribution 4.0 International License available at
https://creativecommons.org/licenses/by/4.0/legalcode.

Русские карточки существ основаны на переводе SRD 5.1 © 2026 Petr Radilov (OmnisGM), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), с правками. [Откуда взяты карточки](tools/srd/README.md).

Из книг, которых нет в SRD, здесь только названия, числа, сроки и страницы. Рисунков игры в Git нет, их права описаны в [NOTICE](packages/ui/NOTICE.md).
