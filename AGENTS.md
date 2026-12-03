# КОВЧЕГ — заметки

Прототип 3D 4X-стратегии (Three.js r128, один index.html). Русский UI, мобильный + ПК.

## Файлы
- index.html — собранная игра
- build/head.html — разметка, CSS, HUD, меню, Three.js CDN
- build/app_core.js — PLANETS/BIOME/BUILD/UNITS/TECHS/EDICTS/HAZARDS, состояние G, генерация карты, Three.js, камера, ввод
- build/app_world.js — слитые гексы, декор, туман, города, Ковчег, юниты-человечки, подписи, тап
- build/app_game.js — экономика, ходы, стройка, бой, ИИ, катаклизмы, наследие, дипломатия, кампания, сейв
- build/app_ui.js — HUD, шторки, модалки, звук, инициализация

## Сборка
cat build/head.html build/app_core.js build/app_world.js build/app_game.js build/app_ui.js build/tail.html > index.html

## Отладка
G, G.res.matter=500, totalYields(), myArk(), abandonCity(id), buildBeacon(), showStarMap()
Тест: 412x915, #btnNew, #introOk, #bTurn, шторка #sheetClose

## Правила
- Правки только в build/*, потом пересборка index.html
- Гексы слиты в меши по биомам (12 draw calls) — при смене рельефа вызывать refreshTerrain()
- Нет дедлайна: игра спокойная. Режим выживания с таймером — отдельно, позже

## Визуал v0.2 (Hexonia-style)
- Свет: hemi 0.30, sun 0.56 (0xfff4d6), ambient 0.42 (белый), БЕЗ tone mapping — иначе пересвет и потеря цвета
- Гексы: высоты в BIOME.h (0.7..2.1), бортик = open-cylinder 0.2 в MAT.rim (lerp к белому 0.34)
- Туман: белые «облака» (0xcfe4f2) блоками на всю высоту тайла; декор на неразведанных не строится (refreshDecor())
- Юниты: scale 1.32 + спрайт-бейдж с атакой над головой (badgeTex)
- Фон: светлый градиент в CSS, базовая плоскость 0x7fc4dc
- Рельеф: точный состав по весам планеты (sort by hh/mm), не пороги
