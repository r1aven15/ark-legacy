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

## Визуал v0.3
- Замки: buildCastle() — части мержатся в 3 меша (stone/roof/dark) через mergeIndexed, S=1.52 город / 1.15 аванпост
- Лагеря аборигенов: buildCamp() — шатры + тотем
- Вода: makeCausticsTex() на emissiveMap, offset двигается в render(); пена — RingGeometry по кромке прибрежных тайлов, opacity пульсирует
- Остров: под всеми тайлами цилиндр (0.99/0.74 радиус, h=1.9) в MAT.island, море-плоскость на y=-2.52
- Чипы ресурсов: updateTileChips() (HTML, не 3D) только для hills/desert/ice/lava/mountain, camZoom>=1.45, max 12
- Юниты: scale 1.54/1.62, капюшон у скаута/снайпера, шляпа у колониста, плащ у снайпера
- Не забывать: buildArkMesh() живёт в конце секции городов

## v0.4
- КРИТИЧНО: mergeIndexed(entries, flat) — при flat=true вызывается clearGroups(). Без этого BoxGeometry/CylinderGeometry дают 3-6 групп и в меш попадала только одна грань (замки были «плоские», территория невидима).
- Территория: refreshTerritory() — заливка гексов (opacity .22) + бортики-«заборы» (Box 0.42) только по внешнему краю; хэш по городам + числу explored.
- Церемония: playFoundFx() — 2 кольца + 16 искр + pop города (easeOutBack) + flyTo + bigToast.
- Тап: приоритет врага — nearestFoeAtScreen(46px) и unitAt() проверяются ДО cityAt(); исправлен баг «попадаю в свой город вместо врага».

## v0.5 — глубина
- Животные: makeHorse()+makeDeer(), 7 штук (4 коня/3 оленя) в радиусе 2..7 от старта, бегут от юнитов (ua.threat), охота тапом (+food/+matter), респавн через 3 хода (G.animalRespawn).
- Камера: panBy() — 1:1 в осях камеры (правый/передний вектор), fling-инерция, дабл-тап = зум 3.0/1.5.
- Биомы: BUILD[k].req (массив terr) + BUILD_KEYS расширены (farm/lumber/mine/drill/geoth), cityBiomes(c) для проверки.
- Эпохи: EPOCHS[4], epochIdx() по числу своих не-ковчеговых городов (0/3/5/7), BUILD[k].ep — гейт, checkEpoch() в endTurn.
- Инженер: IMP{...} постройки на гексе, buildImprovement(), openImprove(), рендер refreshImprovements()+makeImp(). Доход идёт в cityYields по t.imp.
- Сохранение: imps[] и epoch в save/load.

## v0.6 — камера 360, инженер, терраформ, атмосфера
- КАМЕРА: applyCamera() ставит camera.position = camTarget + (cos(camYaw),camHeight,sin(camYaw))*camRad. Раньше позиция была ФИКСИРОВАННОЙ (34,58,34), а lookAt(camTarget) — из-за этого при пане карта «поворачивалась». Теперь смещение постоянное.
- camYaw: кнопки #camL/#camR (45°), Q/E, твист двумя пальцами (pinchA).
- panBy: скорость ×1.75.
- ИНЖЕНЕР: раньше в openCity стоял фильтр k==='engineer' (return) — нанять было нельзя. Убрано + стартовый инженер вместо скаута.
- ТЕРРАФОРМ: TERRAFORM{} + terraformTile(), rebuildWorldKeepCamera() (сохраняет camTarget/camZoom/camYaw/selUnit).
- АТМОСФЕРА: PLANETS[i].breath, штраф −40% еды на недышимых, снимается постройкой dome (Купол).
