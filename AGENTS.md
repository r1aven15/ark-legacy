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
