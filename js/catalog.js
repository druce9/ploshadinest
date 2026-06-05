export const productTypes = {
      adapterRectParametric: {
        label: "Адаптер прямоугольный параметрический",
        formula: "A x B + 2 x (A x H + B x H) - n x π x r² + n x π x D x L",
        params: [
          { key: "width", label: "Ширина корпуса A", unit: "мм", value: 1000, min: 1 },
          { key: "depth", label: "Глубина корпуса B", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота корпуса H", unit: "мм", value: 400, min: 1 },
          { key: "portCount", label: "Количество патрубков", unit: "шт", value: 1, min: 1, max: 3 },
          { key: "portDiameter", label: "Диаметр патрубка D", unit: "мм", value: 200, min: 1 },
          { key: "portLength", label: "Длина патрубка L", unit: "мм", value: 200, min: 1 },
          { key: "portSide", label: "Сторона патрубков: 1 верх, 2 бок", unit: "", value: 1, min: 1, max: 2 },
          { key: "spacing", label: "Расстояние между патрубками", unit: "мм", value: 300, min: 0 },
          { key: "offsetX", label: "Смещение группы по A", unit: "мм", value: 0, min: -100000 },
          { key: "offsetY", label: "Смещение группы по B/H", unit: "мм", value: 0, min: -100000 }
        ]
      },
      roundDuct: {
        label: "Воздуховод круглый",
        formula: "π x D x L",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 1000, min: 1 }
        ]
      },
      roundSkewDuct: {
        label: "Воздуховод круглый прямошовный со скосом",
        formula: "площадь триангуляции боковой поверхности",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "lengthTop", label: "Верхняя длина H", unit: "мм", value: 1000, min: 1 },
          { key: "lengthBottom", label: "Нижняя длина L", unit: "мм", value: 600, min: 1 }
        ]
      },
      rectDuct: {
        label: "Воздуховод прямоугольный",
        formula: "2 x (A + B) x L",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 1000, min: 1 }
        ]
      },
      rectLDuct: {
        label: "Воздуховод прямоугольный L-образный",
        formula: "2 x (A + B) x L",
        params: [
          { key: "widthA", label: "Сторона сечения A", unit: "мм", value: 500, min: 1 },
          { key: "heightB", label: "Сторона сечения B", unit: "мм", value: 400, min: 1 },
          { key: "lengthL", label: "Длина L", unit: "мм", value: 1000, min: 1 }
        ]
      },
      rectDuctTakeoffParametric: {
        label: "Воздуховод прямоугольный с врезкой параметрический",
        formula: "2 x (A + B) x L - Sотв + Sврезки",
        params: [
          { key: "mainHeightA", label: "Высота воздуховода A", unit: "мм", value: 500, min: 1 },
          { key: "mainWidthB", label: "Ширина воздуховода B", unit: "мм", value: 400, min: 1 },
          { key: "mainLengthL", label: "Длина воздуховода L", unit: "мм", value: 1000, min: 1 },
          { key: "takeoffShape", label: "Тип врезки: 1 круглая, 2 прямоугольная", unit: "", value: 1, min: 1, max: 2 },
          { key: "takeoffHeightH", label: "Высота врезки H", unit: "мм", value: 250, min: 1 },
          { key: "roundDiameterD", label: "Диаметр круглой врезки D", unit: "мм", value: 250, min: 1 },
          { key: "rectWidthA1", label: "Ширина прямоугольной врезки A1", unit: "мм", value: 300, min: 1 },
          { key: "rectHeightB1", label: "Высота прямоугольной врезки B1", unit: "мм", value: 200, min: 1 },
          { key: "offsetA2", label: "Отступ A2", unit: "мм", value: 150, min: 0 },
          { key: "offsetB2", label: "Отступ B2", unit: "мм", value: 100, min: 0 }
        ]
      },
      rectSkewDuct: {
        label: "Воздуховод прямоугольный со скосом",
        formula: "площадь триангуляции 4 боковых граней",
        params: [
          { key: "heightA", label: "Высота A", unit: "мм", value: 500, min: 1 },
          { key: "widthB", label: "Ширина B", unit: "мм", value: 400, min: 1 },
          { key: "lengthTopH", label: "Верхняя длина H", unit: "мм", value: 1000, min: 1 },
          { key: "lengthBottomL", label: "Нижняя длина L", unit: "мм", value: 600, min: 1 }
        ]
      },
      roundElbow: {
        label: "Отвод круглый",
        formula: "π x D x (R x α + A + A1)",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "straightA", label: "Прямой участок A", unit: "мм", value: 0, min: 0 },
          { key: "radius", label: "Радиус оси R", unit: "мм", value: 315, min: 1 },
          { key: "angle", label: "Угол α", unit: "град", value: 90, min: 1, max: 180 },
          { key: "straightA1", label: "Прямой участок A1", unit: "мм", value: 0, min: 0 }
        ]
      },
      roundSkewElbow: {
        label: "Отвод круглый скошенный",
        formula: "площадь триангуляции боковой поверхности",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "straightA", label: "Прямой участок A", unit: "мм", value: 35, min: 0 },
          { key: "radius", label: "Радиус оси R", unit: "мм", value: 315, min: 1 },
          { key: "angle", label: "Угол поворота α", unit: "град", value: 90, min: 1, max: 180 },
          { key: "skewAngle1", label: "Угол 1", unit: "град", value: 15, min: 0, max: 80 }
        ]
      },
      rectElbow: {
        label: "Отвод прямоугольный",
        formula: "2 x (A + B) x R x α",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "h1", label: "H1 / нижнее удлинение", unit: "мм", value: 175, min: 31 },
          { key: "h2", label: "H2 / верхнее удлинение", unit: "мм", value: 175, min: 31 },
          { key: "angle", label: "Угол α", unit: "град", value: 90, min: 1, max: 179 },
          { key: "shelfL", label: "Размер L / входное удлинение", unit: "мм", value: 30, min: 0 },
          { key: "innerH", label: "Размер H / выходное удлинение", unit: "мм", value: 30, min: 0 },
          { key: "execution", label: "Исполнение: 1 радиусное, 2 с полками", unit: "", value: 1, min: 1, max: 2 }
        ]
      },
      rectSkewElbow: {
        label: "Отвод прямоугольный скошенный",
        formula: "площадь триангуляции",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "radius", label: "Радиус R", unit: "мм", value: 150, min: 0 },
          { key: "h", label: "Участок H", unit: "мм", value: 100, min: 0 },
          { key: "l", label: "Участок L", unit: "мм", value: 100, min: 0 },
          { key: "angle1", label: "Угол 1", unit: "град", value: 90, min: 1, max: 179 },
          { key: "angle2", label: "Угол 2", unit: "град", value: 45, min: 1, max: 89 }
        ]
      },
      roundReducer: {
        label: "Переход круглый",
        formula: "π x (r1 + r2) x s",
        params: [
          { key: "diameter1", label: "Диаметр D1", unit: "мм", value: 400, min: 1 },
          { key: "diameter2", label: "Диаметр D2", unit: "мм", value: 250, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 600, min: 1 },
          { key: "straightA", label: "Левый прямой участок A", unit: "мм", value: 60, min: 0 },
          { key: "straightA1", label: "Правый прямой участок A1", unit: "мм", value: 60, min: 0 }
        ]
      },
      roundEccentricReducer: {
        label: "Переход круглый односторонний",
        formula: "площадь триангуляции",
        params: [
          { key: "diameter1", label: "Диаметр D1", unit: "мм", value: 400, min: 1 },
          { key: "diameter2", label: "Диаметр D2", unit: "мм", value: 250, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 600, min: 1 },
          { key: "straightA", label: "Левый прямой участок A", unit: "мм", value: 60, min: 0 },
          { key: "straightA1", label: "Правый прямой участок A1", unit: "мм", value: 60, min: 0 }
        ]
      },
      rectReducer: {
        label: "Переход прямоугольный",
        formula: "сумма 4 трапеций",
        params: [
          { key: "width1", label: "Ширина A1", unit: "мм", value: 600, min: 1 },
          { key: "height1", label: "Высота B1", unit: "мм", value: 400, min: 1 },
          { key: "width2", label: "Ширина A2", unit: "мм", value: 400, min: 1 },
          { key: "height2", label: "Высота B2", unit: "мм", value: 250, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 700, min: 1 }
        ]
      },
      rectOffsetReducer: {
        label: "Переход прямоугольный смещенный",
        formula: "площадь триангуляции 4 граней с прямыми участками",
        params: [
          { key: "height1", label: "A высота входа", unit: "мм", value: 400, min: 1 },
          { key: "width1", label: "B ширина входа", unit: "мм", value: 500, min: 1 },
          { key: "height2", label: "A1 высота выхода", unit: "мм", value: 250, min: 1 },
          { key: "width2", label: "B1 ширина выхода", unit: "мм", value: 300, min: 1 },
          { key: "offsetA2", label: "A2 смещение по вертикали", unit: "мм", value: 75, min: -100000 },
          { key: "offsetB2", label: "B2 смещение по горизонтали", unit: "мм", value: 100, min: -100000 },
          { key: "length", label: "L общая длина", unit: "мм", value: 600, min: 1 },
          { key: "straightH", label: "H прямой участок входа", unit: "мм", value: 100, min: 0 },
          { key: "straightH1", label: "H1 прямой участок выхода", unit: "мм", value: 100, min: 0 }
        ]
      },
      rectReducerTypes: {
        label: "Переход прямоугольный тип 1-4",
        formula: "площадь триангуляции 4 граней",
        params: [
          { key: "type", label: "Тип: 1 верх-лево, 2 верх-центр, 3 верх-право, 4 центр", unit: "", value: 1, min: 1, max: 4 },
          { key: "width1", label: "Входная ширина B", unit: "мм", value: 500, min: 1 },
          { key: "height1", label: "Входная высота A", unit: "мм", value: 400, min: 1 },
          { key: "width2", label: "Выходная ширина B1", unit: "мм", value: 300, min: 1 },
          { key: "height2", label: "Выходная высота A1", unit: "мм", value: 250, min: 1 },
          { key: "length", label: "Общая длина L", unit: "мм", value: 600, min: 1 },
          { key: "straightH", label: "Прямой участок входа H", unit: "мм", value: 100, min: 0 },
          { key: "straightH1", label: "Прямой участок выхода H1", unit: "мм", value: 100, min: 0 }
        ]
      },
      roundRect: {
        label: "Переход круг-прямоугольник",
        formula: "площадь триангуляции",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 600, min: 1 }
        ]
      },
      roundRectOffset: {
        label: "Переход прямоугольный на круглый смещенный",
        formula: "площадь триангуляции с прямыми участками",
        params: [
          { key: "height", label: "A высота входа", unit: "мм", value: 400, min: 1 },
          { key: "width", label: "B ширина входа", unit: "мм", value: 500, min: 1 },
          { key: "diameter", label: "D диаметр выхода", unit: "мм", value: 250, min: 1 },
          { key: "offsetA1", label: "A1 смещение по вертикали", unit: "мм", value: 75, min: -100000 },
          { key: "offsetB1", label: "B1 смещение по горизонтали", unit: "мм", value: 125, min: -100000 },
          { key: "length", label: "L общая длина", unit: "мм", value: 600, min: 1 },
          { key: "straightH", label: "H прямой участок входа", unit: "мм", value: 100, min: 0 },
          { key: "straightH1", label: "H1 прямой участок выхода", unit: "мм", value: 100, min: 0 }
        ]
      },
      rectToRoundTypes: {
        label: "Переход прямоугольный на круглый тип 1-4",
        formula: "площадь триангуляции",
        params: [
          { key: "type", label: "Тип: 1 верх-лево, 2 верх-центр, 3 верх-право, 4 центр", unit: "", value: 1, min: 1, max: 4 },
          { key: "width", label: "Ширина входа B", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота входа A", unit: "мм", value: 400, min: 1 },
          { key: "diameter", label: "Диаметр выхода D", unit: "мм", value: 315, min: 1 },
          { key: "length", label: "Общая длина L", unit: "мм", value: 500, min: 1 },
          { key: "straightH", label: "Прямой участок входа H", unit: "мм", value: 100, min: 0 },
          { key: "straightH1", label: "Прямой участок выхода H1", unit: "мм", value: 100, min: 0 }
        ]
      },
      sandwichRoundDuct: {
        label: "Сендвич-воздуховод круглый",
        formula: "π x (Dвн + Dнар) x L",
        params: [
          { key: "diameter", label: "Внутренний диаметр D1", unit: "мм", value: 315, min: 1 },
          { key: "insulation", label: "Толщина утеплителя", unit: "мм", value: 50, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 1000, min: 1 }
        ]
      },
      sandwichRectDuct: {
        label: "Сендвич-воздуховод прямоугольный",
        formula: "2 x (A+B+Aнар+Bнар) x L",
        params: [
          { key: "width", label: "Внутренняя ширина A1", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Внутренняя высота B1", unit: "мм", value: 300, min: 1 },
          { key: "insulation", label: "Толщина утеплителя", unit: "мм", value: 50, min: 1 },
          { key: "length", label: "Длина L", unit: "мм", value: 1000, min: 1 }
        ]
      },
      sandwichRoundElbow: {
        label: "Сендвич-отвод круглый",
        formula: "π x (Dвн + Dнар) x R x α",
        params: [
          { key: "diameter", label: "Внутренний диаметр D1", unit: "мм", value: 315, min: 1 },
          { key: "insulation", label: "Толщина утеплителя", unit: "мм", value: 50, min: 1 },
          { key: "radius", label: "Радиус оси R", unit: "мм", value: 450, min: 1 },
          { key: "angle", label: "Угол α", unit: "град", value: 90, min: 1, max: 180 }
        ]
      },
      sandwichRoundTee: {
        label: "Сендвич-тройник круглый",
        formula: "наружная + внутренняя поверхность патрубков",
        params: [
          { key: "mainDiameter", label: "Внутренний диаметр магистрали D1", unit: "мм", value: 315, min: 1 },
          { key: "mainLength", label: "Длина магистрали L", unit: "мм", value: 800, min: 1 },
          { key: "branchDiameter", label: "Внутренний диаметр ответвления D2", unit: "мм", value: 250, min: 1 },
          { key: "branchLength", label: "Длина ответвления L1", unit: "мм", value: 400, min: 1 },
          { key: "insulation", label: "Толщина утеплителя", unit: "мм", value: 50, min: 1 },
          { key: "branchCount", label: "Количество ответвлений", unit: "шт", value: 1, min: 1, max: 4 }
        ]
      },
      roundTakeoff: {
        label: "Врезка круглая",
        formula: "площадь врезки по триангуляции + отбортовка 15 мм",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 200, min: 1 },
          { key: "saddleHeight", label: "Седловая часть H", unit: "мм", value: 120, min: 1 },
          { key: "straightHeight", label: "Прямой участок A", unit: "мм", value: 120, min: 0 },
          { key: "angle", label: "Угол", unit: "град", value: 45, min: 15, max: 90 }
        ]
      },
      roundCollarTakeoff: {
        label: "Врезка круглая воротниковая",
        formula: "площадь врезки по триангуляции + площадь пластины с вырезом",
        params: [
          { key: "mainDiameter", label: "Диаметр основного воздуховода D", unit: "мм", value: 400, min: 1 },
          { key: "plateLength", label: "Длина пластины L", unit: "мм", value: 600, min: 1 },
          { key: "branchDiameter", label: "Диаметр врезки D1", unit: "мм", value: 200, min: 1 },
          { key: "saddleHeight", label: "Высота седловой части H", unit: "мм", value: 120, min: 1 },
          { key: "straightHeight", label: "Прямой участок A", unit: "мм", value: 100, min: 0 },
          { key: "angle", label: "Угол", unit: "град", value: 90, min: 15, max: 90 }
        ]
      },
      roundTakeoffPlate: {
        label: "Врезка круглая с пластиной",
        formula: "π x D x (H + A1) + A x B - π x r²",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 200, min: 1 },
          { key: "saddleHeight", label: "Нижняя часть H", unit: "мм", value: 80, min: 1 },
          { key: "straightHeight", label: "Прямой участок A1", unit: "мм", value: 120, min: 0 },
          { key: "plateWidth", label: "Длина пластины A", unit: "мм", value: 400, min: 1 },
          { key: "plateHeight", label: "Ширина пластины B", unit: "мм", value: 300, min: 1 }
        ]
      },
      roundCapTakeoff: {
        label: "Заглушка круглая с врезкой",
        formula: "Sзаглушки + Sборта - Sотверстия + Sврезки",
        params: [
          { key: "diameter", label: "Диаметр заглушки D", unit: "мм", value: 315, min: 1 },
          { key: "lengthL", label: "Высота борта L", unit: "мм", value: 30, min: 0 },
          { key: "takeoffShape", label: "Тип врезки: 1 круглая, 2 прямоугольная", unit: "", value: 1, min: 1, max: 2 },
          { key: "takeoffDiameter", label: "Диаметр круглой врезки d", unit: "мм", value: 160, min: 1 },
          { key: "takeoffRectA", label: "Ширина прямоугольной врезки A", unit: "мм", value: 180, min: 1 },
          { key: "takeoffRectB", label: "Высота прямоугольной врезки B", unit: "мм", value: 140, min: 1 },
          { key: "takeoffHeightH", label: "Высота врезки H", unit: "мм", value: 200, min: 1 }
        ]
      },
      rectTakeoff: {
        label: "Врезка прямоугольная",
        formula: "2 x (A + B) x H + 2 x (A + B) x A1",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 300, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 200, min: 1 },
          { key: "depthH", label: "Высота H", unit: "мм", value: 250, min: 1 },
          { key: "flangeA1", label: "Отбортовка A1", unit: "мм", value: 30, min: 0 }
        ]
      },
      rectAdjustableFlangeTakeoff: {
        label: "Врезка прямоугольная с настраиваемой отбортовкой",
        formula: "2 x (A + B) x H + Sотбортовок по исполнению",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 300, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 200, min: 1 },
          { key: "depthH", label: "Высота H", unit: "мм", value: 250, min: 1 },
          { key: "flangeA1", label: "Отбортовка A1", unit: "мм", value: 30, min: 0 },
          { key: "variant", label: "Исполнение 1..5", unit: "", value: 1, min: 1, max: 5 }
        ]
      },
      rectBootTakeoff: {
        label: "Врезка прямоугольная \"Сапог\"",
        formula: "площадь сапога по триангуляции + отбортовка",
        params: [
          { key: "width", label: "Ширина B", unit: "мм", value: 500, min: 1 },
          { key: "depth", label: "Глубина A", unit: "мм", value: 300, min: 1 },
          { key: "heightH", label: "Высота H", unit: "мм", value: 300, min: 1 },
          { key: "topHeightH1", label: "Верхняя прямая часть H1", unit: "мм", value: 50, min: 0 },
          { key: "flangeA1", label: "Отбортовка A1", unit: "мм", value: 30, min: 0 },
          { key: "variant", label: "Исполнение: 1 прямой скос, 2 радиус", unit: "", value: 1, min: 1, max: 2 },
          { key: "slopeLengthL", label: "Длина скоса L", unit: "мм", value: 250, min: 0 },
          { key: "radiusR", label: "Радиус R", unit: "мм", value: 250, min: 1 }
        ]
      },
      rectTakeoffPlate: {
        label: "Врезка прямоугольная с пластиной",
        formula: "2 x (A + B) x H + Aпл x Bпл",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 300, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 200, min: 1 },
          { key: "heightH", label: "Высота H", unit: "мм", value: 250, min: 1 },
          { key: "plateWidth", label: "Ширина пластины", unit: "мм", value: 500, min: 1 },
          { key: "plateHeight", label: "Высота пластины", unit: "мм", value: 400, min: 1 }
        ]
      },
      rectCollarPlateTakeoff: {
        label: "Врезка прямоугольная воротниковая с пластиной",
        formula: "2 x (A + B) x H + Sпластины - A x B",
        params: [
          { key: "widthA", label: "Ширина врезки A", unit: "мм", value: 300, min: 1 },
          { key: "lengthB", label: "Длина врезки B", unit: "мм", value: 200, min: 1 },
          { key: "heightH", label: "Высота врезки H", unit: "мм", value: 250, min: 1 },
          { key: "diameterD", label: "Диаметр D", unit: "мм", value: 400, min: 1 },
          { key: "padA1", label: "Добор по радиусу A1", unit: "мм", value: 40, min: 0 },
          { key: "padB1", label: "Добор по длине B1", unit: "мм", value: 40, min: 0 }
        ]
      },
      slotTakeoff: {
        label: "Врезка для щелевых решеток",
        formula: "2 x (B+16 + H) x (A+3) + Sотбортовок/пластины",
        params: [
          { key: "heightA", label: "Размер A", unit: "мм", value: 80, min: 1 },
          { key: "lengthB", label: "Размер B", unit: "мм", value: 600, min: 1 },
          { key: "flangeA1", label: "Отбортовка A1", unit: "мм", value: 30, min: 0 },
          { key: "depthH", label: "Глубина H", unit: "мм", value: 150, min: 1 },
          { key: "plateDiameterD", label: "Диаметр изогнутой пластины D", unit: "мм", value: 250, min: 1 },
          { key: "hasCurvedPlate", label: "Исполнение с изогнутой пластиной: 1 да, 0 нет", unit: "", value: 0, min: 0, max: 1 }
        ]
      },
      roundCap: {
        label: "Заглушка круглая",
        formula: "π x r² + π x D x L",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "lengthL", label: "Высота борта L", unit: "мм", value: 30, min: 0 }
        ]
      },
      roundCapDrain: {
        label: "Заглушка круглая с конденсатоотводчиком",
        formula: "π x r² + π x D x L + π x Rз x s",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "lengthL", label: "Высота борта L", unit: "мм", value: 30, min: 0 },
          { key: "hoodHeightH", label: "Высота зонтика H", unit: "мм", value: 40, min: 0 }
        ]
      },
      roundCapMesh: {
        label: "Заглушка круглая с сеткой",
        formula: "π x r² + π x D x L",
        params: [
          { key: "diameter", label: "Диаметр D", unit: "мм", value: 315, min: 1 },
          { key: "lengthL", label: "Высота борта L", unit: "мм", value: 30, min: 0 }
        ]
      },
      rectCap: {
        label: "Заглушка прямоугольная",
        formula: "A x B + 2 x (A + B) x H",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "rim", label: "Высота борта H", unit: "мм", value: 30, min: 0 }
        ]
      },
      rectCapDrain: {
        label: "Заглушка прямоугольная с конденсатоотводчиком",
        formula: "A x B + 2 x (A + B) x H + Sзонтика",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "rim", label: "Высота борта H", unit: "мм", value: 30, min: 0 },
          { key: "hoodHeight", label: "Высота зонтика H1", unit: "мм", value: 60, min: 0 }
        ]
      },
      rectCapRoundTakeoff: {
        label: "Заглушка прямоугольная с круглой врезкой",
        formula: "A x B - π x r² + 2 x (A + B) x H + π x D x L",
        params: [
          { key: "width", label: "Ширина заглушки A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота заглушки B", unit: "мм", value: 300, min: 1 },
          { key: "rim", label: "Высота борта H", unit: "мм", value: 30, min: 0 },
          { key: "diameter", label: "Диаметр врезки D", unit: "мм", value: 200, min: 1 },
          { key: "takeoffLength", label: "Длина врезки L", unit: "мм", value: 200, min: 0 }
        ]
      },
      rectCapRectTakeoff: {
        label: "Заглушка прямоугольная с прямоугольной врезкой",
        formula: "A x B - A1 x B1 + 2 x (A + B) x H + 2 x (A1 + B1) x L",
        params: [
          { key: "width", label: "Ширина заглушки A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота заглушки B", unit: "мм", value: 300, min: 1 },
          { key: "rim", label: "Высота борта H", unit: "мм", value: 30, min: 0 },
          { key: "takeoffWidth", label: "Ширина врезки A1", unit: "мм", value: 220, min: 1 },
          { key: "takeoffHeight", label: "Высота врезки B1", unit: "мм", value: 160, min: 1 },
          { key: "takeoffLength", label: "Длина врезки L", unit: "мм", value: 200, min: 0 }
        ]
      },
      rectCapMesh: {
        label: "Заглушка прямоугольная с сеткой",
        formula: "A x B + 2 x (A + B) x H",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 },
          { key: "rim", label: "Высота борта H", unit: "мм", value: 30, min: 0 }
        ]
      },
      roundSheet: {
        label: "Лист круглый",
        formula: "π x r² - Sотверстия",
        params: [
          { key: "diameter", label: "Диаметр листа D", unit: "мм", value: 500, min: 1 },
          { key: "holeMode", label: "Отверстие: 0 нет, 1 круглое, 2 прямоугольное", unit: "", value: 0, min: 0, max: 2 },
          { key: "holeDiameter", label: "Диаметр круглого отверстия", unit: "мм", value: 200, min: 1 },
          { key: "holeWidth", label: "Ширина прямоугольного отверстия", unit: "мм", value: 250, min: 1 },
          { key: "holeHeight", label: "Высота прямоугольного отверстия", unit: "мм", value: 160, min: 1 }
        ]
      },
      rectSheet: {
        label: "Лист прямоугольный",
        formula: "A x B",
        params: [
          { key: "width", label: "Ширина A", unit: "мм", value: 500, min: 1 },
          { key: "height", label: "Высота B", unit: "мм", value: 300, min: 1 }
        ]
      },
      rectHood: {
        label: "Зонт прямоугольный",
        formula: "корпус зонта + борт",
        params: [
          { key: "baseWidth", label: "Нижняя ширина A", unit: "мм", value: 1000, min: 1 },
          { key: "baseDepth", label: "Нижняя глубина B", unit: "мм", value: 700, min: 1 },
          { key: "topWidth", label: "Верхняя ширина A1", unit: "мм", value: 500, min: 1 },
          { key: "topDepth", label: "Верхняя глубина B1", unit: "мм", value: 350, min: 1 },
          { key: "height", label: "Высота H", unit: "мм", value: 500, min: 1 },
          { key: "rim", label: "Борт W", unit: "мм", value: 80, min: 0 }
        ]
      },
      rectHoodZvo1: {
        label: "Зонт прямоугольный вытяжной ZVO-1",
        formula: "A x B - n x π x r² + 2 x B x (H1 + √((A/2)² + (H-H1)²)) + 120 x B + n x π x D x L",
        params: [
          { key: "topA", label: "Верхний размер A", unit: "мм", value: 1000, min: 1 },
          { key: "topB", label: "Верхний размер B", unit: "мм", value: 700, min: 1 },
          { key: "heightH", label: "Общая высота H", unit: "мм", value: 500, min: 1 },
          { key: "straightH1", label: "Прямая часть H1", unit: "мм", value: 120, min: 0 },
          { key: "roundCount", label: "Количество круглых врезок", unit: "шт", value: 1, min: 1, max: 3 },
          { key: "roundDiameter", label: "Диаметр врезки D", unit: "мм", value: 250, min: 1 },
          { key: "takeoffLength", label: "Высота врезки L", unit: "мм", value: 250, min: 1 },
          { key: "spacing", label: "Расстояние между врезками", unit: "мм", value: 300, min: 0 }
        ]
      },
      rectHoodZvo2: {
        label: "Зонт прямоугольный вытяжной ZVO-2",
        formula: "A1 x B - n x π x r² + 2 x Sпрофиля + 2 x B x H + 120 x B + n x π x D x L",
        params: [
          { key: "bottomA", label: "Нижний размер A", unit: "мм", value: 1200, min: 1 },
          { key: "topA1", label: "Верхний размер A1", unit: "мм", value: 1000, min: 1 },
          { key: "sizeB", label: "Размер B", unit: "мм", value: 700, min: 1 },
          { key: "heightH", label: "Общая высота H", unit: "мм", value: 500, min: 1 },
          { key: "straightH1", label: "Прямая часть H1", unit: "мм", value: 120, min: 0 },
          { key: "roundCount", label: "Количество круглых врезок", unit: "шт", value: 1, min: 1, max: 3 },
          { key: "roundDiameter", label: "Диаметр врезки D", unit: "мм", value: 250, min: 1 },
          { key: "takeoffLength", label: "Высота врезки L", unit: "мм", value: 250, min: 1 },
          { key: "spacing", label: "Расстояние между врезками", unit: "мм", value: 300, min: 0 }
        ]
      },
      rectHoodZvp1: {
        label: "Зонт прямоугольный вытяжной ZVP-1",
        formula: "A x B - n x π x r² + 2 x Sпрофиля + B x H + B x H1 + B x Sнаклона + 120 x B + n x π x D x L",
        params: [
          { key: "sizeA", label: "Размер A", unit: "мм", value: 1000, min: 1 },
          { key: "sizeB", label: "Размер B", unit: "мм", value: 700, min: 1 },
          { key: "heightH", label: "Общая высота H", unit: "мм", value: 500, min: 1 },
          { key: "straightH1", label: "Прямая часть H1", unit: "мм", value: 120, min: 0 },
          { key: "roundCount", label: "Количество круглых врезок", unit: "шт", value: 1, min: 1, max: 3 },
          { key: "roundDiameter", label: "Диаметр врезки D", unit: "мм", value: 250, min: 1 },
          { key: "takeoffLength", label: "Высота врезки L", unit: "мм", value: 250, min: 1 },
          { key: "spacing", label: "Расстояние между врезками", unit: "мм", value: 300, min: 0 }
        ]
      },
      rectHoodZvp2: {
        label: "Зонт прямоугольный вытяжной ZVP-2",
        formula: "A1 x B - n x π x r² + 2 x Sпрофиля + B x H + B x H1 + 120 x B + n x π x D x L",
        params: [
          { key: "sizeA", label: "Размер A", unit: "мм", value: 1000, min: 1 },
          { key: "topA1", label: "Верхний размер A1", unit: "мм", value: 700, min: 1 },
          { key: "sizeB", label: "Размер B", unit: "мм", value: 700, min: 1 },
          { key: "heightH", label: "Общая высота H", unit: "мм", value: 500, min: 1 },
          { key: "straightH1", label: "Прямая часть H1", unit: "мм", value: 120, min: 0 },
          { key: "roundCount", label: "Количество круглых врезок", unit: "шт", value: 1, min: 1, max: 3 },
          { key: "roundDiameter", label: "Диаметр врезки D", unit: "мм", value: 250, min: 1 },
          { key: "takeoffLength", label: "Высота врезки L", unit: "мм", value: 250, min: 1 },
          { key: "spacing", label: "Расстояние между врезками", unit: "мм", value: 300, min: 0 }
        ]
      },
      rectHoodTakeoffs: {
        label: "Зонт прямоугольный с врезками",
        formula: "корпус зонта + врезки",
        params: [
          { key: "baseWidth", label: "Нижняя ширина A", unit: "мм", value: 1000, min: 1 },
          { key: "baseDepth", label: "Нижняя глубина B", unit: "мм", value: 700, min: 1 },
          { key: "topWidth", label: "Верхняя ширина A1", unit: "мм", value: 500, min: 1 },
          { key: "topDepth", label: "Верхняя глубина B1", unit: "мм", value: 350, min: 1 },
          { key: "insetH1", label: "Смещение H1 от верхней грани B", unit: "мм", value: 0, min: 0 },
          { key: "insetH2", label: "Смещение H2 от левой грани A", unit: "мм", value: 0, min: 0 },
          { key: "height", label: "Высота H", unit: "мм", value: 500, min: 1 },
          { key: "rim", label: "Борт W", unit: "мм", value: 80, min: 0 },
          { key: "roundCount", label: "Круглых врезок", unit: "шт", value: 1, min: 0, max: 3 },
          { key: "roundDiameter", label: "Диаметр круглой врезки", unit: "мм", value: 250, min: 1 },
          { key: "rectCount", label: "Прямоугольных врезок", unit: "шт", value: 0, min: 0, max: 3 },
          { key: "rectWidth", label: "Ширина прямоугольной врезки", unit: "мм", value: 300, min: 1 },
          { key: "rectHeight", label: "Высота прямоугольной врезки", unit: "мм", value: 200, min: 1 },
          { key: "takeoffLength", label: "Высота врезки L", unit: "мм", value: 250, min: 1 },
          { key: "spacing", label: "Расстояние между врезками", unit: "мм", value: 300, min: 0 }
        ]
      },
      roundTee: {
        label: "Тройник/крестовина круглая",
        formula: "сумма поверхностей патрубков",
        params: [
          { key: "mainDiameter", label: "Диаметр магистрали D", unit: "мм", value: 315, min: 1 },
          { key: "mainLength", label: "Длина магистрали L", unit: "мм", value: 800, min: 1 },
          { key: "branchDiameter", label: "Диаметр ответвления D1", unit: "мм", value: 250, min: 1 },
          { key: "branchLength", label: "Длина ответвления L1", unit: "мм", value: 400, min: 1 },
          { key: "branchCount", label: "Количество ответвлений", unit: "шт", value: 1, min: 1, max: 4 },
          { key: "branchAngle", label: "Угол ответвления", unit: "град", value: 90, min: 15, max: 90 }
        ]
      },
      roundSimpleTee: {
        label: "Тройник круглый",
        formula: "площадь триангуляции круглого тройника",
        params: [
          { key: "mainDiameter", label: "D диаметр основы", unit: "мм", value: 315, min: 1 },
          { key: "centerLength", label: "L длина центра", unit: "мм", value: 400, min: 1 },
          { key: "sideNeckA", label: "A боковые шейки", unit: "мм", value: 60, min: 0 },
          { key: "branchDiameter", label: "D1 диаметр врезки", unit: "мм", value: 200, min: 1 },
          { key: "branchHeightH", label: "H высота врезки", unit: "мм", value: 100, min: 0 },
          { key: "branchNeckA1", label: "A1 шейка врезки", unit: "мм", value: 60, min: 0 }
        ]
      },
      roundObliqueTee: {
        label: "Тройник круглый косой",
        formula: "площадь триангуляции косого круглого тройника",
        params: [
          { key: "mainDiameter", label: "D диаметр основы", unit: "мм", value: 315, min: 1 },
          { key: "centerLength", label: "L длина центра", unit: "мм", value: 400, min: 1 },
          { key: "sideNeckA", label: "A боковые шейки", unit: "мм", value: 60, min: 0 },
          { key: "branchAngle", label: "Угол врезки", unit: "град", value: 45, min: 15, max: 90 },
          { key: "branchDiameter", label: "D1 диаметр врезки", unit: "мм", value: 200, min: 1 },
          { key: "branchHeightH", label: "H высота врезки", unit: "мм", value: 100, min: 0 },
          { key: "branchNeckA1", label: "A1 шейка врезки", unit: "мм", value: 60, min: 0 }
        ]
      },
      roundTransitionTee: {
        label: "Тройник переход круглый",
        formula: "площадь триангуляции переходного круглого тройника",
        params: [
          { key: "leftDiameter", label: "D левый диаметр", unit: "мм", value: 500, min: 1 },
          { key: "rightDiameter", label: "D1 правый диаметр", unit: "мм", value: 380, min: 1 },
          { key: "centerLength", label: "L длина центра", unit: "мм", value: 900, min: 1 },
          { key: "sideNeckA", label: "A боковые шейки", unit: "мм", value: 90, min: 0 },
          { key: "branchAngle", label: "Угол врезки", unit: "град", value: 42, min: 15, max: 90 },
          { key: "branchDiameter", label: "D2 диаметр врезки", unit: "мм", value: 300, min: 1 },
          { key: "branchHeightH", label: "H высота врезки", unit: "мм", value: 200, min: 0 },
          { key: "branchNeckA1", label: "A1 шейка врезки", unit: "мм", value: 80, min: 0 }
        ]
      },
      roundRectCenterTee: {
        label: "Тройник круглый с прямоугольным центральным сечением",
        formula: "площадь триангуляции круглой магистрали с прямоугольной врезкой",
        params: [
          { key: "mainDiameter", label: "D диаметр основы", unit: "мм", value: 315, min: 1 },
          { key: "centerLength", label: "L длина центра", unit: "мм", value: 400, min: 1 },
          { key: "sideNeckA", label: "A боковые шейки", unit: "мм", value: 60, min: 0 },
          { key: "rectLengthA", label: "A длина врезки", unit: "мм", value: 220, min: 1 },
          { key: "rectWidthB", label: "B ширина врезки", unit: "мм", value: 140, min: 1 },
          { key: "branchHeightH", label: "H высота врезки", unit: "мм", value: 100, min: 0 },
          { key: "offsetH1", label: "H1 смещение по длине", unit: "мм", value: 120, min: 0 },
          { key: "offsetH2", label: "H2 смещение по ширине", unit: "мм", value: 40, min: 0 }
        ]
      },
      roundCross: {
        label: "Крестовина круглая",
        formula: "площадь триангуляции круглой крестовины",
        params: [
          { key: "mainDiameter", label: "D диаметр основы", unit: "мм", value: 315, min: 1 },
          { key: "centerLength", label: "L длина центра", unit: "мм", value: 400, min: 1 },
          { key: "sideNeckA", label: "A боковые шейки", unit: "мм", value: 60, min: 0 },
          { key: "topDiameter", label: "D1 диаметр верхний", unit: "мм", value: 200, min: 1 },
          { key: "topHeightH", label: "H высота верхней врезки", unit: "мм", value: 100, min: 0 },
          { key: "topNeckA1", label: "A1 шейка верхняя", unit: "мм", value: 60, min: 0 },
          { key: "bottomDiameter", label: "D2 диаметр нижний", unit: "мм", value: 200, min: 1 },
          { key: "bottomHeightH2", label: "H2 высота нижней врезки", unit: "мм", value: 100, min: 0 },
          { key: "bottomNeckA2", label: "A2 шейка нижняя", unit: "мм", value: 60, min: 0 }
        ]
      },
      rectTee: {
        label: "Тройник прямоугольный",
        formula: "площадь CSG-оболочки прямоугольного тройника",
        params: [
          { key: "lengthL", label: "L общая длина", unit: "мм", value: 600, min: 1 },
          { key: "leftHeightA1", label: "A1 высота слева", unit: "мм", value: 200, min: 1 },
          { key: "rightHeightA", label: "A высота справа", unit: "мм", value: 250, min: 1 },
          { key: "depthB", label: "B глубина", unit: "мм", value: 300, min: 1 },
          { key: "branchOffsetH1", label: "H1 отступ справа", unit: "мм", value: 150, min: 0 },
          { key: "branchWidthA2", label: "A2 ширина врезки", unit: "мм", value: 200, min: 1 },
          { key: "branchHeightH", label: "H высота врезки", unit: "мм", value: 150, min: 1 },
          { key: "radiusR", label: "R радиус скругления", unit: "мм", value: 100, min: 0 }
        ]
      },
      roundOffsetAssembly: {
        label: "Утка круглая",
        formula: "площадь лофта круглого смещенного перехода",
        params: [
          { key: "diameter", label: "D диаметр", unit: "мм", value: 600, min: 1 },
          { key: "offsetT", label: "t смещение осей", unit: "мм", value: 170, min: -100000 },
          { key: "straightA", label: "A концевой участок", unit: "мм", value: 90, min: 0 },
          { key: "straightH", label: "H левый прямой участок", unit: "мм", value: 150, min: 0 },
          { key: "length", label: "L длина перехода", unit: "мм", value: 850, min: 1 },
          { key: "straightH1", label: "H1 правый прямой участок", unit: "мм", value: 150, min: 0 }
        ]
      },
      rectOffsetAssembly: {
        label: "Утка прямоугольная",
        formula: "площадь оболочки прямоугольного смещенного воздуховода",
        params: [
          { key: "heightA", label: "A высота сечения", unit: "мм", value: 320, min: 1 },
          { key: "widthB", label: "B ширина сечения", unit: "мм", value: 520, min: 1 },
          { key: "offsetT", label: "t смещение осей", unit: "мм", value: 230, min: 0 },
          { key: "length", label: "L общая длина", unit: "мм", value: 1100, min: 1 },
          { key: "straightH", label: "H прямой участок", unit: "мм", value: 150, min: 0 },
          { key: "straightH1", label: "H1 прямой участок", unit: "мм", value: 100, min: 0 }
        ]
      },
      rectBracket: {
        label: "Скоба прямоугольная",
        formula: "площадь по триангуляции поверхностей скобы",
        params: [
          { key: "sizeA", label: "Размер A", unit: "мм", value: 300, min: 1 },
          { key: "sizeB", label: "Размер B", unit: "мм", value: 400, min: 1 },
          { key: "mountLengthH", label: "Монтажная длина H", unit: "мм", value: 900, min: 1 },
          { key: "centerFlatL", label: "Средняя прямая L", unit: "мм", value: 180, min: 1 },
          { key: "offsetH1", label: "Отступ H1", unit: "мм", value: 60, min: 0 },
          { key: "angleDeg", label: "Угол", unit: "град", value: 55, min: 10, max: 85 },
          { key: "stripT", label: "Ширина полосы t", unit: "мм", value: 30, min: 1 }
        ]
      }
    };

    export const catalogGroups = [
      {
        label: "Прямые воздуховоды и адаптеры",
        items: [
          { id: "adapter-rect-parametric", label: "Адаптер прямоугольный параметрический", template: "adapterRectParametric", note: "Отверстия под круглые патрубки вычитаются из площади корпуса." },
          { id: "duct-round-straight", label: "Воздуховод круглый прямошовный", template: "roundDuct", forceOpenEnds: true },
          { id: "duct-round-skew", label: "Воздуховод круглый прямошовный со скосом", template: "roundSkewDuct", forceOpenEnds: true, note: "Считается точная боковая поверхность по триангуляции сетки, торцы открыты." },
          { id: "duct-rect-l", label: "Воздуховод прямоугольный L-образный", template: "rectLDuct", forceOpenEnds: true, hidden: true, note: "Считается как обычный прямоугольный воздуховод: 4 боковые грани, без торцов." },
          { id: "duct-rect-straight", label: "Воздуховод прямоугольный", template: "rectDuct", forceOpenEnds: true },
          { id: "duct-rect-with-takeoff", label: "Воздуховод прямоугольный с врезкой параметрический", template: "rectDuctTakeoffParametric", forceOpenEnds: true, note: "Врезка может быть круглой или прямоугольной; отверстие вычитается из площади воздуховода." },
          { id: "duct-rect-skew", label: "Воздуховод прямоугольный со скосом", template: "rectSkewDuct", forceOpenEnds: true, note: "Считается точная боковая поверхность по триангуляции сетки, торцы открыты." }
        ]
      },
      {
        label: "Врезки и отбортовки",
        items: [
          { id: "slot-grille-takeoff", label: "Врезка для щелевых решёток", template: "slotTakeoff" },
          { id: "round-collar-takeoff", label: "Врезка круглая воротниковая", template: "roundCollarTakeoff", forceOpenEnds: true, note: "При угле 90° получается прямая воротниковая врезка; H и A измеряются вдоль оси врезки." },
          { id: "round-takeoff", label: "Врезка круглая", template: "roundTakeoff", forceOpenEnds: true, note: "При угле 90° получается прямая врезка; отбортовка вокруг основания считается фиксированной шириной 15 мм." },
          { id: "round-straight-plate-takeoff", label: "Врезка круглая прямая с пластиной", template: "roundTakeoffPlate" },
          { id: "rect-takeoff", label: "Врезка прямоугольная", template: "rectTakeoff" },
          { id: "rect-boot-takeoff", label: "Врезка прямоугольная \"Сапог\"", template: "rectBootTakeoff", note: "Исполнение 1 - прямой скос, исполнение 2 - радиусный участок." },
          { id: "rect-collar-plate-takeoff", label: "Врезка прямоугольная воротниковая с пластиной", template: "rectCollarPlateTakeoff" },
          { id: "rect-adjustable-flange-takeoff", label: "Врезка прямоугольная с настраиваемой отбортовкой", template: "rectAdjustableFlangeTakeoff" },
          { id: "rect-plate-takeoff", label: "Врезка прямоугольная с пластиной", template: "rectTakeoffPlate" }
        ]
      },
      {
        label: "Заглушки, листы и пластины",
        items: [
          { id: "round-cap", label: "Заглушка крyглая", template: "roundCap" },
          { id: "round-cap-takeoff", label: "Заглушка круглая с врезкой", template: "roundCapTakeoff" },
          { id: "round-cap-drain", label: "Заглушка круглая с конденсатоотводчиком", template: "roundCapDrain", note: "Конденсатоотводчик отдельно не добавляется, но зонтик учитывается." },
          { id: "round-cap-mesh", label: "Заглушка круглая с сеткой", template: "roundCapMesh", note: "Сетка отображается визуально, площадь считается как у обычной заглушки." },
          { id: "rect-cap", label: "Заглушка прямоугольная", template: "rectCap" },
          { id: "rect-cap-drain", label: "Заглушка прямоугольная с конденсатоотводчиком", template: "rectCapDrain", note: "Конденсатоотводчик отдельно не добавляется, зонтик учитывается." },
          { id: "rect-cap-round-takeoff", label: "Заглушка прямоугольная с круглой врезкой", template: "rectCapRoundTakeoff" },
          { id: "rect-cap-rect-takeoff", label: "Заглушка прямоугольная с прямоугольной врезкой", template: "rectCapRectTakeoff" },
          { id: "rect-cap-mesh", label: "Заглушка прямоугольная с сеткой", template: "rectCapMesh", note: "Сетка отображается визуально, площадь считается как у обычной заглушки." },
          { id: "round-sheet", label: "Лист круглый", template: "roundSheet", note: "В одном типе: без отверстия, с круглым или с прямоугольным отверстием." },
          { id: "rect-sheet", label: "Лист прямоугольный", template: "rectSheet" }
        ]
      },
      {
        label: "Зонты",
        items: [
          { id: "rect-exhaust-hood-zvo-1", label: "Зонт прямоугольный вытяжной ZVO-1", template: "rectHoodZvo1", forceOpenEnds: true },
          { id: "rect-exhaust-hood-zvo-2", label: "Зонт прямоугольный вытяжной ZVO-2", template: "rectHoodZvo2", forceOpenEnds: true },
          { id: "rect-exhaust-hood-zvp-1", label: "Зонт прямоугольный вытяжной ZVP-1", template: "rectHoodZvp1", forceOpenEnds: true },
          { id: "rect-exhaust-hood-zvp-2", label: "Зонт прямоугольный вытяжной ZVP-2", template: "rectHoodZvp2", forceOpenEnds: true },
          { id: "rect-exhaust-hood-parametric", label: "Зонт прямоугольный вытяжной параметрический", template: "rectHoodTakeoffs", forceOpenEnds: true, note: "Поддержаны суммарно 1-3 круглых или прямоугольных врезки, расстояние между ними задается параметром." },
          
        ]
      },
      {
        label: "Ниппели и крепеж",
        items: [
          { id: "round-inner-nipple", label: "Ниппель круглый", template: "roundDuct" },
          { id: "rect-bracket", label: "Скоба прямоугольная", template: "rectBracket" }
        ]
      },
      {
        label: "Отводы",
        items: [
          { id: "round-elbow", label: "Отвод круглый", template: "roundElbow" },
          { id: "round-skew-elbow", label: "Отвод круглый скошенный", template: "roundSkewElbow" },
          { id: "rect-elbow", label: "Отвод прямоугольный", template: "rectElbow" },
          { id: "rect-skew-elbow", label: "Отвод прямоугольный скошенный", template: "rectSkewElbow", note: "Геометрия строится по R, H, L, углу изгиба и углу косого среза; площадь считается по триангуляции." }
        ]
      },
      {
        label: "Переходы",
        items: [
          { id: "round-transition", label: "Переход круглый", template: "roundReducer" },
          { id: "round-eccentric-transition", label: "Переход круглый односторонний", template: "roundEccentricReducer" },
          { id: "rect-transition-types", label: "Переход прямоугольный тип 1-4", template: "rectReducerTypes", note: "Тип выбирает выравнивание выходного сечения: верх-лево, верх-центр, верх-право или центр." },
          { id: "rect-to-round-transition-types", label: "Переход прямоугольный на круглый тип 1-4", template: "rectToRoundTypes", note: "Тип выбирает выравнивание круглого выхода: верх-лево, верх-центр, верх-право или центр." },
          { id: "rect-to-round-offset-transition", label: "Переход прямоугольный на круглый смещенный", template: "roundRectOffset", note: "Смещение круглого сечения задается от пересечения центров осей в любую сторону." },
          { id: "rect-offset-transition", label: "Переход прямоугольный смещенный", template: "rectOffsetReducer", note: "Смещение второго сечения задается от пересечения центров осей в любую сторону." }
        ]
      },
      {
        label: "Сендвич-изделия",
        hidden: true,
        items: [
          { id: "sandwich-round-duct", label: "Сендвич-воздуховод круглый", template: "sandwichRoundDuct", note: "Считается наружная и внутренняя поверхность." },
          { id: "sandwich-rect-duct", label: "Сендвич-воздуховод прямоугольный", template: "sandwichRectDuct", note: "Считается наружная и внутренняя поверхность." },
          { id: "sandwich-round-elbow", label: "Сендвич-отвод круглый", template: "sandwichRoundElbow", note: "Считается наружная и внутренняя поверхность." },
          { id: "sandwich-round-start", label: "Сендвич-старт круглый", template: "sandwichRoundDuct", note: "Старт считается как короткий сендвич-воздуховод: наружная и внутренняя поверхность." },
          { id: "sandwich-round-tee", label: "Сендвич-тройник круглый", template: "sandwichRoundTee", note: "Считается наружная и внутренняя поверхность всех патрубков." }
        ]
      },
      {
        label: "Тройники и крестовины",
        items: [
          { id: "round-cross", label: "Крестовина круглая", template: "roundCross", note: "Магистраль D с верхней D1 и нижней D2 врезками." },
          { id: "round-tee", label: "Тройник круглый", template: "roundSimpleTee" },
          { id: "round-oblique-tee", label: "Тройник круглый косой", template: "roundObliqueTee" },
          { id: "round-tee-rect-center", label: "Тройник круглый с прямоугольным центральным сечением", template: "roundRectCenterTee" },
          { id: "round-transition-tee", label: "Тройник переход круглый", template: "roundTransitionTee" },
          { id: "rect-tee", label: "Тройник прямоугольный", template: "rectTee" }
        ]
      },
      {
        label: "Узлы прохода и утки",
        items: [
          { id: "round-offset", label: "Утка круглая", template: "roundOffsetAssembly" },
          { id: "rect-offset", label: "Утка прямоугольная", template: "rectOffsetAssembly" }
        ]
      }
    ];

    export const sketchRows = {
      "adapter-rect-parametric": 2,
      "duct-round-straight": 4,
      "duct-round-skew": 3,
      "duct-rect-l": 5,
      "duct-rect-straight": 6,
      "duct-rect-with-takeoff": 7,
      "duct-rect-skew": 8,
      "slot-grille-takeoff": 9,
      "round-collar-takeoff": 10,
      "round-takeoff": 12,
      "round-straight-plate-takeoff": 14,
      "rect-takeoff": 15,
      "rect-boot-takeoff": 16,
      "rect-collar-plate-takeoff": 17,
      "rect-adjustable-flange-takeoff": 18,
      "rect-plate-takeoff": 19,
      "round-cap": 20,
      "round-cap-takeoff": 21,
      "round-cap-drain": 22,
      "round-cap-mesh": 23,
      "rect-cap": 24,
      "rect-cap-drain": 25,
      "rect-cap-round-takeoff": 26,
      "rect-cap-rect-takeoff": 27,
      "rect-cap-mesh": 28,
      "rect-exhaust-hood-zvo-1": 30,
      "rect-exhaust-hood-zvo-2": 31,
      "rect-exhaust-hood-zvp-1": 32,
      "rect-exhaust-hood-zvp-2": 33,
      "rect-exhaust-hood-parametric": 34,
      
      "round-cross": 42,
      "round-sheet": 43,
      "round-sheet-round-hole": 44,
      "round-sheet-rect-hole": 45,
      "rect-sheet": 46,
      "round-inner-nipple": 47,
      "round-elbow": 50,
      "round-skew-elbow": 51,
      "rect-elbow": 53,
      "rect-skew-elbow": 55,
      "round-transition": 56,
      "round-eccentric-transition": 57,
      "rect-transition-types": 58,
      "rect-to-round-transition-types": 62,
      "rect-to-round-offset-transition": 66,
      "rect-offset-transition": 67,
      "sandwich-round-duct": 68,
      "sandwich-rect-duct": 69,
      "sandwich-round-elbow": 70,
      "sandwich-round-start": 71,
      "sandwich-round-tee": 72,
      "rect-bracket": 73,
      "round-tee": 74,
      "round-oblique-tee": 75,
      "round-tee-rect-center": 76,
      "round-transition-tee": 77,
      "rect-tee": 78,
      "round-offset": 81,
      "rect-offset": 82
    };




