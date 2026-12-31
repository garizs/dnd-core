# Карточки существ SRD 5.1

317 существ: русский текст, блок SRD слово в слово, имена ударов. Всё лежит в одном файле, [src/data/creatureCards.ts](../../src/data/creatureCards.ts). Числа из блоков достаёт [creatures.mjs](../creatures.mjs) и пишет в `src/data/creatures.ts`, руками их не вносят.

## Исправить карточку

```sh
npm run build
node tools/srd/cards.mjs --unpack            # разложить на три файла в ../work/srd
# правка перевода
python3 -B tools/srd/translate.py            # сверить строки и собрать русские карточки
node tools/srd/cards.mjs --pack              # собрать обратно
npm run build
node tools/creatures.mjs                     # числа существ
npm run build
node tools/creatures.mjs --check             # расхождений с книгой нет
```

`translate.py` собирает русские карточки из блоков SRD и 886 готовых фрагментов: [early](early.ru.txt), [late](late.ru.txt), [other](other.ru.txt). Одна строка — номер и перевод. Перевод меняют там. Номера привязаны к порядку английских строк: его стережёт контрольная сумма, и если она не сошлась, перевод сверяют заново. Названия полей, видов и ударов — в [словаре](translation_terms.py), заклинаний — в [spell-names.json](spell-names.json).

| Группа | Страницы SRD | Существ | Фрагментов |
| --- | --- | ---: | ---: |
| early | 261–279, 304–324 | 91 | 334 |
| late | 325–357 | 69 | 271 |
| other | 280–303, 366–403 | 157 | 281 |

Проверка сравнивает порядок чисел, формулы, расстояния, сроки и слова об условиях. Смысл фразы она не понимает: перевод перечитывают глазами.

## Снять блоки заново с PDF

Нужны Python и PyMuPDF 2.1. Обычно это не требуется: блоки уже в репозитории.

```sh
python3 -m pip install "PyMuPDF==2.1"
python3 -B tools/srd/generate.py --fetch --check ../work/srd/monsters.ts
python3 -B tools/srd/test_generate.py -v
```

`--fetch` скачивает [SRD 5.1](https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf), если его ещё нет в `../work/srd`. Скрипт работает только с файлом, у которого сошлась контрольная сумма, записанная в [generate.py](generate.py).

## Что в карточке, а что нет

- Взяты блоки со страниц 261–357, 366–394 и 395–403. Номер страницы относится к заголовку. Облики оборотней и вампира собраны в одно существо, варианты больной крысы и роёв — в текст своего существа.
- Описания без правил, таблицы и заголовки соседних разделов пропущены.
- КД, хиты и скорость — обычной формы, как напечатаны.

## Права

Английский текст — SRD 5.1, Wizards of the Coast, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode). Перевод основан на [OmnisGM Rules](https://rules.omnisgm.com) © 2026 Petr Radilov, [версия 269e35d](https://github.com/OmnisGM-App/OmnisGM-Rules/tree/269e35d671f9aff0f45aeaab74fbd9fd904bc62d/src/dnd/srd-5.1), CC BY 4.0. Формулировки сверены и поправлены. Пометка об этом стоит в самом файле карточек, при распространении её оставляют.
