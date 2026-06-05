import * as THREE from "three";
import { Evaluator, Brush, ADDITION, SUBTRACTION } from "three-bvh-csg";
import { clampInteger, degToRad, formatSize } from "../utils.js";

export function createProductsRuntime(productTypes) {
  const materialSurface = new THREE.MeshStandardMaterial({
    color: 0xc3ccc9,
    metalness: 0.42,
    roughness: 0.36,
    side: THREE.DoubleSide
  });

  const materialCaps = new THREE.MeshStandardMaterial({
    color: 0x85b5a8,
    metalness: 0.28,
    roughness: 0.48,
    side: THREE.DoubleSide
  });

  const materialOuterShell = new THREE.MeshStandardMaterial({
    color: 0xb8c8c3,
    metalness: 0.34,
    roughness: 0.42,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide
  });

  const materialInnerShell = new THREE.MeshStandardMaterial({
    color: 0xd8dfdc,
    metalness: 0.2,
    roughness: 0.5,
    side: THREE.DoubleSide
  });

  const materialEdge = new THREE.LineBasicMaterial({
    color: 0x24332f,
    linewidth: 1
  });

  const materialMarker = new THREE.MeshBasicMaterial({
    color: 0x24332f,
    side: THREE.DoubleSide
  });

  let showEdges = true;

function validate(typeKey, params) {
      const type = productTypes[typeKey];
      for (const param of type.params) {
        const value = params[param.key];
        if (!Number.isFinite(value)) {
          return `${param.label}: укажите числовое значение.`;
        }
        if (param.min != null && value < param.min) {
          return `${param.label}: значение не меньше ${param.min}.`;
        }
        if (param.min == null && value <= 0) {
          return `${param.label}: укажите положительное значение.`;
        }
        if (param.max && value > param.max) {
          return `${param.label}: значение не больше ${param.max}.`;
        }
      }

      if (typeKey === "roundElbow" && params.radius <= params.diameter / 2) {
        return "Радиус оси R должен быть больше половины диаметра D.";
      }
      if (typeKey === "roundSkewElbow" && params.radius <= params.diameter / 2) {
        return "Радиус оси R должен быть больше половины диаметра D.";
      }

      if (typeKey === "rectElbow") {
        const execution = Math.round(params.execution || 1);
        if ((execution !== 1 && execution !== 2) || Math.abs((params.execution || 1) - execution) > 1e-6) {
          return "Исполнение должно быть 1 или 2.";
        }
        if (execution === 1) {
          const radius = rectElbowRadiusBySketch(params.h1, params.h2, params.innerH, params.angle);
          if (!Number.isFinite(radius) || radius <= 0) {
            return "Невозможно вычислить радиус R по H1/H2/H и углу.";
          }
        }
      }
      if (typeKey === "rectReducerTypes") {
        const reducerType = Math.round(params.type);
        if ((reducerType < 1 || reducerType > 4) || Math.abs(params.type - reducerType) > 1e-6) {
          return "Тип перехода должен быть целым числом от 1 до 4.";
        }
      }
      if (typeKey === "rectToRoundTypes") {
        const reducerType = Math.round(params.type);
        if ((reducerType < 1 || reducerType > 4) || Math.abs(params.type - reducerType) > 1e-6) {
          return "Тип перехода должен быть целым числом от 1 до 4.";
        }
      }

      if (typeKey === "sandwichRoundElbow" && params.radius <= (params.diameter / 2 + params.insulation)) {
        return "Радиус оси R должен быть больше наружного радиуса сендвич-отвода.";
      }

      if (typeKey === "roundSheetRoundHole" && params.holeDiameter >= params.diameter) {
        return "Диаметр отверстия должен быть меньше диаметра листа.";
      }

      if (typeKey === "roundSheetRectHole" && params.holeWidth * params.holeHeight >= Math.PI * (params.diameter / 2) ** 2) {
        return "Площадь прямоугольного отверстия должна быть меньше площади круглого листа.";
      }
      if (typeKey === "roundSheet") {
        const mode = clampInteger(params.holeMode, 0, 2);
        if (mode === 1 && params.holeDiameter >= params.diameter) {
          return "Диаметр отверстия должен быть меньше диаметра листа.";
        }
        if (mode === 2 && params.holeWidth * params.holeHeight >= Math.PI * (params.diameter / 2) ** 2) {
          return "Площадь прямоугольного отверстия должна быть меньше площади круглого листа.";
        }
      }

      if (typeKey === "rectHoodTakeoffs") {
        const takeoffCount = Math.round(params.roundCount) + Math.round(params.rectCount);
        if (takeoffCount < 1 || takeoffCount > 3) {
          return "Для зонта задайте суммарно от 1 до 3 врезок.";
        }
        if (params.insetH2 + params.topWidth > params.baseWidth) {
          return "Смещение H2 с размером A1 выводит верхнюю грань за пределы нижней грани A.";
        }
        if (params.insetH1 + params.topDepth > params.baseDepth) {
          return "Смещение H1 с размером B1 выводит верхнюю грань за пределы нижней грани B.";
        }

        const roundCount = Math.round(params.roundCount);
        if (roundCount > 0) {
          const roundHalfSpan = ((roundCount - 1) * params.spacing) / 2 + params.roundDiameter / 2;
          if (roundHalfSpan > params.topWidth / 2 || params.roundDiameter > params.topDepth) {
            return "Круглые врезки не помещаются на верхней грани A1 x B1.";
          }
        }

        const rectCount = Math.round(params.rectCount);
        if (rectCount > 0) {
          const rectHalfSpan = ((rectCount - 1) * params.spacing) / 2 + params.rectWidth / 2;
          if (rectHalfSpan > params.topWidth / 2 || params.rectHeight > params.topDepth) {
            return "Прямоугольные врезки не помещаются на верхней грани A1 x B1.";
          }
        }
      }
      if (typeKey === "rectHoodZvo1" && params.straightH1 > params.heightH) {
        return "Параметр H1 должен быть не больше общей высоты H.";
      }
      if (typeKey === "rectHoodZvo2") {
        if (params.straightH1 > params.heightH) {
          return "Параметр H1 должен быть не больше общей высоты H.";
        }
        if (params.topA1 > params.bottomA) {
          return "Верхний размер A1 должен быть не больше нижнего размера A.";
        }
      }
      if (typeKey === "rectHoodZvp1" && params.straightH1 > params.heightH) {
        return "Параметр H1 должен быть не больше общей высоты H.";
      }
      if (typeKey === "rectHoodZvp2") {
        if (params.straightH1 > params.heightH) {
          return "Параметр H1 должен быть не больше общей высоты H.";
        }
        if (params.topA1 > params.sizeA) {
          return "Верхний размер A1 должен быть не больше размера A.";
        }
      }

      if (typeKey === "adapterRectParametric") {
        const portCount = Math.round(params.portCount);
        const holeArea = portCount * Math.PI * (params.portDiameter / 2) ** 2;
        const targetArea = params.portSide === 1 ? params.width * params.depth : params.width * params.height;
        if (holeArea >= targetArea) {
          return "Суммарная площадь отверстий должна быть меньше площади выбранной стенки корпуса.";
        }
      }

      if (typeKey === "rectDuctTakeoffParametric") {
        const shape = clampInteger(params.takeoffShape, 1, 2);
        const topWallArea = params.mainWidthB * params.mainLengthL;
        const holeArea = shape === 1
          ? Math.PI * (params.roundDiameterD / 2) ** 2
          : params.rectWidthA1 * params.rectHeightB1;
        if (holeArea >= topWallArea) {
          return "Площадь отверстия врезки должна быть меньше площади стенки воздуховода B x L.";
        }
        const takeoffWidthOnB = shape === 1 ? params.roundDiameterD : params.rectHeightB1;
        const takeoffLengthOnL = shape === 1 ? params.roundDiameterD : params.rectWidthA1;
        if (params.offsetB2 + takeoffWidthOnB > params.mainWidthB || params.offsetA2 + takeoffLengthOnL > params.mainLengthL) {
          return "Врезка с заданными A2/B2 выходит за пределы верхней стенки воздуховода.";
        }
      }

      if (typeKey === "rectCollarPlateTakeoff") {
        const minDiameter = params.widthA + 2 * params.padA1;
        if (params.diameterD < minDiameter) {
          return `Диаметр D должен быть не меньше ${Math.ceil(minDiameter)} мм, чтобы разместить воротниковую пластину.`;
        }
      }

      if (typeKey === "roundCapTakeoff") {
        const shape = clampInteger(params.takeoffShape, 1, 2);
        if (shape === 1 && params.takeoffDiameter >= params.diameter) {
          return "Диаметр врезки должен быть меньше диаметра заглушки.";
        }
        if (shape === 2) {
          const maxSide = Math.max(params.takeoffRectA, params.takeoffRectB);
          if (maxSide >= params.diameter) {
            return "Габарит прямоугольной врезки должен быть меньше диаметра заглушки.";
          }
        }
      }
      if (typeKey === "rectCapRoundTakeoff") {
        if (params.diameter >= Math.min(params.width, params.height)) {
          return "Диаметр врезки должен быть меньше минимальной стороны заглушки.";
        }
      }
      if (typeKey === "rectCapRectTakeoff") {
        if (params.takeoffWidth >= params.width || params.takeoffHeight >= params.height) {
          return "Размер врезки должен быть меньше габаритов заглушки.";
        }
      }

      return "";
    }
    function buildProduct(typeKey, p, includeCaps) {
      switch (typeKey) {
        case "adapterRectParametric":
          return buildAdapterRectParametric(p, includeCaps);
        case "roundDuct":
          return buildRoundDuct(p, includeCaps);
        case "roundSkewDuct":
          return buildRoundSkewDuct(p);
        case "rectDuct":
          return buildRectDuctProduct(p, includeCaps);
        case "rectLDuct":
          return buildRectLDuct(p);
        case "rectDuctTakeoffParametric":
          return buildRectDuctTakeoffParametric(p);
        case "rectSkewDuct":
          return buildRectSkewDuct(p);
        case "roundElbow":
          return buildRoundElbow(p, includeCaps);
        case "roundSkewElbow":
          return buildRoundSkewElbow(p);
        case "rectElbow":
          return buildRectElbow(p, includeCaps);
        case "rectSkewElbow":
          return buildRectSkewElbow(p, includeCaps);
        case "roundReducer":
          return buildRoundReducer(p, includeCaps);
        case "roundEccentricReducer":
          return buildRoundEccentricReducer(p, includeCaps);
        case "rectReducer":
          return buildRectReducer(p, includeCaps);
        case "rectOffsetReducer":
          return buildRectOffsetReducer(p, includeCaps);
        case "rectReducerTypes":
          return buildRectReducerTypes(p, includeCaps);
        case "roundRect":
          return buildRoundRectTransition(p, includeCaps);
        case "roundRectOffset":
          return buildRoundRectOffsetTransition(p, includeCaps);
        case "rectToRoundTypes":
          return buildRectToRoundTypes(p, includeCaps);
        case "sandwichRoundDuct":
          return buildSandwichRoundDuct(p, includeCaps);
        case "sandwichRectDuct":
          return buildSandwichRectDuct(p, includeCaps);
        case "sandwichRoundElbow":
          return buildSandwichRoundElbow(p, includeCaps);
        case "sandwichRoundTee":
          return buildSandwichRoundTee(p, includeCaps);
        case "roundTakeoff":
          return buildRoundTakeoff(p);
        case "roundCollarTakeoff":
          return buildRoundCollarTakeoff(p);
        case "roundTakeoffPlate":
          return buildRoundTakeoffPlate(p, includeCaps);
        case "roundCapTakeoff":
          return buildRoundCapTakeoff(p, includeCaps);
        case "rectTakeoff":
          return buildRectTakeoff(p, includeCaps);
        case "rectAdjustableFlangeTakeoff":
          return buildRectAdjustableFlangeTakeoff(p);
        case "rectBootTakeoff":
          return buildRectBootTakeoff(p);
        case "rectTakeoffPlate":
          return buildRectTakeoffPlate(p, includeCaps);
        case "rectCollarPlateTakeoff":
          return buildRectCollarPlateTakeoff(p);
        case "slotTakeoff":
          return buildSlotTakeoff(p, includeCaps);
        case "roundCap":
          return buildRoundCap(p, includeCaps);
        case "roundCapDrain":
          return buildRoundCapDrain(p, includeCaps);
        case "roundCapMesh":
          return buildRoundCapMesh(p, includeCaps);
        case "rectCapMesh":
          return buildRectCapMesh(p, includeCaps);
        case "rectCap":
          return buildRectCap(p, includeCaps);
        case "rectCapDrain":
          return buildRectCapDrain(p, includeCaps);
        case "rectCapRoundTakeoff":
          return buildRectCapRoundTakeoff(p, includeCaps);
        case "rectCapRectTakeoff":
          return buildRectCapRectTakeoff(p, includeCaps);
        case "roundSheet":
          return buildRoundSheet(p, includeCaps);
        case "rectSheet":
          return buildRectSheet(p, includeCaps);
        case "rectHood":
          return buildRectHood(p, includeCaps);
        case "rectHoodZvo1":
          return buildRectHoodZvo1(p, includeCaps);
        case "rectHoodZvo2":
          return buildRectHoodZvo2(p, includeCaps);
        case "rectHoodZvp1":
          return buildRectHoodZvp1(p, includeCaps);
        case "rectHoodZvp2":
          return buildRectHoodZvp2(p, includeCaps);
        case "rectHoodTakeoffs":
          return buildRectHoodTakeoffs(p, includeCaps);
        case "roundCross":
          return buildRoundCross(p, includeCaps);
        case "roundSimpleTee":
          return buildRoundSimpleTee(p, includeCaps);
        case "roundObliqueTee":
          return buildRoundObliqueTee(p, includeCaps);
        case "roundTransitionTee":
          return buildRoundTransitionTee(p, includeCaps);
        case "roundRectCenterTee":
          return buildRoundRectCenterTee(p, includeCaps);
        case "roundTee":
          return buildRoundTee(p, includeCaps);
        case "rectTee":
          return buildRectTee(p, includeCaps);
        case "roundOffsetAssembly":
          return buildRoundOffsetAssembly(p, includeCaps);
        case "rectOffsetAssembly":
          return buildRectOffsetAssembly(p, includeCaps);
        case "rectBracket":
          return buildRectBracket(p, includeCaps);
        default:
          throw new Error(`Unknown product type: ${typeKey}`);
      }
    }

    function buildAdapterRectParametric(p, includeCaps) {
      const portCount = clampInteger(p.portCount, 1, 3);
      const portSide = clampInteger(p.portSide, 1, 2);
      const radius = p.portDiameter / 2;
      const group = new THREE.Group();

      const portCenters = [];
      for (let i = 0; i < portCount; i += 1) {
        const offset = (i - (portCount - 1) / 2) * p.spacing;
        portCenters.push({ x: p.offsetX + offset, secondary: p.offsetY });
      }

      const body = adapterBodyGeometry(p.width, p.depth, p.height, portSide === 1 ? "top" : "zPos");
      group.add(meshFromGeometry(body, materialSurface));
      if (portSide === 1) {
        group.add(meshFromGeometry(
          horizontalRectFaceWithRoundHolesGeometry(
            p.width,
            p.depth,
            p.height / 2,
            portCenters.map((center) => ({ x: center.x, z: center.secondary, radius }))
          ),
          materialSurface
        ));
      } else {
        group.add(meshFromGeometry(
          verticalRectFaceWithRoundHolesGeometry(
            p.width,
            p.height,
            p.depth / 2,
            portCenters.map((center) => ({ x: center.x, y: center.secondary, radius }))
          ),
          materialSurface
        ));
      }

      const portArea = Math.PI * p.portDiameter * p.portLength;
      const holeArea = Math.PI * radius * radius;
      const bodyArea = p.width * p.depth + 2 * (p.width * p.height + p.depth * p.height);
      let areaMm2 = bodyArea - portCount * holeArea + portCount * portArea;

      portCenters.forEach((center) => {
        const cylinder = new THREE.CylinderGeometry(radius, radius, p.portLength, 64, 1, true);

        if (portSide === 1) {
          cylinder.translate(center.x, p.height / 2 + p.portLength / 2, center.secondary);
        } else {
          cylinder.rotateX(Math.PI / 2);
          cylinder.translate(center.x, center.secondary, p.depth / 2 + p.portLength / 2);
        }

        group.add(meshFromGeometry(cylinder, materialSurface));
        group.add(makeAdapterHoleMarker(radius, portSide, center.x, center.secondary, p));

        if (includeCaps) {
          if (portSide === 1) {
            group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, p.height / 2 + p.portLength, center.x, center.secondary, 64, 1), materialCaps));
          } else {
            const cap = circleCapGeometry(radius, p.depth / 2 + p.portLength, 1, 64, center.x, center.secondary);
            group.add(meshFromGeometry(cap, materialCaps));
          }
          areaMm2 += holeArea;
        }
      });

      return finishProduct(group, areaMm2);
    }

    function makeAdapterHoleMarker(radius, portSide, x, secondary, p) {
      const ring = new THREE.TorusGeometry(radius, Math.max(radius * 0.018, 2), 8, 64);
      if (portSide === 1) {
        ring.rotateX(Math.PI / 2);
        ring.translate(x, p.height / 2 + 1, secondary);
      } else {
        ring.translate(x, secondary, p.depth / 2 + 1);
      }
      return meshFromGeometry(ring, materialMarker);
    }

    function makeTopRoundMarker(radius, y, x, z) {
      const ring = new THREE.TorusGeometry(radius, Math.max(radius * 0.018, 2), 8, 64);
      ring.rotateX(Math.PI / 2);
      ring.translate(x, y, z);
      return meshFromGeometry(ring, materialMarker);
    }

    function makeTopRectMarker(width, depth, y, x, z) {
      const w = width / 2;
      const d = depth / 2;
      const vertices = [
        x - w, y, z - d,
        x + w, y, z - d,
        x + w, y, z + d,
        x - w, y, z + d
      ];
      const indices = [0, 1, 2, 0, 2, 3];
      return meshFromGeometry(indexedGeometry(vertices, indices), materialMarker);
    }

    function adapterBodyGeometry(width, depth, height, omitFace = "") {
      const w = width / 2;
      const d = depth / 2;
      const h = height / 2;
      const vertices = [
        -w, -h, -d,
         w, -h, -d,
         w, -h,  d,
        -w, -h,  d,
        -w,  h, -d,
         w,  h, -d,
         w,  h,  d,
        -w,  h,  d
      ];
      const faces = {
        top: [4, 5, 6, 4, 6, 7],
        zNeg: [0, 5, 4, 0, 1, 5],
        xPos: [1, 6, 5, 1, 2, 6],
        zPos: [2, 7, 6, 2, 3, 7],
        xNeg: [3, 4, 7, 3, 0, 4]
      };
      const indices = [];
      Object.entries(faces).forEach(([face, faceIndices]) => {
        if (face !== omitFace) indices.push(...faceIndices);
      });
      return indexedGeometry(vertices, indices);
    }

    function rectFaceShape(width, depth) {
      const w = width / 2;
      const d = depth / 2;
      const shape = new THREE.Shape();
      shape.moveTo(-w, -d);
      shape.lineTo(w, -d);
      shape.lineTo(w, d);
      shape.lineTo(-w, d);
      shape.lineTo(-w, -d);
      return shape;
    }

    function addRoundHole(shape, x, y, radius, segments = 96) {
      const hole = new THREE.Path();
      for (let i = 0; i <= segments; i += 1) {
        const angle = Math.PI * 2 * (1 - i / segments);
        const hx = x + Math.cos(angle) * radius;
        const hy = y + Math.sin(angle) * radius;
        if (i === 0) {
          hole.moveTo(hx, hy);
        } else {
          hole.lineTo(hx, hy);
        }
      }
      shape.holes.push(hole);
    }

    function addRectHole(shape, x, y, width, depth) {
      const w = width / 2;
      const d = depth / 2;
      const hole = new THREE.Path();
      hole.moveTo(x - w, y - d);
      hole.lineTo(x - w, y + d);
      hole.lineTo(x + w, y + d);
      hole.lineTo(x + w, y - d);
      hole.lineTo(x - w, y - d);
      shape.holes.push(hole);
    }

    function mapShapeGeometry(geometry, mapper) {
      const position = geometry.getAttribute("position");
      for (let i = 0; i < position.count; i += 1) {
        const mapped = mapper(position.getX(i), position.getY(i));
        position.setXYZ(i, mapped[0], mapped[1], mapped[2]);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      return geometry;
    }

    function horizontalRectFaceWithRoundHolesGeometry(width, depth, y, holes) {
      const shape = rectFaceShape(width, depth);
      holes.forEach((hole) => addRoundHole(shape, hole.x, hole.z, hole.radius));
      return mapShapeGeometry(new THREE.ShapeGeometry(shape, 24), (x, z) => [x, y, z]);
    }

    function horizontalRectFaceWithRectHoleGeometry(width, depth, y, hole) {
      const shape = rectFaceShape(width, depth);
      addRectHole(shape, hole.x, hole.z, hole.width, hole.depth);
      return mapShapeGeometry(new THREE.ShapeGeometry(shape, 24), (x, z) => [x, y, z]);
    }

    function verticalRectFaceWithRoundHolesGeometry(width, height, z, holes) {
      const shape = rectFaceShape(width, height);
      holes.forEach((hole) => addRoundHole(shape, hole.x, hole.y, hole.radius));
      return mapShapeGeometry(new THREE.ShapeGeometry(shape, 24), (x, y) => [x, y, z]);
    }

    function buildRoundDuct(p, includeCaps) {
      const r = p.diameter / 2;
      const geometry = new THREE.CylinderGeometry(r, r, p.length, 96, 1, true);
      geometry.rotateX(Math.PI / 2);
      const group = groupWith(meshFromGeometry(geometry, materialSurface));
      if (includeCaps) {
        group.add(meshFromGeometry(circleCapGeometry(r, -p.length / 2, -1, 96), materialCaps));
        group.add(meshFromGeometry(circleCapGeometry(r, p.length / 2, 1, 96), materialCaps));
      }
      const areaMm2 = Math.PI * p.diameter * p.length + (includeCaps ? 2 * Math.PI * r * r : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRoundSkewDuct(p) {
      const geometry = roundSkewDuctGeometry(p.diameter / 2, p.lengthTop, p.lengthBottom, 160);
      const group = groupWith(meshFromGeometry(geometry, materialSurface));
      return finishProduct(group, geometryArea(geometry));
    }

    function buildRectDuctProduct(p, includeCaps) {
      const group = new THREE.Group();
      group.add(meshFromGeometry(rectTubeGeometry(p.width, p.height, p.length), materialSurface));
      if (includeCaps) {
        group.add(meshFromGeometry(rectCapGeometry(p.width, p.height, -p.length / 2, -1), materialCaps));
        group.add(meshFromGeometry(rectCapGeometry(p.width, p.height, p.length / 2, 1), materialCaps));
      }

      const areaMm2 = 2 * (p.width + p.height) * p.length + (includeCaps ? 2 * p.width * p.height : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectLDuct(p) {
      const group = new THREE.Group();
      const gap = Math.max(Math.min(p.widthA, p.heightB) * 0.08, 20);
      const halfDepth = 1;
      const sideB = p.heightB + gap + halfDepth;
      const leftHalf = rectLHalfGeometry(p.widthA, halfDepth, p.lengthL, sideB);
      const rightHalf = rectLHalfGeometry(p.widthA, halfDepth, p.lengthL, sideB);
      leftHalf.translate(0, -p.heightB / 2 - gap / 2, 0);
      rightHalf.rotateZ(Math.PI);
      rightHalf.translate(0, p.heightB / 2 + gap / 2, 0);
      group.add(meshFromGeometry(leftHalf, materialSurface));
      group.add(meshFromGeometry(rightHalf, materialSurface));

      const areaMm2 = 2 * (p.widthA + p.heightB) * p.lengthL;
      return finishProduct(group, areaMm2);
    }

    function buildRectDuctTakeoffParametric(p) {
      const shape = clampInteger(p.takeoffShape, 1, 2);
      const group = new THREE.Group();

      const baseArea = 2 * (p.mainHeightA + p.mainWidthB) * p.mainLengthL;
      const takeoffWidthOnB = shape === 1 ? p.roundDiameterD : p.rectHeightB1;
      const takeoffLengthOnL = shape === 1 ? p.roundDiameterD : p.rectWidthA1;
      const x = -p.mainWidthB / 2 + p.offsetB2 + takeoffWidthOnB / 2;
      const z = p.mainLengthL / 2 - p.offsetA2 - takeoffLengthOnL / 2;
      let holeArea;
      let takeoffArea;

      group.add(meshFromGeometry(rectTubeWithoutTopGeometry(p.mainWidthB, p.mainHeightA, p.mainLengthL), materialSurface));
      group.add(meshFromGeometry(
        shape === 1
          ? horizontalRectFaceWithRoundHolesGeometry(
            p.mainWidthB,
            p.mainLengthL,
            p.mainHeightA / 2,
            [{ x, z, radius: p.roundDiameterD / 2 }]
          )
          : horizontalRectFaceWithRectHoleGeometry(
            p.mainWidthB,
            p.mainLengthL,
            p.mainHeightA / 2,
            { x, z, width: p.rectHeightB1, depth: p.rectWidthA1 }
          ),
        materialSurface
      ));

      if (shape === 1) {
        const radius = p.roundDiameterD / 2;
        const takeoff = new THREE.CylinderGeometry(radius, radius, p.takeoffHeightH, 96, 1, true);
        takeoff.translate(x, p.mainHeightA / 2 + p.takeoffHeightH / 2, z);
        group.add(meshFromGeometry(takeoff, materialSurface));
        group.add(makeTopRoundMarker(radius, p.mainHeightA / 2 + 1, x, z));
        holeArea = Math.PI * radius * radius;
        takeoffArea = Math.PI * p.roundDiameterD * p.takeoffHeightH;
      } else {
        const takeoff = rectTubeGeometry(p.rectHeightB1, p.rectWidthA1, p.takeoffHeightH);
        takeoff.rotateX(Math.PI / 2);
        takeoff.translate(x, p.mainHeightA / 2 + p.takeoffHeightH / 2, z);
        group.add(meshFromGeometry(takeoff, materialSurface));
        group.add(makeTopRectMarker(p.rectHeightB1, p.rectWidthA1, p.mainHeightA / 2 + 1, x, z));
        holeArea = p.rectWidthA1 * p.rectHeightB1;
        takeoffArea = 2 * (p.rectWidthA1 + p.rectHeightB1) * p.takeoffHeightH;
      }

      return finishProduct(group, baseArea - holeArea + takeoffArea);
    }

    function buildRectSkewDuct(p) {
      const geometry = rectSkewDuctGeometry(p.widthB, p.heightA, p.lengthTopH, p.lengthBottomL);
      const group = groupWith(meshFromGeometry(geometry, materialSurface));
      return finishProduct(group, geometryArea(geometry));
    }

    function buildRoundElbow(p, includeCaps) {
      const r = p.diameter / 2;
      const theta = -degToRad(p.angle);
      const group = new THREE.Group();
      const surface = roundElbowGeometry(p.radius, r, theta, 96, 32, false);
      let areaMm2 = geometryArea(surface.side);
      group.add(meshFromGeometry(surface.side, materialSurface));

      const startCenter = new THREE.Vector3(p.radius, 0, 0);
      const startDirection = new THREE.Vector3(0, 0, -1);
      const endCenter = new THREE.Vector3(p.radius * Math.cos(theta), 0, p.radius * Math.sin(theta));
      const endDirection = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));

      if (p.straightA > 0) {
        const startStraight = cylinderAlongDirection(r, p.straightA, startCenter, startDirection);
        areaMm2 += geometryArea(startStraight);
        group.add(meshFromGeometry(startStraight, materialSurface));
      }
      if (p.straightA1 > 0) {
        const endStraight = cylinderAlongDirection(r, p.straightA1, endCenter, endDirection);
        areaMm2 += geometryArea(endStraight);
        group.add(meshFromGeometry(endStraight, materialSurface));
      }

      if (includeCaps) {
        const startCapCenter = startCenter.clone().addScaledVector(startDirection, p.straightA);
        const endCapCenter = endCenter.clone().addScaledVector(endDirection, p.straightA1);
        const startCap = orientedCircleCapGeometry(r, startCapCenter, startDirection, 96);
        const endCap = orientedCircleCapGeometry(r, endCapCenter, endDirection, 96);
        areaMm2 += geometryArea(startCap) + geometryArea(endCap);
        group.add(meshFromGeometry(startCap, materialCaps));
        group.add(meshFromGeometry(endCap, materialCaps));
      }
      return finishProduct(group, areaMm2);
    }

    function buildRectElbow(p, includeCaps) {
      const theta = degToRad(p.angle);
      const execution = clampInteger(p.execution || 1, 1, 2);
      const group = new THREE.Group();
      const inletExtension = Math.max(0, p.shelfL || 0);
      const outletExtension = Math.max(0, p.innerH || 0);
      const innerRadius = rectElbowRadiusBySketch(p.h1, p.h2, p.innerH, p.angle);
      const axisRadius = innerRadius + p.width / 2;
      const surface = execution === 2
        ? rectElbowShelfGeometry(p.width, p.height, Math.max(0, p.h1), Math.max(0, p.h2), theta, 96, includeCaps)
        : rectElbowUnifiedGeometry(p.width, p.height, innerRadius, theta, 96, includeCaps, inletExtension, outletExtension);
      const shellMesh = meshFromGeometry(surface.side, materialSurface);
      const capMeshes = surface.caps.map((cap) => meshFromGeometry(cap, materialCaps));
      if (execution === 2) {
        shellMesh.rotation.z = -Math.PI / 2;
        capMeshes.forEach((mesh) => { mesh.rotation.z = -Math.PI / 2; });
      }
      group.add(shellMesh);
      capMeshes.forEach((mesh) => group.add(mesh));

      const areaMm2 = execution === 2
        ? geometryArea(surface.side) + surface.caps.reduce((sum, cap) => sum + geometryArea(cap), 0)
        : 2 * (p.width + p.height) * (axisRadius * theta + inletExtension + outletExtension)
          + (includeCaps ? 2 * p.width * p.height : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectSkewElbow(p, includeCaps) {
      const group = new THREE.Group();
      const width = Math.max(1, p.width);
      const depth = Math.max(1, p.height);
      const innerRadius = Math.max(0, p.radius);
      const bottomStraight = Math.max(0, p.h);
      const topStraight = Math.max(0, p.l);
      const bendAngle = degToRad(Math.max(1, Math.min(179, p.angle1)));
      const cutAngle = degToRad(Math.max(1, Math.min(89.999, p.angle2)));
      const pIn = [];
      const pOut = [];

      pIn.push(new THREE.Vector2(innerRadius, -bottomStraight));
      pOut.push(new THREE.Vector2(innerRadius + width, -bottomStraight));

      if (bottomStraight > 0) {
        pIn.push(new THREE.Vector2(innerRadius, 0));
        pOut.push(new THREE.Vector2(innerRadius + width, 0));
      }

      const arcSteps = Math.max(12, Math.floor(THREE.MathUtils.radToDeg(bendAngle) / 3));
      for (let i = 1; i <= arcSteps; i += 1) {
        const theta = bendAngle * i / arcSteps;
        pIn.push(new THREE.Vector2(innerRadius * Math.cos(theta), innerRadius * Math.sin(theta)));
        pOut.push(new THREE.Vector2((innerRadius + width) * Math.cos(theta), (innerRadius + width) * Math.sin(theta)));
      }

      const tangent = new THREE.Vector2(-Math.sin(bendAngle), Math.cos(bendAngle));
      const arcEndIn = pIn[pIn.length - 1];
      const arcEndOut = pOut[pOut.length - 1];
      const topEndIn = arcEndIn.clone().addScaledVector(tangent, topStraight);
      const topEndOut = arcEndOut.clone().addScaledVector(tangent, topStraight);

      if (topStraight > 0) {
        pIn.push(topEndIn);
        pOut.push(topEndOut);
      }

      if (p.angle2 < 90) {
        const cutDistance = width / Math.tan(cutAngle);
        pIn.push(topEndIn.clone());
        pOut.push(topEndOut.clone().addScaledVector(tangent, cutDistance));
      }

      const sections = pIn.map((inner, index) => ({
        innerX: inner.x,
        innerY: inner.y,
        outerX: pOut[index].x,
        outerY: pOut[index].y
      }));
      const vertices = [];
      const indices = [];
      const halfDepth = depth / 2;
      sections.forEach((section) => {
        vertices.push(
          section.innerX, section.innerY, -halfDepth,
          section.outerX, section.outerY, -halfDepth,
          section.outerX, section.outerY, halfDepth,
          section.innerX, section.innerY, halfDepth
        );
      });

      for (let i = 0; i < sections.length - 1; i += 1) {
        const curr = i * 4;
        const next = (i + 1) * 4;
        const P0 = curr + 0, P1 = curr + 1, P2 = curr + 2, P3 = curr + 3;
        const N0 = next + 0, N1 = next + 1, N2 = next + 2, N3 = next + 3;

        indices.push(P0, N0, P1, N0, N1, P1);
        indices.push(P3, P2, N3, N3, P2, N2);
        indices.push(P1, N1, P2, N1, N2, P2);

        const dx = sections[i + 1].innerX - sections[i].innerX;
        const dy = sections[i + 1].innerY - sections[i].innerY;
        if (dx * dx + dy * dy > 1e-8) {
          indices.push(P0, P3, N0, N0, P3, N3);
        }
      }

      const sideMeshGeometry = indexedGeometry(vertices, indices);
      group.add(meshFromGeometry(sideMeshGeometry, materialSurface));

      let areaMm2 = geometryArea(sideMeshGeometry);

      if (includeCaps) {
        const cap1 = rectElbowUnifiedSectionCapGeometry(sections[0], depth, -1);
        const cap2 = rectElbowUnifiedSectionCapGeometry(sections[sections.length - 1], depth, 1);
        group.add(meshFromGeometry(cap1, materialCaps));
        group.add(meshFromGeometry(cap2, materialCaps));
        areaMm2 += geometryArea(cap1) + geometryArea(cap2);
      }

      return finishProduct(group, areaMm2);
    }
































    function buildRoundSkewElbow(p) {
      const r = p.diameter / 2;
      const theta = degToRad(p.angle);
      const group = new THREE.Group();
      let areaMm2 = 0;

      const elbow = roundElbowGeometry(p.radius, r, theta, 128, 40, false);
      areaMm2 += geometryArea(elbow.side);
      group.add(meshFromGeometry(elbow.side, materialSurface));

      const startCenter = new THREE.Vector3(p.radius, 0, 0);
      const startDirection = new THREE.Vector3(0, 0, -1);
      const endCenter = new THREE.Vector3(p.radius * Math.cos(theta), 0, p.radius * Math.sin(theta));
      const endDirection = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));

      if (p.straightA > 0) {
        const startStub = cylinderAlongDirection(r, p.straightA, startCenter, startDirection);
        areaMm2 += geometryArea(startStub);
        group.add(meshFromGeometry(startStub, materialSurface));
      }

      const skewLength = 0;
      const endStub = skewedCylinderAlongDirection(r, skewLength, endCenter, endDirection, p.skewAngle1, 1);
      areaMm2 += geometryArea(endStub);
      group.add(meshFromGeometry(endStub, materialSurface));

      // Mirror full skewed elbow so top view orientation matches sketch direction.
      group.rotateY(Math.PI);

      return finishProduct(group, areaMm2);
    }

    function buildRoundReducer(p, includeCaps) {
      const r1 = p.diameter1 / 2;
      const r2 = p.diameter2 / 2;
      const straightA = Math.max(0, p.straightA || 0);
      const straightA1 = Math.max(0, p.straightA1 || 0);
      const beadThickness = 4;
      const group = new THREE.Group();

      if (straightA > 0) {
        const left = new THREE.CylinderGeometry(r1, r1, straightA, 96, 1, true);
        left.rotateZ(-Math.PI / 2);
        left.translate(straightA / 2, 0, 0);
        group.add(meshFromGeometry(left, materialSurface));
      }

      const bead1 = new THREE.TorusGeometry(r1, beadThickness, 16, 96);
      bead1.rotateY(Math.PI / 2);
      bead1.translate(straightA, 0, 0);
      group.add(meshFromGeometry(bead1, materialSurface));

      const geometry = new THREE.CylinderGeometry(r2, r1, p.length, 96, 1, true);
      geometry.rotateZ(-Math.PI / 2);
      geometry.translate(straightA + p.length / 2, 0, 0);
      group.add(meshFromGeometry(geometry, materialSurface));

      const bead2 = new THREE.TorusGeometry(r2, beadThickness, 16, 96);
      bead2.rotateY(Math.PI / 2);
      bead2.translate(straightA + p.length, 0, 0);
      group.add(meshFromGeometry(bead2, materialSurface));

      if (straightA1 > 0) {
        const right = new THREE.CylinderGeometry(r2, r2, straightA1, 96, 1, true);
        right.rotateZ(-Math.PI / 2);
        right.translate(straightA + p.length + straightA1 / 2, 0, 0);
        group.add(meshFromGeometry(right, materialSurface));
      }

      if (includeCaps) {
        group.add(meshFromGeometry(orientedCircleCapGeometry(r1, new THREE.Vector3(0, 0, 0), new THREE.Vector3(-1, 0, 0), 96), materialCaps));
        group.add(meshFromGeometry(orientedCircleCapGeometry(r2, new THREE.Vector3(straightA + p.length + straightA1, 0, 0), new THREE.Vector3(1, 0, 0), 96), materialCaps));
      }

      const slant = Math.hypot(r1 - r2, p.length);
      const beadArea = 4 * Math.PI * Math.PI * beadThickness * (r1 + r2);
      const areaMm2 = Math.PI * (r1 + r2) * slant
        + 2 * Math.PI * r1 * straightA
        + 2 * Math.PI * r2 * straightA1
        + beadArea
        + (includeCaps ? Math.PI * r1 * r1 + Math.PI * r2 * r2 : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRoundEccentricReducer(p, includeCaps) {
      const r1 = p.diameter1 / 2;
      const r2 = p.diameter2 / 2;
      const straightA = Math.max(0, p.straightA || 0);
      const straightA1 = Math.max(0, p.straightA1 || 0);
      const offsetY = r1 - r2;
      const beadThickness = 4;
      const segments = 96;
      const group = new THREE.Group();
      let areaMm2 = 0;

      const addSurface = (geometry) => {
        areaMm2 += geometryArea(geometry);
        group.add(meshFromGeometry(geometry, materialSurface));
      };
      const addCap = (geometry) => {
        areaMm2 += geometryArea(geometry);
        group.add(meshFromGeometry(geometry, materialCaps));
      };

      const sectionGeometry = (startRadius, endRadius, length, endOffsetY) => {
        const vertices = [];
        const indices = [];
        for (let i = 0; i < segments; i += 1) {
          const theta = i / segments * Math.PI * 2;
          vertices.push(0, startRadius * Math.cos(theta), startRadius * Math.sin(theta));
        }
        for (let i = 0; i < segments; i += 1) {
          const theta = i / segments * Math.PI * 2;
          vertices.push(length, endOffsetY + endRadius * Math.cos(theta), endRadius * Math.sin(theta));
        }
        for (let i = 0; i < segments; i += 1) {
          const a = i;
          const b = (i + 1) % segments;
          const c = a + segments;
          const d = b + segments;
          indices.push(a, b, d, a, d, c);
        }
        return indexedGeometry(vertices, indices);
      };

      if (straightA > 0) {
        addSurface(sectionGeometry(r1, r1, straightA, 0));
      }

      const bead1 = new THREE.TorusGeometry(r1, beadThickness, 16, segments);
      bead1.rotateY(Math.PI / 2);
      bead1.translate(straightA, 0, 0);
      addSurface(bead1);

      const cone = sectionGeometry(r1, r2, p.length, offsetY);
      cone.translate(straightA, 0, 0);
      addSurface(cone);

      const bead2 = new THREE.TorusGeometry(r2, beadThickness, 16, segments);
      bead2.rotateY(Math.PI / 2);
      bead2.translate(straightA + p.length, offsetY, 0);
      addSurface(bead2);

      if (straightA1 > 0) {
        const outlet = sectionGeometry(r2, r2, straightA1, 0);
        outlet.translate(straightA + p.length, offsetY, 0);
        addSurface(outlet);
      }

      if (includeCaps) {
        addCap(orientedCircleCapGeometry(r1, new THREE.Vector3(0, 0, 0), new THREE.Vector3(-1, 0, 0), segments));
        addCap(orientedCircleCapGeometry(r2, new THREE.Vector3(straightA + p.length + straightA1, offsetY, 0), new THREE.Vector3(1, 0, 0), segments));
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectReducer(p, includeCaps) {
      const group = new THREE.Group();
      group.add(meshFromGeometry(rectTransitionGeometry(p.width1, p.height1, p.width2, p.height2, p.length), materialSurface));
      if (includeCaps) {
        group.add(meshFromGeometry(rectCapGeometry(p.width1, p.height1, -p.length / 2, -1), materialCaps));
        group.add(meshFromGeometry(rectCapGeometry(p.width2, p.height2, p.length / 2, 1), materialCaps));
      }

      const topBottom = (p.width1 + p.width2) * Math.hypot(p.length, (p.height2 - p.height1) / 2);
      const sides = (p.height1 + p.height2) * Math.hypot(p.length, (p.width2 - p.width1) / 2);
      const areaMm2 = topBottom + sides + (includeCaps ? p.width1 * p.height1 + p.width2 * p.height2 : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectOffsetReducer(p, includeCaps) {
      const group = new THREE.Group();
      const widthIn = Math.max(1, p.width1);
      const heightIn = Math.max(1, p.height1);
      const widthOut = Math.max(1, p.width2);
      const heightOut = Math.max(1, p.height2);
      const totalLength = Math.max(1, p.length);
      const straightIn = Math.max(0, p.straightH || 0);
      const straightOut = Math.max(0, p.straightH1 || 0);
      const transformLength = Math.max(1, totalLength - straightIn - straightOut);
      const rawOffsetA2 = Number(p.offsetA2);
      const rawOffsetB2 = Number(p.offsetB2);
      const fallbackOffsetA2 = Number(p.offsetY);
      const fallbackOffsetB2 = Number(p.offsetX);
      const offsetA2 = Number.isFinite(rawOffsetA2) ? rawOffsetA2 : (Number.isFinite(fallbackOffsetA2) ? fallbackOffsetA2 : 0);
      const offsetB2 = Number.isFinite(rawOffsetB2) ? rawOffsetB2 : (Number.isFinite(fallbackOffsetB2) ? fallbackOffsetB2 : 0);

      const inputProfile = rectOffsetReducerProfile(heightIn, widthIn, 0, 0);
      const outputProfile = rectOffsetReducerProfile(heightOut, widthOut, offsetA2, offsetB2);
      const rings = [{ x: 0, profile: inputProfile }];
      let currentX = 0;
      if (straightIn > 0) {
        currentX += straightIn;
        rings.push({ x: currentX, profile: inputProfile });
      }
      currentX += transformLength;
      rings.push({ x: currentX, profile: outputProfile });
      if (straightOut > 0) {
        currentX += straightOut;
        rings.push({ x: currentX, profile: outputProfile });
      }

      const shell = rectOffsetReducerShellGeometry(rings);
      group.add(meshFromGeometry(shell, materialSurface));

      let areaMm2 = geometryArea(shell);
      if (includeCaps) {
        const inletCap = rectReducerTypeCapGeometry(0, inputProfile, -1);
        const outletCap = rectReducerTypeCapGeometry(currentX, outputProfile, 1);
        group.add(meshFromGeometry(inletCap, materialCaps));
        group.add(meshFromGeometry(outletCap, materialCaps));
        areaMm2 += geometryArea(inletCap) + geometryArea(outletCap);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectReducerTypes(p, includeCaps) {
      const group = new THREE.Group();
      const type = clampInteger(p.type || 1, 1, 4);
      const widthIn = Math.max(1, p.width1);
      const heightIn = Math.max(1, p.height1);
      const widthOut = Math.max(1, p.width2);
      const heightOut = Math.max(1, p.height2);
      const straightIn = Math.max(0, p.straightH || 0);
      const straightOut = Math.max(0, p.straightH1 || 0);
      const transitionLength = Math.max(1, p.length - straightIn - straightOut);
      const inletProfile = rectReducerTypeInletProfile(heightIn, widthIn);
      const outletProfile = rectReducerTypeOutletProfile(type, heightIn, widthIn, heightOut, widthOut);
      const pieces = [];
      let currentX = 0;

      if (straightIn > 0) {
        pieces.push(rectReducerTypeSectionGeometry(currentX, currentX + straightIn, inletProfile, inletProfile));
        currentX += straightIn;
      }

      pieces.push(rectReducerTypeSectionGeometry(currentX, currentX + transitionLength, inletProfile, outletProfile));
      currentX += transitionLength;

      if (straightOut > 0) {
        pieces.push(rectReducerTypeSectionGeometry(currentX, currentX + straightOut, outletProfile, outletProfile));
        currentX += straightOut;
      }

      const shell = mergeIndexedGeometries(pieces);
      group.add(meshFromGeometry(shell, materialSurface));
      let areaMm2 = geometryArea(shell);

      if (includeCaps) {
        const cap1 = rectReducerTypeCapGeometry(0, inletProfile, -1);
        const cap2 = rectReducerTypeCapGeometry(currentX, outletProfile, 1);
        group.add(meshFromGeometry(cap1, materialCaps));
        group.add(meshFromGeometry(cap2, materialCaps));
        areaMm2 += geometryArea(cap1) + geometryArea(cap2);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundRectTransition(p, includeCaps) {
      const result = roundRectGeometry(p.diameter / 2, p.width, p.height, p.length, 128, includeCaps);
      const group = new THREE.Group();
      group.add(meshFromGeometry(result.side, materialSurface));
      result.caps.forEach((cap) => group.add(meshFromGeometry(cap, materialCaps)));
      return finishProduct(group, result.areaMm2);
    }

    function buildRoundRectOffsetTransition(p, includeCaps) {
      const width = Math.max(1, p.width);
      const height = Math.max(1, p.height);
      const radius = Math.max(0.5, p.diameter / 2);
      const straightIn = Math.max(0, p.straightH || 0);
      const straightOut = Math.max(0, p.straightH1 || 0);
      const transitionLength = Math.max(1, p.length - straightIn - straightOut);
      const rawOffsetA1 = Number(p.offsetA1);
      const rawOffsetB1 = Number(p.offsetB1);
      const fallbackOffsetA1 = Number(p.offsetY);
      const fallbackOffsetB1 = Number(p.offsetX);
      const circleY = Number.isFinite(rawOffsetA1) ? rawOffsetA1 : (Number.isFinite(fallbackOffsetA1) ? fallbackOffsetA1 : 0);
      const circleZ = Number.isFinite(rawOffsetB1) ? rawOffsetB1 : (Number.isFinite(fallbackOffsetB1) ? fallbackOffsetB1 : 0);
      const segments = 64;
      const rectProfile = rectToRoundRectProfile(height, width, segments);
      const circleProfile = rectToRoundCircleProfile(radius, circleY, circleZ, segments);
      const rings = [];
      let currentX = 0;

      rings.push({ x: currentX, profile: rectProfile });
      if (straightIn > 0) {
        currentX += straightIn;
        rings.push({ x: currentX, profile: rectProfile });
      }

      currentX += transitionLength;
      rings.push({ x: currentX, profile: circleProfile });

      if (straightOut > 0) {
        currentX += straightOut;
        rings.push({ x: currentX, profile: circleProfile });
      }

      const side = rectToRoundRingsGeometry(rings, segments);
      const group = new THREE.Group();
      group.add(meshFromGeometry(side, materialSurface));
      let areaMm2 = geometryArea(side);

      const bead = new THREE.TorusGeometry(radius, 4, 16, segments);
      bead.rotateY(Math.PI / 2);
      bead.translate(currentX, circleY, circleZ);
      group.add(meshFromGeometry(bead, materialSurface));
      areaMm2 += geometryArea(bead);

      if (includeCaps) {
        const rectCap = rectToRoundProfileCapGeometry(0, rectProfile, -1);
        const circleCap = orientedCircleCapGeometry(radius, new THREE.Vector3(currentX, circleY, circleZ), new THREE.Vector3(1, 0, 0), segments);
        group.add(meshFromGeometry(rectCap, materialCaps));
        group.add(meshFromGeometry(circleCap, materialCaps));
        areaMm2 += geometryArea(rectCap) + geometryArea(circleCap);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectToRoundTypes(p, includeCaps) {
      const type = clampInteger(p.type || 1, 1, 4);
      const width = Math.max(1, p.width);
      const height = Math.max(1, p.height);
      const radius = Math.max(0.5, p.diameter / 2);
      const straightIn = Math.max(0, p.straightH || 0);
      const straightOut = Math.max(0, p.straightH1 || 0);
      const transitionLength = Math.max(1, p.length - straightIn - straightOut);
      const segments = 64;
      const rectProfile = rectToRoundRectProfile(height, width, segments);
      const circleCenter = rectToRoundCircleCenter(type, height, width, radius);
      const circleProfile = rectToRoundCircleProfile(radius, circleCenter.y, circleCenter.z, segments);
      const rings = [];
      let currentX = 0;

      rings.push({ x: currentX, profile: rectProfile });
      if (straightIn > 0) {
        currentX += straightIn;
        rings.push({ x: currentX, profile: rectProfile });
      }

      currentX += transitionLength;
      rings.push({ x: currentX, profile: circleProfile });

      if (straightOut > 0) {
        currentX += straightOut;
        rings.push({ x: currentX, profile: circleProfile });
      }

      const side = rectToRoundRingsGeometry(rings, segments);
      const group = new THREE.Group();
      group.add(meshFromGeometry(side, materialSurface));
      let areaMm2 = geometryArea(side);

      const bead = new THREE.TorusGeometry(radius, 4, 16, segments);
      bead.rotateY(Math.PI / 2);
      bead.translate(currentX, circleCenter.y, circleCenter.z);
      group.add(meshFromGeometry(bead, materialSurface));
      areaMm2 += geometryArea(bead);

      if (includeCaps) {
        const rectCap = rectToRoundProfileCapGeometry(0, rectProfile, -1);
        const circleCap = orientedCircleCapGeometry(radius, new THREE.Vector3(currentX, circleCenter.y, circleCenter.z), new THREE.Vector3(1, 0, 0), segments);
        group.add(meshFromGeometry(rectCap, materialCaps));
        group.add(meshFromGeometry(circleCap, materialCaps));
        areaMm2 += geometryArea(rectCap) + geometryArea(circleCap);
      }

      return finishProduct(group, areaMm2);
    }

    function buildSandwichRoundDuct(p, includeCaps) {
      const innerRadius = p.diameter / 2;
      const outerRadius = innerRadius + p.insulation;
      const group = new THREE.Group();
      const inner = new THREE.CylinderGeometry(innerRadius, innerRadius, p.length, 96, 1, true);
      const outer = new THREE.CylinderGeometry(outerRadius, outerRadius, p.length, 96, 1, true);
      inner.rotateX(Math.PI / 2);
      outer.rotateX(Math.PI / 2);
      group.add(meshFromGeometry(outer, materialOuterShell));
      group.add(meshFromGeometry(inner, materialInnerShell));

      let areaMm2 = Math.PI * (p.diameter + outerRadius * 2) * p.length;
      if (includeCaps) {
        group.add(meshFromGeometry(ringCapGeometry(innerRadius, outerRadius, -p.length / 2, -1, 96), materialCaps));
        group.add(meshFromGeometry(ringCapGeometry(innerRadius, outerRadius, p.length / 2, 1, 96), materialCaps));
        areaMm2 += 2 * Math.PI * (outerRadius * outerRadius - innerRadius * innerRadius);
      }

      return finishProduct(group, areaMm2);
    }

    function buildSandwichRectDuct(p, includeCaps) {
      const outerWidth = p.width + p.insulation * 2;
      const outerHeight = p.height + p.insulation * 2;
      const group = new THREE.Group();
      group.add(meshFromGeometry(rectTubeGeometry(outerWidth, outerHeight, p.length), materialOuterShell));
      group.add(meshFromGeometry(rectTubeGeometry(p.width, p.height, p.length), materialInnerShell));

      let areaMm2 = 2 * (p.width + p.height + outerWidth + outerHeight) * p.length;
      if (includeCaps) {
        group.add(meshFromGeometry(rectRingCapGeometry(p.width, p.height, outerWidth, outerHeight, -p.length / 2, -1), materialCaps));
        group.add(meshFromGeometry(rectRingCapGeometry(p.width, p.height, outerWidth, outerHeight, p.length / 2, 1), materialCaps));
        areaMm2 += 2 * (outerWidth * outerHeight - p.width * p.height);
      }

      return finishProduct(group, areaMm2);
    }

    function buildSandwichRoundElbow(p, includeCaps) {
      const innerRadius = p.diameter / 2;
      const outerRadius = innerRadius + p.insulation;
      const theta = degToRad(p.angle);
      const group = new THREE.Group();
      const inner = roundElbowGeometry(p.radius, innerRadius, theta, 96, 32, false);
      const outer = roundElbowGeometry(p.radius, outerRadius, theta, 96, 32, false);
      group.add(meshFromGeometry(outer.side, materialOuterShell));
      group.add(meshFromGeometry(inner.side, materialInnerShell));

      const arcLength = p.radius * Math.abs(theta);
      let areaMm2 = Math.PI * (p.diameter + outerRadius * 2) * arcLength;
      if (includeCaps) {
        group.add(meshFromGeometry(roundElbowRingCapGeometry(p.radius, innerRadius, outerRadius, 0, 48, -1), materialCaps));
        group.add(meshFromGeometry(roundElbowRingCapGeometry(p.radius, innerRadius, outerRadius, theta, 48, 1), materialCaps));
        areaMm2 += 2 * Math.PI * (outerRadius * outerRadius - innerRadius * innerRadius);
      }

      return finishProduct(group, areaMm2);
    }

    function buildSandwichRoundTee(p, includeCaps) {
      const group = new THREE.Group();
      const mainInner = buildRawRoundShell(p.mainDiameter / 2, p.mainLength, materialInnerShell);
      const mainOuter = buildRawRoundShell(p.mainDiameter / 2 + p.insulation, p.mainLength, materialOuterShell);
      group.add(mainOuter);
      group.add(mainInner);

      let areaMm2 = Math.PI * (p.mainDiameter + p.mainDiameter + p.insulation * 2) * p.mainLength;
      const count = Math.round(p.branchCount);

      for (let i = 0; i < count; i += 1) {
        const inner = buildRawRoundShell(p.branchDiameter / 2, p.branchLength, materialInnerShell);
        const outer = buildRawRoundShell(p.branchDiameter / 2 + p.insulation, p.branchLength, materialOuterShell);
        const offset = (i - (count - 1) / 2) * (p.branchDiameter + p.insulation * 2);
        [inner, outer].forEach((mesh) => {
          mesh.rotation.y = Math.PI / 2;
          mesh.position.z = offset;
          group.add(mesh);
        });
        areaMm2 += Math.PI * (p.branchDiameter + p.branchDiameter + p.insulation * 2) * p.branchLength;
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundTakeoff(p) {
      const radius = p.diameter / 2;
      const group = new THREE.Group();
      const branchGeometry = roundObliqueTakeoffGeometry(radius, p.saddleHeight, p.straightHeight, p.angle, 128, 24);
      const flangeGeometry = roundObliqueFlangeGeometry(radius, p.angle, 15, 128);
      group.add(meshFromGeometry(branchGeometry, materialSurface));
      group.add(meshFromGeometry(flangeGeometry, materialSurface));

      return finishProduct(group, geometryArea(branchGeometry) + geometryArea(flangeGeometry));
    }

    function buildRoundCollarTakeoff(p) {
      const radius = p.branchDiameter / 2;
      const mainRadius = p.mainDiameter / 2;
      const plateLength = p.plateLength;
      const group = new THREE.Group();

      const branchGeometry = roundCollarBranchGeometry(mainRadius, radius, p.saddleHeight, p.straightHeight, p.angle, 128, 24);
      group.add(meshFromGeometry(branchGeometry, materialSurface));

      const plateGeometry = roundCollarPlateGeometry(mainRadius, plateLength, radius, 20, p.angle, 128);
      const plate = meshFromGeometry(plateGeometry, materialSurface);
      plate.userData.skipEdges = true;
      group.add(plate);

      const areaMm2 = geometryArea(branchGeometry) + geometryArea(plateGeometry);
      return finishProduct(group, areaMm2);
    }

    function buildRoundTakeoffPlate(p, includeCaps) {
      const radius = p.diameter / 2;
      const height = p.saddleHeight + p.straightHeight;
      const group = new THREE.Group();
      const tube = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true);
      tube.translate(0, height / 2, 0);
      group.add(meshFromGeometry(tube, materialSurface));

      const plate = rectPlateRoundHoleGeometry(p.plateWidth, p.plateHeight, radius, 96);
      group.add(meshFromGeometry(plate, materialSurface));

      const areaMm2 = Math.PI * p.diameter * height
        + Math.max(0, p.plateWidth * p.plateHeight - Math.PI * radius * radius);
      return finishProduct(group, areaMm2);
    }

    function buildRoundCapTakeoff(p, includeCaps) {
      const group = new THREE.Group();
      const capRadius = p.diameter / 2;
      const shape = clampInteger(p.takeoffShape, 1, 2);
      const takeoffRadius = p.takeoffDiameter / 2;
      const l = p.lengthL ?? 0;
      const h = p.takeoffHeightH ?? p.takeoffHeight ?? 0;

      const base = horizontalCirclePlateWithHoleGeometry(
        capRadius,
        shape === 1
          ? { type: "circle", radius: takeoffRadius }
          : { type: "rect", width: p.takeoffRectA, depth: p.takeoffRectB },
        0,
        96
      );
      group.add(meshFromGeometry(base, materialSurface));

      if (l > 0) {
        const rim = new THREE.CylinderGeometry(capRadius, capRadius, l, 96, 1, true);
        rim.translate(0, -l / 2, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      if (shape === 1) {
        const takeoff = new THREE.CylinderGeometry(takeoffRadius, takeoffRadius, h, 96, 1, true);
        takeoff.translate(0, h / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
      } else {
        group.add(meshFromGeometry(openRectTakeoffBoxGeometry(p.takeoffRectA, p.takeoffRectB, h), materialSurface));
      }

      if (includeCaps) {
        if (shape === 1) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(takeoffRadius, h, 0, 0, 96, 1), materialCaps));
        } else {
          group.add(meshFromGeometry(horizontalRectCapGeometry(p.takeoffRectA, p.takeoffRectB, h, 1), materialCaps));
        }
      }

      const holeArea = shape === 1
        ? Math.PI * takeoffRadius * takeoffRadius
        : p.takeoffRectA * p.takeoffRectB;
      const baseArea = Math.PI * capRadius * capRadius - holeArea;
      const rimArea = Math.PI * p.diameter * l;
      const takeoffArea = shape === 1
        ? Math.PI * p.takeoffDiameter * h
        : 2 * (p.takeoffRectA + p.takeoffRectB) * h;
      const topCapArea = includeCaps ? holeArea : 0;
      const areaMm2 = baseArea + rimArea + takeoffArea + topCapArea;
      return finishProduct(group, areaMm2);
    }

    function buildRectTakeoff(p, includeCaps) {
      const group = new THREE.Group();
      group.add(meshFromGeometry(openRectTakeoffBoxGeometry(p.width, p.height, p.depthH), materialSurface));
      if (p.flangeA1 > 0) {
        group.add(meshFromGeometry(rectTakeoffFlangesGeometry(p.width, p.height, p.flangeA1), materialSurface));
      }
      const areaMm2 = 2 * (p.width + p.height) * p.depthH + 2 * (p.width + p.height) * p.flangeA1;
      return finishProduct(group, areaMm2);
    }

    function buildRectAdjustableFlangeTakeoff(p) {
      const group = new THREE.Group();
      const variant = clampInteger(p.variant, 1, 5);
      group.add(meshFromGeometry(openRectTakeoffBoxGeometry(p.width, p.height, p.depthH), materialSurface));

      const specs = getAdjustableFlangeSpecs(variant);
      let areaMm2 = 2 * (p.width + p.height) * p.depthH;
      if (p.flangeA1 > 0) {
        const flangeGeometry = buildAdjustableFlangeGeometry(p.width, p.height, p.flangeA1, specs);
        group.add(meshFromGeometry(flangeGeometry, materialSurface));
        areaMm2 += flangeAreaBySpecs(p.width, p.height, p.flangeA1, specs);
      }
      return finishProduct(group, areaMm2);
    }

    function buildRectBootTakeoff(p) {
      const variant = clampInteger(p.variant, 1, 2);
      const group = new THREE.Group();
      const bodyGeometry = rectBootTakeoffGeometry(p.width, p.depth, p.heightH, p.topHeightH1, variant, p.slopeLengthL, p.radiusR);
      const body = meshFromGeometry(bodyGeometry, materialSurface);
      body.userData.skipEdges = true;
      group.add(body);
      if (p.flangeA1 > 0) {
        group.add(meshFromGeometry(rectBootFlangesGeometry(p.width, p.depth, p.heightH, p.topHeightH1, p.flangeA1, variant, p.slopeLengthL, p.radiusR), materialSurface));
      }

      const areaMm2 = geometryArea(bodyGeometry) + 2 * (p.width + p.depth) * p.flangeA1;
      return finishProduct(group, areaMm2);
    }

    function buildRectTakeoffPlate(p, includeCaps) {
      const h = p.heightH ?? p.length;
      const group = new THREE.Group();
      group.add(meshFromGeometry(openRectTakeoffBoxGeometry(p.width, p.height, h), materialSurface));
      group.add(meshFromGeometry(rectPlateRectHoleGeometry(p.plateWidth, p.plateHeight, p.width, p.height, 0), materialSurface));
      if (includeCaps) {
        group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, h, 1), materialCaps));
      }
      const plateArea = Math.max(0, p.plateWidth * p.plateHeight - p.width * p.height);
      const areaMm2 = 2 * (p.width + p.height) * h + plateArea + (includeCaps ? p.width * p.height : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectCollarPlateTakeoff(p) {
      const group = new THREE.Group();
      const a = p.widthA;
      const b = p.lengthB;
      const h = p.heightH;
      const d = p.diameterD;
      const a1 = p.padA1;
      const b1 = p.padB1;

      const plateSpanX = a + 2 * a1;
      const plateSpanZ = b + 2 * b1;
      const halfA = a / 2;
      const halfB = b / 2;
      const halfPlateZ = plateSpanZ / 2;
      const halfPlateX = plateSpanX / 2;
      const radius = Math.max(d / 2, halfPlateX + 1);
      const zSteps = 36;
      const xSteps = 48;

      const yOnSaddle = (x) => {
        const clamped = Math.max(-radius, Math.min(radius, x));
        return Math.sqrt(Math.max(0, radius * radius - clamped * clamped)) - radius;
      };

      const neck = rectCollarNeckGeometry(a, b, h, yOnSaddle, 64);

      const holeLeft = -halfA;
      const holeRight = halfA;
      const holeFront = -halfB;
      const holeBack = halfB;

      const plateLeft = curvedPatchGeometry(-halfPlateX, holeLeft, -halfPlateZ, halfPlateZ, yOnSaddle, 10, zSteps);
      const plateRight = curvedPatchGeometry(holeRight, halfPlateX, -halfPlateZ, halfPlateZ, yOnSaddle, 10, zSteps);
      const plateFront = curvedPatchGeometry(holeLeft, holeRight, -halfPlateZ, holeFront, yOnSaddle, xSteps, 8);
      const plateBack = curvedPatchGeometry(holeLeft, holeRight, holeBack, halfPlateZ, yOnSaddle, xSteps, 8);
      const plate = mergeIndexedGeometries([plateLeft, plateRight, plateFront, plateBack]);
      const body = mergeIndexedGeometries([neck, plate]);
      group.add(meshFromGeometry(body, materialSurface));

      const neckArea = 2 * (a + b) * h;
      const plateArea = geometryArea(plate);
      const areaMm2 = neckArea + plateArea;
      return finishProduct(group, areaMm2);
    }

    function buildSlotTakeoff(p, includeCaps) {
      const bodyLength = p.lengthB + 16;
      const bodyHeight = p.heightA + 3;
      const hasCurvedPlate = Math.round(p.hasCurvedPlate) === 1;
      const plateRadius = Math.max(p.plateDiameterD / 2, p.depthH / 2 + p.flangeA1 + 1);
      const group = new THREE.Group();
      const bodyGeometry = hasCurvedPlate
        ? curvedSlotBodyGeometry(bodyLength, bodyHeight, p.depthH, plateRadius)
        : openSlotBoxGeometry(bodyLength, bodyHeight, p.depthH);
      group.add(meshFromGeometry(bodyGeometry, materialSurface));

      let areaMm2 = hasCurvedPlate ? geometryArea(bodyGeometry) : 2 * (bodyLength + p.depthH) * bodyHeight;

      if (!hasCurvedPlate && p.flangeA1 > 0) {
        group.add(meshFromGeometry(longBentFlangeGeometry(bodyLength, bodyHeight / 2, -p.depthH / 2, p.flangeA1), materialSurface));
        group.add(meshFromGeometry(longBentFlangeGeometry(bodyLength, bodyHeight / 2, p.depthH / 2, p.flangeA1), materialSurface));
        group.add(meshFromGeometry(endBentFlangeGeometry(p.depthH, bodyHeight / 2, -bodyLength / 2, p.flangeA1), materialSurface));
        group.add(meshFromGeometry(endBentFlangeGeometry(p.depthH, bodyHeight / 2, bodyLength / 2, p.flangeA1), materialSurface));
        areaMm2 += 2 * (bodyLength + p.depthH) * p.flangeA1;
      }

      if (hasCurvedPlate) {
        const plate = curvedSlotPlateGeometry(plateRadius, bodyLength, p.depthH, p.flangeA1);
        plate.translate(0, -bodyHeight / 2, 0);
        group.add(meshFromGeometry(plate, materialSurface));
        areaMm2 += geometryArea(plate);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundCap(p, includeCaps) {
      const group = new THREE.Group();
      const radius = p.diameter / 2;
      const l = p.lengthL ?? p.height ?? 0;
      // Один торец заглушки всегда присутствует и считается.
      group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, 0, 0, 0, 96, 1), materialSurface));
      if (l > 0) {
        const rim = new THREE.CylinderGeometry(radius, radius, l, 96, 1, true);
        rim.translate(0, -l / 2, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }
      if (includeCaps) {
        group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, -l, 0, 0, 96, -1), materialCaps));
      }
      const areaMm2 = Math.PI * radius * radius + Math.PI * p.diameter * l + (includeCaps ? Math.PI * radius * radius : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRoundCapDrain(p, includeCaps) {
      const group = new THREE.Group();
      const radius = p.diameter / 2;
      const l = p.lengthL ?? 0;
      const h = Math.max(0, p.hoodHeightH ?? 0);
      if (l > 0) {
        const rim = new THREE.CylinderGeometry(radius, radius, l, 96, 1, true);
        rim.translate(0, -l / 2, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      let hoodArea = 0;
      if (h > 0) {
        const hoodRadius = radius;
        const hood = new THREE.ConeGeometry(hoodRadius, h, 96, 1, true);
        hood.translate(0, h / 2, 0);
        group.add(meshFromGeometry(hood, materialSurface));
        hoodArea = Math.PI * hoodRadius * Math.hypot(hoodRadius, h);
      }

      if (includeCaps) {
        group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, -l, 0, 0, 96, -1), materialCaps));
      }

      const rimArea = Math.PI * p.diameter * l;
      const capArea = includeCaps ? Math.PI * radius * radius : 0;
      const areaMm2 = rimArea + hoodArea + capArea;
      return finishProduct(group, areaMm2);
    }

    function buildRoundCapMesh(p, includeCaps) {
      const group = new THREE.Group();
      const radius = p.diameter / 2;
      const l = p.lengthL ?? p.height ?? 0;

      if (l > 0) {
        const rim = new THREE.CylinderGeometry(radius, radius, l, 96, 1, true);
        rim.translate(0, -l / 2, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      const meshDisc = new THREE.Mesh(
        horizontalCircleCapGeometry(radius, 0, 0, 0, 96, 1),
        new THREE.MeshBasicMaterial({
          color: 0x6f7c78,
          transparent: true,
          opacity: 0.22,
          wireframe: true,
          side: THREE.DoubleSide
        })
      );
      meshDisc.userData.skipEdges = true;
      group.add(meshDisc);

      if (includeCaps) {
        group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, -l, 0, 0, 96, -1), materialCaps));
      }

      // По требованию: площадь как у обычной круглой заглушки.
      const areaMm2 = Math.PI * radius * radius + Math.PI * p.diameter * l + (includeCaps ? Math.PI * radius * radius : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectCap(p, includeCaps) {
      const group = new THREE.Group();
      group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, 0, 1), materialSurface));
      if (p.rim > 0) {
        const rim = openRectTakeoffBoxGeometry(p.width, p.height, p.rim);
        rim.translate(0, -p.rim, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }
      if (includeCaps) {
        group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, -p.rim, -1), materialSurface));
      }
      const faceMultiplier = includeCaps ? 2 : 1;
      const areaMm2 = faceMultiplier * p.width * p.height + 2 * (p.width + p.height) * p.rim;
      return finishProduct(group, areaMm2);
    }

    function buildRectCapMesh(p, includeCaps) {
      const group = new THREE.Group();
      if (p.rim > 0) {
        const rim = openRectTakeoffBoxGeometry(p.width, p.height, p.rim);
        rim.translate(0, -p.rim, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }
      addRectGrille(group, p.width, p.height);

      if (includeCaps) {
        group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, -p.rim, -1), materialSurface));
      }

      const faceMultiplier = includeCaps ? 2 : 1;
      const areaMm2 = faceMultiplier * p.width * p.height + 2 * (p.width + p.height) * p.rim;
      return finishProduct(group, areaMm2);
    }

    function addRectGrille(group, width, depth) {
      const frame = Math.max(6, Math.min(width, depth) * 0.02);
      const bar = Math.max(3, Math.min(width, depth) * 0.01);
      const y = 0.8;
      const material = new THREE.MeshStandardMaterial({
        color: 0x7f8a86,
        metalness: 0.35,
        roughness: 0.45,
        side: THREE.DoubleSide
      });

      const xMin = -width / 2 + frame;
      const xMax = width / 2 - frame;
      const zMin = -depth / 2 + frame;
      const zMax = depth / 2 - frame;

      const pitch = Math.max(28, Math.min(width, depth) / 8);
      const verticalCount = Math.max(2, Math.floor((xMax - xMin) / pitch));
      const horizontalCount = Math.max(2, Math.floor((zMax - zMin) / pitch));

      const addBar = (w, d, x, z) => {
        const g = new THREE.BoxGeometry(w, bar, d);
        g.translate(x, y, z);
        const m = meshFromGeometry(g, material);
        m.userData.skipEdges = true;
        group.add(m);
      };

      // Рамка решетки
      addBar(width, frame, 0, -depth / 2 + frame / 2);
      addBar(width, frame, 0, depth / 2 - frame / 2);
      addBar(frame, depth - 2 * frame, -width / 2 + frame / 2, 0);
      addBar(frame, depth - 2 * frame, width / 2 - frame / 2, 0);

      // Вертикальные полосы
      for (let i = 0; i <= verticalCount; i += 1) {
        const t = i / verticalCount;
        const x = xMin + t * (xMax - xMin);
        addBar(bar, depth - 2 * frame, x, 0);
      }

      // Горизонтальные полосы
      for (let i = 0; i <= horizontalCount; i += 1) {
        const t = i / horizontalCount;
        const z = zMin + t * (zMax - zMin);
        addBar(width - 2 * frame, bar, 0, z);
      }
    }

    function buildRectCapDrain(p, includeCaps) {
      const group = new THREE.Group();
      if (p.rim > 0) {
        const rim = openRectTakeoffBoxGeometry(p.width, p.height, p.rim);
        rim.translate(0, -p.rim, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      const hoodHeight = Math.max(0, p.hoodHeight ?? 0);
      let hoodArea = 0;
      if (hoodHeight > 0) {
        const neck = Math.max(18, Math.min(p.width, p.height) * 0.12);
        const holeRadius = neck * 0.38;
        const hood = rectToRectHoodGeometryY(
          p.width,
          p.height,
          neck,
          neck,
          0,
          hoodHeight
        );
        group.add(meshFromGeometry(hood, materialSurface));
        hoodArea += geometryArea(hood);

        // Верхняя площадка у горловины с круглым отверстием (без цилиндра).
        const throatPlate = rectPlateRoundHoleGeometry(neck, neck, holeRadius, 64);
        throatPlate.translate(0, hoodHeight, 0);
        group.add(meshFromGeometry(throatPlate, materialSurface));
        hoodArea += Math.max(0, neck * neck - Math.PI * holeRadius * holeRadius);
      }

      if (includeCaps) {
        group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, -p.rim, -1), materialSurface));
      }

      const rimArea = 2 * (p.width + p.height) * p.rim;
      const areaMm2 = rimArea + hoodArea + (includeCaps ? p.width * p.height : 0);
      return finishProduct(group, areaMm2);
    }

    function buildRectCapRoundTakeoff(p, includeCaps) {
      const group = new THREE.Group();
      const radius = p.diameter / 2;
      const takeoffLength = Math.max(0, p.takeoffLength ?? 0);

      const topPlate = rectPlateRoundHoleGeometry(p.width, p.height, radius, 96);
      group.add(meshFromGeometry(topPlate, materialSurface));

      if (p.rim > 0) {
        const rim = openRectTakeoffBoxGeometry(p.width, p.height, p.rim);
        rim.translate(0, -p.rim, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      if (takeoffLength > 0) {
        const takeoff = new THREE.CylinderGeometry(radius, radius, takeoffLength, 96, 1, true);
        takeoff.translate(0, takeoffLength / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
      }

      if (includeCaps) {
        if (p.rim > 0) {
          group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, -p.rim, -1), materialSurface));
        }
        if (takeoffLength > 0) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(radius, takeoffLength, 0, 0, 96, 1), materialSurface));
        }
      }

      const holeArea = Math.PI * radius * radius;
      const plateArea = p.width * p.height - holeArea;
      const rimArea = 2 * (p.width + p.height) * p.rim;
      const takeoffArea = Math.PI * p.diameter * takeoffLength;
      const bottomCapArea = includeCaps && p.rim > 0 ? p.width * p.height : 0;
      const topCapArea = includeCaps && takeoffLength > 0 ? holeArea : 0;
      const areaMm2 = plateArea + rimArea + takeoffArea + bottomCapArea + topCapArea;
      return finishProduct(group, areaMm2);
    }

    function buildRectCapRectTakeoff(p, includeCaps) {
      const group = new THREE.Group();
      const takeoffLength = Math.max(0, p.takeoffLength ?? 0);

      const topPlate = rectPlateRectHoleGeometry(p.width, p.height, p.takeoffWidth, p.takeoffHeight, 0);
      group.add(meshFromGeometry(topPlate, materialSurface));

      if (p.rim > 0) {
        const rim = openRectTakeoffBoxGeometry(p.width, p.height, p.rim);
        rim.translate(0, -p.rim, 0);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      if (takeoffLength > 0) {
        const takeoff = openRectTakeoffBoxGeometry(p.takeoffWidth, p.takeoffHeight, takeoffLength);
        group.add(meshFromGeometry(takeoff, materialSurface));
      }

      if (includeCaps) {
        if (p.rim > 0) {
          group.add(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, -p.rim, -1), materialSurface));
        }
        if (takeoffLength > 0) {
          group.add(meshFromGeometry(horizontalRectCapGeometry(p.takeoffWidth, p.takeoffHeight, takeoffLength, 1), materialSurface));
        }
      }

      const holeArea = p.takeoffWidth * p.takeoffHeight;
      const plateArea = p.width * p.height - holeArea;
      const rimArea = 2 * (p.width + p.height) * p.rim;
      const takeoffArea = 2 * (p.takeoffWidth + p.takeoffHeight) * takeoffLength;
      const bottomCapArea = includeCaps && p.rim > 0 ? p.width * p.height : 0;
      const topCapArea = includeCaps && takeoffLength > 0 ? holeArea : 0;
      const areaMm2 = plateArea + rimArea + takeoffArea + bottomCapArea + topCapArea;
      return finishProduct(group, areaMm2);
    }

    function buildRoundSheet(p, includeCaps) {
      const radius = p.diameter / 2;
      const mode = clampInteger(p.holeMode ?? 0, 0, 2);
      let geometry;
      let areaMm2Single = Math.PI * radius * radius;
      if (mode === 1) {
        geometry = horizontalCirclePlateWithHoleGeometry(
          radius,
          { type: "circle", radius: p.holeDiameter / 2 },
          0,
          96
        );
        const holeRadius = p.holeDiameter / 2;
        areaMm2Single -= Math.PI * holeRadius * holeRadius;
      } else if (mode === 2) {
        geometry = horizontalCirclePlateWithHoleGeometry(
          radius,
          { type: "rect", width: p.holeWidth, depth: p.holeHeight },
          0,
          96
        );
        areaMm2Single -= p.holeWidth * p.holeHeight;
      } else {
        geometry = horizontalCircleCapGeometry(radius, 0, 0, 0, 96, 1);
      }
      const group = groupWith(meshFromGeometry(geometry, materialSurface));
      const areaMm2 = Math.max(0, areaMm2Single);
      return finishProduct(group, areaMm2);
    }

    function buildRoundSheetRoundHole(p, includeCaps) {
      const outerRadius = p.diameter / 2;
      const innerRadius = p.holeDiameter / 2;
      const group = groupWith(meshFromGeometry(ringCapGeometry(innerRadius, outerRadius, 0, 1, 96), materialCaps));
      const areaMm2 = Math.max(0, Math.PI * (outerRadius * outerRadius - innerRadius * innerRadius)) * p.sides;
      return finishProduct(group, areaMm2);
    }

    function buildRoundSheetRectHole(p, includeCaps) {
      const group = groupWith(meshFromGeometry(circleCapGeometry(p.diameter / 2, 0, 1, 96), materialCaps));
      const areaMm2 = Math.max(0, Math.PI * (p.diameter / 2) ** 2 - p.holeWidth * p.holeHeight) * p.sides;
      return finishProduct(group, areaMm2);
    }

    function buildRectSheet(p, includeCaps) {
      const group = groupWith(meshFromGeometry(horizontalRectCapGeometry(p.width, p.height, 0, 1), materialSurface));
      const areaMm2 = p.width * p.height;
      return finishProduct(group, areaMm2);
    }

    function buildRectHood(p, includeCaps) {
      const result = rawRectHood(p);
      return finishProduct(result.group, result.areaMm2);
    }

    function buildRectHoodZvo1(p, includeCaps) {
      const group = new THREE.Group();
      const topA = p.topA;
      const topB = p.topB;
      const h = p.heightH;
      const h1 = Math.min(p.straightH1, h);
      const bottomStrip = 120;
      const roundCount = clampInteger(p.roundCount, 1, 3);
      const roundRadius = p.roundDiameter / 2;

      const holeCenters = [];
      for (let i = 0; i < roundCount; i += 1) {
        holeCenters.push((i - (roundCount - 1) / 2) * p.spacing);
      }
      const topPlate = rectPlateRoundHolesGeometry(topA, topB, roundRadius, holeCenters, 96);
      group.add(meshFromGeometry(topPlate, materialSurface));

      const frontWall = zvo1ProfileWallGeometry(topA, h, h1, bottomStrip, -topB / 2);
      const backWall = zvo1ProfileWallGeometry(topA, h, h1, bottomStrip, topB / 2);
      group.add(meshFromGeometry(frontWall, materialSurface));
      group.add(meshFromGeometry(backWall, materialSurface));
      const sideLeftH1 = verticalRectWallGeometry(topB, h1, -topA / 2, 0, -h1);
      const sideRightH1 = verticalRectWallGeometry(topB, h1, topA / 2, 0, -h1);
      group.add(meshFromGeometry(sideLeftH1, materialSurface));
      group.add(meshFromGeometry(sideRightH1, materialSurface));

      const strip = horizontalRectCapGeometry(bottomStrip, topB, -h, 1);
      group.add(meshFromGeometry(strip, materialSurface));

      let areaMm2 = geometryArea(frontWall) + geometryArea(backWall) + bottomStrip * topB;
      areaMm2 += 2 * topB * h1;
      areaMm2 += topA * topB - roundCount * Math.PI * roundRadius * roundRadius;

      for (let i = 0; i < roundCount; i += 1) {
        const offset = holeCenters[i];
        const takeoff = new THREE.CylinderGeometry(roundRadius, roundRadius, p.takeoffLength, 96, 1, true);
        takeoff.translate(offset, p.takeoffLength / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
        areaMm2 += Math.PI * p.roundDiameter * p.takeoffLength;
        if (includeCaps) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(roundRadius, p.takeoffLength, offset, 0, 96, 1), materialCaps));
          areaMm2 += Math.PI * roundRadius * roundRadius;
        }
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectHoodZvo2(p, includeCaps) {
      const group = new THREE.Group();
      const bottomA = p.bottomA;
      const topA1 = p.topA1;
      const sizeB = p.sizeB;
      const h = p.heightH;
      const h1 = Math.min(p.straightH1, h);
      const bottomStrip = 120;
      const roundCount = clampInteger(p.roundCount, 1, 3);
      const roundRadius = p.roundDiameter / 2;

      const holeCenters = [];
      for (let i = 0; i < roundCount; i += 1) {
        holeCenters.push((i - (roundCount - 1) / 2) * p.spacing);
      }

      const topPlate = rectPlateRoundHolesGeometry(topA1, sizeB, roundRadius, holeCenters, 96);
      group.add(meshFromGeometry(topPlate, materialSurface));

      const frontWall = zvo2ProfileWallGeometry(bottomA, topA1, h, h1, bottomStrip, -sizeB / 2);
      const backWall = zvo2ProfileWallGeometry(bottomA, topA1, h, h1, bottomStrip, sizeB / 2);
      group.add(meshFromGeometry(frontWall, materialSurface));
      group.add(meshFromGeometry(backWall, materialSurface));

      const sideLeft = zvo2SideShellGeometry(bottomA, topA1, sizeB, h, h1, -1);
      const sideRight = zvo2SideShellGeometry(bottomA, topA1, sizeB, h, h1, 1);
      group.add(meshFromGeometry(sideLeft, materialSurface));
      group.add(meshFromGeometry(sideRight, materialSurface));

      const strip = horizontalRectCapGeometry(bottomStrip, sizeB, -h, 1);
      group.add(meshFromGeometry(strip, materialSurface));

      let areaMm2 = geometryArea(frontWall) + geometryArea(backWall) + geometryArea(sideLeft) + geometryArea(sideRight) + bottomStrip * sizeB;
      areaMm2 += topA1 * sizeB - roundCount * Math.PI * roundRadius * roundRadius;

      for (let i = 0; i < roundCount; i += 1) {
        const offset = holeCenters[i];
        const takeoff = new THREE.CylinderGeometry(roundRadius, roundRadius, p.takeoffLength, 96, 1, true);
        takeoff.translate(offset, p.takeoffLength / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
        areaMm2 += Math.PI * p.roundDiameter * p.takeoffLength;
        if (includeCaps) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(roundRadius, p.takeoffLength, offset, 0, 96, 1), materialCaps));
          areaMm2 += Math.PI * roundRadius * roundRadius;
        }
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectHoodZvp1(p, includeCaps) {
      const group = new THREE.Group();
      const a = p.sizeA;
      const b = p.sizeB;
      const h = p.heightH;
      const h1 = Math.min(p.straightH1, h);
      const bottomStrip = 120;
      const roundCount = clampInteger(p.roundCount, 1, 3);
      const roundRadius = p.roundDiameter / 2;

      const holeCenters = [];
      for (let i = 0; i < roundCount; i += 1) {
        holeCenters.push((i - (roundCount - 1) / 2) * p.spacing);
      }

      const topPlate = rectPlateRoundHolesGeometry(a, b, roundRadius, holeCenters, 96);
      group.add(meshFromGeometry(topPlate, materialSurface));

      const frontWall = zvp1ProfileWallGeometry(a, h, h1, bottomStrip, -b / 2);
      const backWall = zvp1ProfileWallGeometry(a, h, h1, bottomStrip, b / 2);
      group.add(meshFromGeometry(frontWall, materialSurface));
      group.add(meshFromGeometry(backWall, materialSurface));

      const leftWall = verticalRectWallGeometry(b, h1, -a / 2, 0, -h1);
      const rightWall = verticalRectWallGeometry(b, h, a / 2, 0, -h);
      group.add(meshFromGeometry(leftWall, materialSurface));
      group.add(meshFromGeometry(rightWall, materialSurface));

      const xJoin = a / 2 - bottomStrip;
      // Нижняя пластина: поперек A и прижата к прямой (правой) стенке.
      const stripCenterX = a / 2 - bottomStrip / 2;
      const strip = horizontalRectCapGeometry(bottomStrip, b, -h, 1, stripCenterX, 0);
      group.add(meshFromGeometry(strip, materialSurface));

      let areaMm2 = topPlateAreaWithRoundHoles(a, b, roundRadius, roundCount);
      areaMm2 += geometryArea(frontWall) + geometryArea(backWall);
      areaMm2 += 2 * b * h;
      areaMm2 += bottomStrip * b;

      for (let i = 0; i < roundCount; i += 1) {
        const offset = holeCenters[i];
        const takeoff = new THREE.CylinderGeometry(roundRadius, roundRadius, p.takeoffLength, 96, 1, true);
        takeoff.translate(offset, p.takeoffLength / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
        areaMm2 += Math.PI * p.roundDiameter * p.takeoffLength;
        if (includeCaps) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(roundRadius, p.takeoffLength, offset, 0, 96, 1), materialCaps));
          areaMm2 += Math.PI * roundRadius * roundRadius;
        }
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectHoodZvp2(p, includeCaps) {
      const group = new THREE.Group();
      const a = p.sizeA;
      const b = p.sizeB;
      const h = p.heightH;
      const h1 = Math.min(p.straightH1, h);
      const topA1 = Math.min(p.topA1, a);
      const bottomStrip = 120;
      const roundCount = clampInteger(p.roundCount, 1, 3);
      const roundRadius = p.roundDiameter / 2;

      const holeCenters = [];
      for (let i = 0; i < roundCount; i += 1) {
        holeCenters.push((i - (roundCount - 1) / 2) * p.spacing);
      }

      const topLeftX = a / 2 - topA1;
      const topWidth = topA1;
      const topCenterX = (topLeftX + a / 2) / 2;
      const localHoleCenters = holeCenters.map((center) => center);
      const topPlate = rectPlateRoundHolesGeometry(topWidth, b, roundRadius, localHoleCenters, 96);
      topPlate.translate(topCenterX, 0, 0);
      group.add(meshFromGeometry(topPlate, materialSurface));

      const frontWall = zvp2ProfileWallGeometry(a, topA1, h, h1, -b / 2);
      const backWall = zvp2ProfileWallGeometry(a, topA1, h, h1, b / 2);
      group.add(meshFromGeometry(frontWall, materialSurface));
      group.add(meshFromGeometry(backWall, materialSurface));

      // Левая боковая грань ZVP-2: нижняя вертикаль + верхний скос (H1 от нижней грани).
      const yBottom = -h;
      const yKneeLeft = yBottom + h1;
      const halfA = a / 2;
      const xTopSkew = halfA - topA1;
      let leftWall;
      if (yKneeLeft >= -1) {
        leftWall = verticalRectWallGeometry(b, h, -a / 2, 0, -h);
      } else {
        const halfB = b / 2;
        const leftVerticalPart = indexedGeometry(
          [
            -halfA, yBottom, -halfB,
            -halfA, yBottom,  halfB,
            -halfA, yKneeLeft,  halfB,
            -halfA, yKneeLeft, -halfB
          ],
          [0, 1, 2, 0, 2, 3]
        );
        const leftSlopePart = indexedGeometry(
          [
            -halfA, yKneeLeft, -halfB,
            -halfA, yKneeLeft,  halfB,
             xTopSkew, 0,        halfB,
             xTopSkew, 0,       -halfB
          ],
          [0, 1, 2, 0, 2, 3]
        );
        leftWall = mergeIndexedGeometries([leftVerticalPart, leftSlopePart]);
      }
      const rightWall = verticalRectWallGeometry(b, h, a / 2, 0, -h);
      group.add(meshFromGeometry(leftWall, materialSurface));
      group.add(meshFromGeometry(rightWall, materialSurface));

      // Нижняя пластина прижата к прямой (правой) грани.
      const stripCenterX = a / 2 - bottomStrip / 2;
      const strip = horizontalRectCapGeometry(bottomStrip, b, -h, 1, stripCenterX, 0);
      group.add(meshFromGeometry(strip, materialSurface));

      let areaMm2 = topPlateAreaWithRoundHoles(topWidth, b, roundRadius, roundCount);
      areaMm2 += geometryArea(frontWall) + geometryArea(backWall);
      areaMm2 += geometryArea(leftWall) + geometryArea(rightWall);
      areaMm2 += bottomStrip * b;

      for (let i = 0; i < roundCount; i += 1) {
        const offset = topCenterX + localHoleCenters[i];
        const takeoff = new THREE.CylinderGeometry(roundRadius, roundRadius, p.takeoffLength, 96, 1, true);
        takeoff.translate(offset, p.takeoffLength / 2, 0);
        group.add(meshFromGeometry(takeoff, materialSurface));
        areaMm2 += Math.PI * p.roundDiameter * p.takeoffLength;
        if (includeCaps) {
          group.add(meshFromGeometry(horizontalCircleCapGeometry(roundRadius, p.takeoffLength, offset, 0, 96, 1), materialCaps));
          areaMm2 += Math.PI * roundRadius * roundRadius;
        }
      }

      return finishProduct(group, areaMm2);
    }

    function buildRectHoodTakeoffs(p, includeCaps) {
      const group = new THREE.Group();
      const roundCount = Math.round(p.roundCount);
      const rectCount = Math.round(p.rectCount);
      const roundRadius = p.roundDiameter / 2;
      const topOffsetX = -p.baseWidth / 2 + p.insetH2 + p.topWidth / 2;
      const topOffsetY = p.baseDepth / 2 - p.insetH1 - p.topDepth / 2;

      const body = rectTransitionGeometry(
        p.baseWidth,
        p.baseDepth,
        p.topWidth,
        p.topDepth,
        p.height,
        topOffsetX,
        topOffsetY
      );
      group.add(meshFromGeometry(body, materialSurface));

      const roundCenters = [];
      for (let i = 0; i < roundCount; i += 1) {
        roundCenters.push((i - (roundCount - 1) / 2) * p.spacing);
      }
      const rectCenters = [];
      for (let i = 0; i < rectCount; i += 1) {
        rectCenters.push((i - (rectCount - 1) / 2) * p.spacing);
      }

      const topPlate = rectPlateMixedHolesGeometry(
        p.topWidth,
        p.topDepth,
        roundRadius,
        roundCenters,
        p.rectWidth,
        p.rectHeight,
        rectCenters,
        96
      );
      // До общего поворота группы переводим пластину в XY, чтобы после него она стала крышкой.
      topPlate.rotateX(Math.PI / 2);
      topPlate.translate(topOffsetX, topOffsetY, p.height / 2);
      group.add(meshFromGeometry(topPlate, materialSurface));

      if (p.rim > 0) {
        const rim = rectTubeGeometry(p.baseWidth, p.baseDepth, p.rim);
        rim.translate(0, 0, -p.height / 2 - p.rim / 2);
        group.add(meshFromGeometry(rim, materialSurface));
      }

      let areaMm2 = geometryArea(body);
      areaMm2 += topPlateAreaWithMixedHoles(
        p.topWidth,
        p.topDepth,
        roundRadius,
        roundCount,
        p.rectWidth,
        p.rectHeight,
        rectCount
      );
      areaMm2 += 2 * (p.baseWidth + p.baseDepth) * p.rim;

      for (let i = 0; i < roundCount; i += 1) {
        const offset = roundCenters[i];
        const takeoff = buildRawRoundTakeoff(p.roundDiameter, p.takeoffLength, 90);
        takeoff.group.position.x = topOffsetX + offset;
        takeoff.group.position.y = topOffsetY;
        takeoff.group.position.z = p.height / 2 + p.takeoffLength / 2;
        group.add(takeoff.group);
        areaMm2 += takeoff.areaMm2;
      }

      for (let i = 0; i < rectCount; i += 1) {
        const rect = meshFromGeometry(rectTubeGeometry(p.rectWidth, p.rectHeight, p.takeoffLength), materialSurface);
        rect.position.x = topOffsetX + rectCenters[i];
        rect.position.y = topOffsetY;
        rect.position.z = p.height / 2 + p.takeoffLength / 2;
        group.add(rect);
        areaMm2 += 2 * (p.rectWidth + p.rectHeight) * p.takeoffLength;
      }

      // Приводим ориентацию к общему виду изделий: врезки направлены вверх.
      group.rotation.x = -Math.PI / 2;

      return finishProduct(group, areaMm2);
    }

    function buildRoundCross(p, includeCaps) {
      const wall = 2;
      const beadThickness = 4;
      const mainNominalRadius = p.mainDiameter / 2;
      const mainRadius = mainNominalRadius + wall;
      const topRadius = p.topDiameter / 2 + wall;
      const bottomRadius = p.bottomDiameter / 2 + wall;
      const sideNeck = Math.max(0, p.sideNeckA || 0);
      const centerLength = Math.max(1, p.centerLength);
      const totalMainLength = centerLength + 2 * sideNeck;
      const group = new THREE.Group();
      const evaluator = new Evaluator();
      evaluator.useGroups = false;

      let outer = roundCrossBrush(mainRadius, totalMainLength, 0, 0, 0, 0, 0, Math.PI / 2);
      if (p.topDiameter > 0) {
        const topLen = mainNominalRadius + Math.max(0, p.topHeightH || 0) + Math.max(0, p.topNeckA1 || 0);
        const topOuter = roundCrossBrush(topRadius, topLen, 0, topLen / 2, 0, 0, 0, 0);
        outer = evaluator.evaluate(outer, topOuter, ADDITION);
      }
      if (p.bottomDiameter > 0) {
        const bottomLen = mainNominalRadius + Math.max(0, p.bottomHeightH2 || 0) + Math.max(0, p.bottomNeckA2 || 0);
        const bottomOuter = roundCrossBrush(bottomRadius, bottomLen, 0, -bottomLen / 2, 0, 0, 0, 0);
        outer = evaluator.evaluate(outer, bottomOuter, ADDITION);
      }

      let inner = roundCrossBrush(mainNominalRadius, totalMainLength + 20, 0, 0, 0, 0, 0, Math.PI / 2);
      if (p.topDiameter > 0) {
        const topInnerLen = mainNominalRadius + Math.max(0, p.topHeightH || 0) + Math.max(0, p.topNeckA1 || 0) + 20;
        const topInner = roundCrossBrush(p.topDiameter / 2, topInnerLen, 0, topInnerLen / 2 - 10, 0, 0, 0, 0);
        inner = evaluator.evaluate(inner, topInner, ADDITION);
      }
      if (p.bottomDiameter > 0) {
        const bottomInnerLen = mainNominalRadius + Math.max(0, p.bottomHeightH2 || 0) + Math.max(0, p.bottomNeckA2 || 0) + 20;
        const bottomInner = roundCrossBrush(p.bottomDiameter / 2, bottomInnerLen, 0, -(bottomInnerLen / 2 - 10), 0, 0, 0, 0);
        inner = evaluator.evaluate(inner, bottomInner, ADDITION);
      }

      const shell = evaluator.evaluate(outer, inner, SUBTRACTION);
      shell.material = materialSurface;
      shell.geometry.computeVertexNormals();
      shell.castShadow = true;
      shell.receiveShadow = true;
      group.add(shell);
      let areaMm2 = geometryArea(shell.geometry);

      const addBead = (radius, x, y, z, axis) => {
        const bead = new THREE.TorusGeometry(radius, beadThickness, 16, 64);
        if (axis === "x") bead.rotateY(Math.PI / 2);
        if (axis === "y") bead.rotateX(Math.PI / 2);
        bead.translate(x, y, z);
        group.add(meshFromGeometry(bead, materialSurface));
        areaMm2 += geometryArea(bead);
      };

      if (sideNeck > 0) {
        addBead(mainRadius, -(centerLength / 2 + sideNeck), 0, 0, "x");
        addBead(mainRadius, -centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2 + sideNeck, 0, 0, "x");
      }
      if (p.topNeckA1 > 0) {
        addBead(topRadius, 0, mainNominalRadius + Math.max(0, p.topHeightH || 0), 0, "y");
        addBead(topRadius, 0, mainNominalRadius + Math.max(0, p.topHeightH || 0) + p.topNeckA1, 0, "y");
      }
      if (p.bottomNeckA2 > 0) {
        addBead(bottomRadius, 0, -(mainNominalRadius + Math.max(0, p.bottomHeightH2 || 0)), 0, "y");
        addBead(bottomRadius, 0, -(mainNominalRadius + Math.max(0, p.bottomHeightH2 || 0) + p.bottomNeckA2), 0, "y");
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundSimpleTee(p, includeCaps) {
      const wall = 2;
      const beadThickness = 4;
      const mainNominalRadius = p.mainDiameter / 2;
      const mainRadius = mainNominalRadius + wall;
      const branchRadius = p.branchDiameter / 2 + wall;
      const sideNeck = Math.max(0, p.sideNeckA || 0);
      const centerLength = Math.max(1, p.centerLength);
      const totalMainLength = centerLength + 2 * sideNeck;
      const branchLen = mainNominalRadius + Math.max(0, p.branchHeightH || 0) + Math.max(0, p.branchNeckA1 || 0);
      const group = new THREE.Group();
      const evaluator = new Evaluator();
      evaluator.useGroups = false;

      let outer = roundCrossBrush(mainRadius, totalMainLength, 0, 0, 0, 0, 0, Math.PI / 2);
      if (p.branchDiameter > 0) {
        const branchOuter = roundCrossBrush(branchRadius, branchLen, 0, branchLen / 2, 0, 0, 0, 0);
        outer = evaluator.evaluate(outer, branchOuter, ADDITION);
      }

      let inner = roundCrossBrush(mainNominalRadius, totalMainLength + 40, 0, 0, 0, 0, 0, Math.PI / 2);
      if (p.branchDiameter > 0) {
        const branchInnerLen = branchLen + 40;
        const branchInner = roundCrossBrush(p.branchDiameter / 2, branchInnerLen, 0, branchInnerLen / 2 - 20, 0, 0, 0, 0);
        inner = evaluator.evaluate(inner, branchInner, ADDITION);
      }

      const shell = evaluator.evaluate(outer, inner, SUBTRACTION);
      shell.material = materialSurface;
      shell.geometry.computeVertexNormals();
      shell.castShadow = true;
      shell.receiveShadow = true;
      group.add(shell);
      let areaMm2 = geometryArea(shell.geometry);

      const addBead = (radius, x, y, z, axis) => {
        const bead = new THREE.TorusGeometry(radius, beadThickness, 16, 64);
        if (axis === "x") bead.rotateY(Math.PI / 2);
        if (axis === "y") bead.rotateX(Math.PI / 2);
        bead.translate(x, y, z);
        group.add(meshFromGeometry(bead, materialSurface));
        areaMm2 += geometryArea(bead);
      };

      if (sideNeck > 0) {
        addBead(mainRadius, -(centerLength / 2 + sideNeck), 0, 0, "x");
        addBead(mainRadius, -centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2 + sideNeck, 0, 0, "x");
      }
      if (p.branchNeckA1 > 0) {
        addBead(branchRadius, 0, mainNominalRadius + Math.max(0, p.branchHeightH || 0), 0, "y");
        addBead(branchRadius, 0, mainNominalRadius + Math.max(0, p.branchHeightH || 0) + p.branchNeckA1, 0, "y");
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundObliqueTee(p, includeCaps) {
      const wall = 2;
      const beadThickness = 4;
      const mainNominalRadius = p.mainDiameter / 2;
      const mainRadius = mainNominalRadius + wall;
      const branchRadius = p.branchDiameter / 2 + wall;
      const sideNeck = Math.max(0, p.sideNeckA || 0);
      const centerLength = Math.max(1, p.centerLength);
      const totalMainLength = centerLength + 2 * sideNeck;
      const angleDeg = Math.max(15, Math.min(90, p.branchAngle || 45));
      const alpha = degToRad(angleDeg);
      const group = new THREE.Group();
      const evaluator = new Evaluator();
      evaluator.useGroups = false;

      const intersectX = 0;
      const shiftX = intersectX - mainNominalRadius / Math.tan(alpha);
      const distToTopAxis = mainNominalRadius / Math.sin(alpha);
      const contourOffsetAlongAxis = (p.branchDiameter / 2) / Math.tan(alpha);
      const distToTopContour = distToTopAxis - contourOffsetAlongAxis;
      const distToBottomContour = distToTopAxis + contourOffsetAlongAxis;
      const firstBeadPos = distToBottomContour + Math.max(0, p.branchHeightH || 0);
      const topEndPos = firstBeadPos + Math.max(0, p.branchNeckA1 || 0);
      const hiAngleK = THREE.MathUtils.clamp((angleDeg - 80) / 10, 0, 1);
      const rearEmbed = wall + 2 + hiAngleK * 10;
      const joinOverlap = 8 + hiAngleK * 20;
      const branchStartPos = distToTopContour - rearEmbed - joinOverlap;
      const branchOuterLen = Math.max(1, topEndPos - branchStartPos);

      let outer = roundObliqueTeeMainBrush(mainRadius, totalMainLength);
      if (p.branchDiameter > 0) {
        const branchOuter = roundObliqueTeeBranchBrush(branchRadius, branchOuterLen, branchStartPos, shiftX, alpha);
        outer = evaluator.evaluate(outer, branchOuter, ADDITION);
      }

      let inner = roundObliqueTeeMainBrush(mainNominalRadius, totalMainLength + 20);
      if (p.branchDiameter > 0) {
        const innerExtraEmbed = 14 + hiAngleK * 14;
        const branchInnerLen = branchOuterLen + innerExtraEmbed + 40;
        const branchInner = roundObliqueTeeBranchBrush(p.branchDiameter / 2, branchInnerLen, branchStartPos - innerExtraEmbed, shiftX, alpha);
        inner = evaluator.evaluate(inner, branchInner, ADDITION);
      }

      const shell = evaluator.evaluate(outer, inner, SUBTRACTION);
      shell.material = materialSurface;
      shell.geometry.computeVertexNormals();
      shell.castShadow = true;
      shell.receiveShadow = true;
      group.add(shell);
      let areaMm2 = geometryArea(shell.geometry);

      const addBead = (radius, x, y, z, axis) => {
        const bead = new THREE.TorusGeometry(radius, beadThickness, 16, 64);
        if (axis === "x") bead.rotateY(Math.PI / 2);
        bead.translate(x, y, z);
        group.add(meshFromGeometry(bead, materialSurface));
        areaMm2 += geometryArea(bead);
      };
      const addAlignedBead = (radius, x, y, z, axis) => {
        const bead = new THREE.TorusGeometry(radius, beadThickness, 16, 64);
        const mesh = meshFromGeometry(bead, materialSurface);
        mesh.position.set(x, y, z);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize());
        group.add(mesh);
        areaMm2 += geometryArea(bead);
      };

      if (sideNeck > 0) {
        addBead(mainRadius, -(centerLength / 2 + sideNeck), 0, 0, "x");
        addBead(mainRadius, -centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2, 0, 0, "x");
        addBead(mainRadius, centerLength / 2 + sideNeck, 0, 0, "x");
      }
      if (p.branchDiameter > 0 && p.branchNeckA1 > 0) {
        const beadX = shiftX + firstBeadPos * Math.cos(alpha);
        const beadY = firstBeadPos * Math.sin(alpha);
        addAlignedBead(branchRadius, beadX, beadY, 0, new THREE.Vector3(Math.cos(alpha), Math.sin(alpha), 0));
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundTransitionTee(p, includeCaps) {
      const rLeft = p.leftDiameter / 2;
      const rRight = p.rightDiameter / 2;
      const rBranch = p.branchDiameter / 2;
      const centerLength = Math.max(1, p.centerLength);
      const sideNeck = Math.max(0, p.sideNeckA || 0);
      const angleDeg = Math.max(15, Math.min(90, p.branchAngle || 45));
      const alpha = degToRad(angleDeg);
      const segments = 64;
      const contourSegments = Math.max(segments * 6, 240);
      const ringTube = Math.max(4, Math.min(p.leftDiameter, p.rightDiameter, p.branchDiameter) * 0.018);
      const group = new THREE.Group();

      const frame = roundTransitionSurfaceBranchFrame(alpha);
      const surfaceX = centerLength / 2;
      const radiusAtSurface = roundTransitionSurfaceRadiusAtX(surfaceX, centerLength, rLeft, rRight);
      const surfacePoint = new THREE.Vector3(surfaceX, radiusAtSurface, 0);
      const mainSlope = (rRight - rLeft) / centerLength;
      const smallSideSign = mainSlope <= 0 ? -1 : 1;
      const smallSideOffset = frame.w.clone().multiplyScalar(smallSideSign * rBranch);
      const denom = frame.u.y - mainSlope * frame.u.x;
      const sContactSmall = Math.abs(denom) > 1e-6
        ? (smallSideSign * rBranch * (mainSlope * frame.w.x - frame.w.y)) / denom
        : 0;
      const branchBodyLength = Math.max(5, Math.max(0, p.branchHeightH || 0) + sContactSmall);
      const branchEmbed = roundTransitionSurfaceRequiredBranchEmbed(surfacePoint, frame, rBranch, centerLength, rLeft, rRight);
      const branchStartProfile = roundTransitionSurfaceBranchStartProfile(
        surfacePoint,
        frame,
        rBranch,
        branchEmbed,
        contourSegments,
        centerLength,
        rLeft,
        rRight
      );
      const branchCollarStart = surfacePoint.clone().addScaledVector(frame.u, branchBodyLength);
      const branchTotal = branchBodyLength + Math.max(0, p.branchNeckA1 || 0);
      const holePoints = branchStartProfile.map((s, i) => {
        const theta = Math.PI * 2 * i / branchStartProfile.length;
        return surfacePoint.clone()
          .addScaledVector(frame.u, s)
          .addScaledVector(frame.v, rBranch * Math.cos(theta))
          .addScaledVector(frame.w, rBranch * Math.sin(theta));
      });

      let areaMm2 = 0;
      const addSurface = (geometry) => {
        const mesh = meshFromGeometry(geometry, materialSurface);
        mesh.userData.skipEdges = true;
        group.add(mesh);
        areaMm2 += geometryArea(geometry);
      };

      if (sideNeck > 0) {
        const leftCollar = roundTransitionSurfaceCylinderXGeometry(sideNeck, rLeft, segments);
        leftCollar.translate(-sideNeck / 2, 0, 0);
        addSurface(leftCollar);
      }

      addSurface(roundTransitionSurfaceFrustumWithExactHole(centerLength, rLeft, rRight, holePoints));

      if (sideNeck > 0) {
        const rightCollar = roundTransitionSurfaceCylinderXGeometry(sideNeck, rRight, segments);
        rightCollar.translate(centerLength + sideNeck / 2, 0, 0);
        addSurface(rightCollar);
      }

      addSurface(roundTransitionSurfaceTrimmedCylinderGeometry(
        rBranch,
        branchStartProfile,
        branchBodyLength,
        surfacePoint,
        frame,
        contourSegments,
        56
      ));

      if (p.branchNeckA1 > 0) {
        addSurface(roundTransitionSurfaceCylinderAlongAxisGeometry(
          p.branchNeckA1,
          rBranch,
          branchCollarStart,
          frame,
          segments
        ));
      }

      const addRingX = (x, radius) => {
        const bead = new THREE.TorusGeometry(radius, ringTube, 16, segments);
        bead.rotateY(Math.PI / 2);
        bead.translate(x, 0, 0);
        group.add(meshFromGeometry(bead, materialSurface));
        areaMm2 += geometryArea(bead);
      };
      const addAlignedRing = (radius, center, axis) => {
        const bead = new THREE.TorusGeometry(radius, ringTube, 16, segments);
        const mesh = meshFromGeometry(bead, materialSurface);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize());
        mesh.position.copy(center);
        group.add(mesh);
        areaMm2 += geometryArea(bead);
      };

      addRingX(0, rLeft);
      addRingX(centerLength, rRight);
      if (p.branchDiameter > 0 && p.branchNeckA1 > 0) {
        addAlignedRing(rBranch, branchCollarStart, frame.u);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundRectCenterTee(p, includeCaps) {
      const wall = 2;
      const beadThickness = 4;
      const mainNominalRadius = p.mainDiameter / 2;
      const mainRadius = mainNominalRadius + wall;
      const centerLength = Math.max(1, p.centerLength);
      const sideNeck = Math.max(0, p.sideNeckA || 0);
      const totalMainLength = centerLength + 2 * sideNeck;
      const rectLength = Math.max(1, p.rectLengthA);
      const rectWidth = Math.max(1, p.rectWidthB);
      const branchHeight = Math.max(0, p.branchHeightH || 0);
      const offsetH1 = Math.max(0, p.offsetH1 || 0);
      const offsetH2 = Math.max(0, p.offsetH2 || 0);
      const leftJoinX = -centerLength / 2;
      const branchCenterX = leftJoinX + offsetH1 + rectLength / 2;
      const branchCenterZ = mainNominalRadius - offsetH2 - rectWidth / 2;
      const group = new THREE.Group();
      const evaluator = new Evaluator();
      evaluator.useGroups = false;

      let outer = roundCrossBrush(mainRadius, totalMainLength, 0, 0, 0, 0, 0, Math.PI / 2);
      if (rectLength > 0 && rectWidth > 0) {
        const joinDepthOuter = 18;
        const zMinOuter = branchCenterZ - (rectWidth / 2 + wall);
        const zMaxOuter = branchCenterZ + (rectWidth / 2 + wall);
        const zEdgeOuter = Math.max(Math.abs(zMinOuter), Math.abs(zMaxOuter));
        const contactYOuter = Math.sqrt(Math.max(0, mainRadius * mainRadius - zEdgeOuter * zEdgeOuter));
        const outerTopY = mainNominalRadius + wall + branchHeight;
        const outerBottomY = contactYOuter - joinDepthOuter;
        const branchOuter = roundRectCenterTeeBoxBrush(
          rectLength + 2 * wall,
          Math.max(1, outerTopY - outerBottomY),
          rectWidth + 2 * wall,
          branchCenterX,
          (outerTopY + outerBottomY) / 2,
          branchCenterZ
        );
        outer = evaluator.evaluate(outer, branchOuter, ADDITION);
      }

      let inner = roundCrossBrush(mainNominalRadius, totalMainLength + 40, 0, 0, 0, 0, 0, Math.PI / 2);
      if (rectLength > 0 && rectWidth > 0) {
        const innerTopExtra = 30;
        const innerBottomExtra = 26;
        const zMinInner = branchCenterZ - rectWidth / 2;
        const zMaxInner = branchCenterZ + rectWidth / 2;
        const zEdgeInner = Math.max(Math.abs(zMinInner), Math.abs(zMaxInner));
        const contactYInner = Math.sqrt(Math.max(0, mainNominalRadius * mainNominalRadius - zEdgeInner * zEdgeInner));
        const innerTopY = mainNominalRadius + wall + branchHeight + innerTopExtra;
        const innerBottomY = contactYInner - 18 - innerBottomExtra;
        const branchInner = roundRectCenterTeeBoxBrush(
          rectLength,
          Math.max(1, innerTopY - innerBottomY),
          rectWidth,
          branchCenterX,
          (innerTopY + innerBottomY) / 2,
          branchCenterZ
        );
        inner = evaluator.evaluate(inner, branchInner, ADDITION);
      }

      const shell = evaluator.evaluate(outer, inner, SUBTRACTION);
      shell.material = materialSurface;
      shell.geometry.computeVertexNormals();
      shell.castShadow = true;
      shell.receiveShadow = true;
      shell.userData.skipEdges = true;
      group.add(shell);
      let areaMm2 = geometryArea(shell.geometry);

      const addBead = (radius, x) => {
        const bead = new THREE.TorusGeometry(radius, beadThickness, 16, 64);
        bead.rotateY(Math.PI / 2);
        bead.translate(x, 0, 0);
        group.add(meshFromGeometry(bead, materialSurface));
        areaMm2 += geometryArea(bead);
      };
      if (sideNeck > 0) {
        addBead(mainRadius, -(centerLength / 2 + sideNeck));
        addBead(mainRadius, -centerLength / 2);
        addBead(mainRadius, centerLength / 2);
        addBead(mainRadius, centerLength / 2 + sideNeck);
      }

      return finishProduct(group, areaMm2);
    }

    function buildRoundTee(p, includeCaps) {
      const group = new THREE.Group();
      const main = buildRawRoundTakeoff(p.mainDiameter, p.mainLength, 90);
      group.add(main.group);
      let areaMm2 = main.areaMm2;
      const count = Math.round(p.branchCount);

      for (let i = 0; i < count; i += 1) {
        const branch = buildRawRoundTakeoff(p.branchDiameter, p.branchLength / Math.sin(degToRad(p.branchAngle)), 90);
        branch.group.rotation.y = Math.PI / 2;
        branch.group.position.x = 0;
        branch.group.position.z = (i - (count - 1) / 2) * p.branchDiameter;
        group.add(branch.group);
        areaMm2 += branch.areaMm2;
      }

      return finishProduct(group, areaMm2);
    }

    function roundCrossBrush(radius, length, x, y, z, rotX, rotY, rotZ) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, 96);
      const brush = new Brush(geometry, materialSurface);
      brush.position.set(x, y, z);
      brush.rotation.set(rotX, rotY, rotZ);
      brush.updateMatrixWorld();
      return brush;
    }

    function roundObliqueTeeMainBrush(radius, length) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, 96);
      geometry.rotateZ(-Math.PI / 2);
      const brush = new Brush(geometry, materialSurface);
      brush.updateMatrixWorld();
      return brush;
    }

    function roundObliqueTeeBranchBrush(radius, length, startAlong, shiftX, angleRad) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, 96);
      geometry.translate(0, startAlong + length / 2, 0);
      geometry.rotateZ(angleRad - Math.PI / 2);
      geometry.translate(shiftX, 0, 0);
      const brush = new Brush(geometry, materialSurface);
      brush.updateMatrixWorld();
      return brush;
    }

    function roundTransitionSurfaceBranchFrame(alphaRad) {
      const u = new THREE.Vector3(Math.cos(alphaRad), Math.sin(alphaRad), 0).normalize();
      const v = new THREE.Vector3(0, 0, 1);
      const w = new THREE.Vector3(-Math.sin(alphaRad), Math.cos(alphaRad), 0).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), u);
      return { u, v, w, q };
    }

    function roundTransitionSurfaceRadiusAtX(x, length, rLeft, rRight) {
      const clamped = Math.max(0, Math.min(length, x));
      return rLeft + (rRight - rLeft) * (clamped / Math.max(length, 1));
    }

    function roundTransitionSurfacePointInsideMain(point, length, rLeft, rRight, margin = 2) {
      const radius = roundTransitionSurfaceRadiusAtX(point.x, length, rLeft, rRight);
      const radial = Math.hypot(point.y, point.z);
      return radial <= radius - margin;
    }

    function roundTransitionSurfaceRequiredBranchEmbed(surfacePoint, frame, branchRadius, length, rLeft, rRight) {
      const maxEmbed = Math.max(240, branchRadius * 3 + 80);
      for (let embed = 20; embed <= maxEmbed; embed += 2) {
        let ok = true;
        for (let i = 0; i < 96; i += 1) {
          const theta = Math.PI * 2 * i / 96;
          const point = surfacePoint.clone()
            .addScaledVector(frame.u, -embed)
            .addScaledVector(frame.v, branchRadius * Math.cos(theta))
            .addScaledVector(frame.w, branchRadius * Math.sin(theta));
          if (!roundTransitionSurfacePointInsideMain(point, length, rLeft, rRight, 2)) {
            ok = false;
            break;
          }
        }
        if (ok) return embed + 6;
      }
      return maxEmbed;
    }

    function roundTransitionSurfaceSolveBranchS(surfacePoint, frame, branchRadius, theta, searchMin, searchMax, length, rLeft, rRight) {
      const evalF = (s) => {
        const point = surfacePoint.clone()
          .addScaledVector(frame.u, s)
          .addScaledVector(frame.v, branchRadius * Math.cos(theta))
          .addScaledVector(frame.w, branchRadius * Math.sin(theta));
        return Math.hypot(point.y, point.z) - roundTransitionSurfaceRadiusAtX(point.x, length, rLeft, rRight);
      };

      let bestS = 0;
      let bestAbs = Infinity;
      let prevS = searchMin;
      let prevF = evalF(prevS);
      for (let i = 1; i <= 220; i += 1) {
        const s = searchMin + (searchMax - searchMin) * (i / 220);
        const f = evalF(s);
        if (Math.abs(f) < bestAbs) {
          bestAbs = Math.abs(f);
          bestS = s;
        }
        if ((prevF <= 0 && f >= 0) || (prevF >= 0 && f <= 0)) {
          let a = prevS;
          let b = s;
          let fa = prevF;
          for (let k = 0; k < 28; k += 1) {
            const mid = (a + b) / 2;
            const fm = evalF(mid);
            if ((fa <= 0 && fm >= 0) || (fa >= 0 && fm <= 0)) {
              b = mid;
            } else {
              a = mid;
              fa = fm;
            }
          }
          return (a + b) / 2;
        }
        prevS = s;
        prevF = f;
      }
      return bestS;
    }

    function roundTransitionSurfaceBranchStartProfile(surfacePoint, frame, branchRadius, branchEmbed, radialSegments, length, rLeft, rRight) {
      const starts = [];
      const searchMin = -branchEmbed - 12;
      const searchMax = Math.max(120, branchRadius * 1.5);
      for (let i = 0; i < radialSegments; i += 1) {
        const theta = Math.PI * 2 * i / radialSegments;
        starts.push(roundTransitionSurfaceSolveBranchS(surfacePoint, frame, branchRadius, theta, searchMin, searchMax, length, rLeft, rRight));
      }
      return starts;
    }

    function roundTransitionSurfaceCylinderXGeometry(length, radius, segments) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, segments, 1, true);
      geometry.rotateZ(-Math.PI / 2);
      return geometry;
    }

    function roundTransitionSurfaceCylinderAlongAxisGeometry(length, radius, origin, frame, segments) {
      const geometry = roundTransitionSurfaceCylinderXGeometry(length, radius, segments);
      geometry.applyQuaternion(frame.q);
      geometry.translate(
        origin.x + frame.u.x * length / 2,
        origin.y + frame.u.y * length / 2,
        origin.z + frame.u.z * length / 2
      );
      return geometry;
    }

    function roundTransitionSurfaceTrimmedCylinderGeometry(radius, startDistances, endDistance, origin, frame, radialSegments, lengthSegments) {
      const vertices = [];
      const indices = [];
      for (let ix = 0; ix <= lengthSegments; ix += 1) {
        const f = ix / Math.max(lengthSegments, 1);
        for (let i = 0; i < radialSegments; i += 1) {
          const theta = Math.PI * 2 * i / radialSegments;
          const start = startDistances[i];
          const s = start + (endDistance - start) * f;
          const point = origin.clone()
            .addScaledVector(frame.u, s)
            .addScaledVector(frame.v, radius * Math.cos(theta))
            .addScaledVector(frame.w, radius * Math.sin(theta));
          vertices.push(point.x, point.y, point.z);
        }
      }
      const getIndex = (ix, i) => ix * radialSegments + ((i % radialSegments) + radialSegments) % radialSegments;
      for (let ix = 0; ix < lengthSegments; ix += 1) {
        for (let i = 0; i < radialSegments; i += 1) {
          const a = getIndex(ix, i);
          const b = getIndex(ix + 1, i);
          const c = getIndex(ix + 1, i + 1);
          const d = getIndex(ix, i + 1);
          indices.push(a, b, c, a, c, d);
        }
      }
      return indexedGeometry(vertices, indices);
    }

    function roundTransitionSurfaceFrustumWithExactHole(length, rLeft, rRight, holePoints3D) {
      const vertices = [];
      const indices = [];
      const twoPi = Math.PI * 2;
      const rawAngles = holePoints3D.map((point) => Math.atan2(point.z, point.y));
      let sx = 0;
      let sy = 0;
      rawAngles.forEach((angle) => {
        sx += Math.cos(angle);
        sy += Math.sin(angle);
      });
      const seam = Math.atan2(sy, sx) - Math.PI;
      const unwrapPhi = (phi) => {
        let result = phi;
        while (result < seam) result += twoPi;
        while (result >= seam + twoPi) result -= twoPi;
        return result;
      };
      const radiusAtX = (x) => rLeft + (rRight - rLeft) * (x / Math.max(length, 1));
      const addVertex = (x, phi) => {
        const radius = radiusAtX(x);
        vertices.push(x, radius * Math.cos(phi), radius * Math.sin(phi));
        return vertices.length / 3 - 1;
      };

      const holeLoop = holePoints3D.map((point) => ({
        x: Math.max(0, Math.min(length, point.x)),
        phi: unwrapPhi(Math.atan2(point.z, point.y))
      }));
      const holeSorted = [...holeLoop].sort((a, b) => a.phi - b.phi);
      const phiMin = holeSorted[0].phi;
      const phiMax = holeSorted[holeSorted.length - 1].phi;

      const rowIntersections = (phi) => {
        const candidates = [];
        for (let i = 0; i < holeLoop.length; i += 1) {
          const a = holeLoop[i];
          const b = holeLoop[(i + 1) % holeLoop.length];
          if ((a.phi <= phi && b.phi > phi) || (b.phi <= phi && a.phi > phi)) {
            const span = b.phi - a.phi;
            if (Math.abs(span) > 1e-9) {
              const t = (phi - a.phi) / span;
              candidates.push(a.x + (b.x - a.x) * t);
            }
          }
        }
        if (candidates.length >= 2) {
          candidates.sort((a, b) => a - b);
          return [candidates[0], candidates[candidates.length - 1]];
        }

        let nearest = holeSorted[0];
        let best = Math.abs(nearest.phi - phi);
        holeSorted.forEach((point) => {
          const distance = Math.abs(point.phi - phi);
          if (distance < best) {
            best = distance;
            nearest = point;
          }
        });
        return [nearest.x, nearest.x];
      };

      const makePatch = (phiA, phiB, xLeftFn, xRightFn, phiSegments, xSegments) => {
        if (Math.abs(phiB - phiA) < 1e-6) return;
        const rows = [];
        for (let j = 0; j <= phiSegments; j += 1) {
          const phi = phiA + (phiB - phiA) * (j / Math.max(phiSegments, 1));
          const xLeft = xLeftFn(phi);
          const xRight = xRightFn(phi);
          const row = [];
          for (let k = 0; k <= xSegments; k += 1) {
            const x = xLeft + (xRight - xLeft) * (k / Math.max(xSegments, 1));
            row.push(addVertex(x, phi));
          }
          rows.push(row);
        }
        for (let j = 0; j < phiSegments; j += 1) {
          for (let k = 0; k < xSegments; k += 1) {
            const a = rows[j][k];
            const b = rows[j + 1][k];
            const c = rows[j + 1][k + 1];
            const d = rows[j][k + 1];
            indices.push(a, b, c, a, c, d);
          }
        }
      };

      makePatch(seam, phiMin, () => 0, () => length, Math.max(4, Math.round(96 * (phiMin - seam) / twoPi)), 96);
      makePatch(phiMin, phiMax, () => 0, (phi) => rowIntersections(phi)[0], 180, 44);
      makePatch(phiMin, phiMax, (phi) => rowIntersections(phi)[1], () => length, 180, 44);
      makePatch(phiMax, seam + twoPi, () => 0, () => length, Math.max(4, Math.round(96 * (seam + twoPi - phiMax) / twoPi)), 96);

      return indexedGeometry(vertices, indices);
    }

    function roundTransitionTeeMainBrush(leftRadius, rightRadius, centerLength, sideNeck) {
      const evaluator = new Evaluator();
      evaluator.useGroups = false;
      const makeBrush = (geometry) => {
        const brush = new Brush(geometry, materialSurface);
        brush.updateMatrixWorld();
        return brush;
      };

      const transitionGeometry = new THREE.CylinderGeometry(rightRadius, leftRadius, centerLength, 96);
      transitionGeometry.rotateZ(-Math.PI / 2);
      let result = makeBrush(transitionGeometry);

      if (sideNeck > 0) {
        const leftGeometry = new THREE.CylinderGeometry(leftRadius, leftRadius, sideNeck, 96);
        leftGeometry.rotateZ(-Math.PI / 2);
        leftGeometry.translate(-(centerLength / 2 + sideNeck / 2), 0, 0);
        result = evaluator.evaluate(result, makeBrush(leftGeometry), ADDITION);

        const rightGeometry = new THREE.CylinderGeometry(rightRadius, rightRadius, sideNeck, 96);
        rightGeometry.rotateZ(-Math.PI / 2);
        rightGeometry.translate(centerLength / 2 + sideNeck / 2, 0, 0);
        result = evaluator.evaluate(result, makeBrush(rightGeometry), ADDITION);
      }

      return result;
    }

    function roundRectCenterTeeBoxBrush(width, height, depth, x, y, z) {
      const geometry = new THREE.BoxGeometry(width, height, depth);
      const brush = new Brush(geometry, materialSurface);
      brush.position.set(x, y, z);
      brush.updateMatrixWorld();
      return brush;
    }

    function roundCrossMainCylinderGeometry(radius, length, topBranchRadius, bottomBranchRadius, radialSegments, lengthSegments) {
      const vertices = [];
      const indices = [];
      const halfLength = length / 2;

      for (let ix = 0; ix <= lengthSegments; ix += 1) {
        const x = -halfLength + length * (ix / lengthSegments);
        for (let i = 0; i <= radialSegments; i += 1) {
          const theta = Math.PI * 2 * (i / radialSegments);
          vertices.push(x, radius * Math.cos(theta), radius * Math.sin(theta));
        }
      }

      const row = radialSegments + 1;
      const inBranchOpening = (x, y, z) => {
        if (y > 0 && topBranchRadius > 0 && x * x + z * z < topBranchRadius * topBranchRadius) return true;
        if (y < 0 && bottomBranchRadius > 0 && x * x + z * z < bottomBranchRadius * bottomBranchRadius) return true;
        return false;
      };

      for (let ix = 0; ix < lengthSegments; ix += 1) {
        const xMid = -halfLength + length * ((ix + 0.5) / lengthSegments);
        for (let i = 0; i < radialSegments; i += 1) {
          const thetaMid = Math.PI * 2 * ((i + 0.5) / radialSegments);
          const yMid = radius * Math.cos(thetaMid);
          const zMid = radius * Math.sin(thetaMid);
          if (inBranchOpening(xMid, yMid, zMid)) continue;

          const a = ix * row + i;
          const b = a + 1;
          const c = (ix + 1) * row + i + 1;
          const d = (ix + 1) * row + i;
          indices.push(a, b, c, a, c, d);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function roundCrossVerticalBranchGeometry(mainRadius, branchRadius, endFromCenter, sign, radialSegments, lengthSegments) {
      const vertices = [];
      const indices = [];
      const direction = sign >= 0 ? 1 : -1;
      const safeEnd = Math.max(mainRadius + 1, endFromCenter);

      for (let i = 0; i <= radialSegments; i += 1) {
        const theta = Math.PI * 2 * (i / radialSegments);
        const x = branchRadius * Math.cos(theta);
        const z = branchRadius * Math.sin(theta);
        const saddleY = direction * Math.sqrt(Math.max(0, mainRadius * mainRadius - z * z));
        const endY = direction * safeEnd;
        for (let j = 0; j <= lengthSegments; j += 1) {
          const t = j / lengthSegments;
          vertices.push(x, saddleY + (endY - saddleY) * t, z);
        }
      }

      const row = lengthSegments + 1;
      for (let i = 0; i < radialSegments; i += 1) {
        for (let j = 0; j < lengthSegments; j += 1) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + j + 1;
          const d = i * row + j + 1;
          if (direction > 0) {
            indices.push(a, b, c, a, c, d);
          } else {
            indices.push(a, c, b, a, d, c);
          }
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function buildRectTee(p, includeCaps) {
      const length = Math.max(1, p.lengthL ?? p.mainLength ?? 600);
      const leftHeight = Math.max(1, p.leftHeightA1 ?? p.mainHeight ?? 200);
      const rightHeight = Math.max(1, p.rightHeightA ?? p.mainHeight ?? 250);
      const depth = Math.max(1, p.depthB ?? p.mainWidth ?? 300);
      const branchOffset = Math.max(0, p.branchOffsetH1 ?? 150);
      const branchWidth = Math.max(1, p.branchWidthA2 ?? p.branchWidth ?? 200);
      const branchHeight = Math.max(1, p.branchHeightH ?? p.branchLength ?? 150);
      const rawRadius = Math.max(0, p.radiusR ?? 100);
      const wall = Math.min(2, Math.max(0.5, Math.min(leftHeight, rightHeight, depth) / 20));
      const safeBranchWidth = Math.min(branchWidth, length);
      const safeOffset = Math.max(0, Math.min(branchOffset, length - safeBranchWidth));
      const xRightBranch = length - safeOffset;
      const xLeftBranch = xRightBranch - safeBranchWidth;
      const maxRadius = Math.min(safeOffset, xLeftBranch, branchHeight);
      const radius = Math.max(0, Math.min(rawRadius, maxRadius));
      const rightArcCenterX = xRightBranch + radius;
      const rightArcCenterY = rightHeight + radius;
      const leftArcCenterX = xLeftBranch - radius;
      const leftArcCenterY = leftHeight + radius;
      const branchTopY = Math.max(leftHeight, rightHeight) + branchHeight;
      const maxMainHeight = Math.max(leftHeight, rightHeight);
      const group = new THREE.Group();

      const outerShape = new THREE.Shape();
      outerShape.moveTo(0, 0);
      outerShape.lineTo(length, 0);
      outerShape.lineTo(length, rightHeight);
      if (radius > 0) {
        outerShape.lineTo(rightArcCenterX, rightHeight);
        outerShape.absarc(rightArcCenterX, rightArcCenterY, radius, -Math.PI / 2, -Math.PI, true);
      } else {
        outerShape.lineTo(xRightBranch, rightHeight);
      }
      outerShape.lineTo(xRightBranch, branchTopY);
      outerShape.lineTo(xLeftBranch, branchTopY);
      if (radius > 0) {
        outerShape.lineTo(xLeftBranch, leftArcCenterY);
        outerShape.absarc(leftArcCenterX, leftArcCenterY, radius, 0, -Math.PI / 2, true);
      } else {
        outerShape.lineTo(xLeftBranch, leftHeight);
      }
      outerShape.lineTo(0, leftHeight);
      outerShape.lineTo(0, 0);

      const innerShape = new THREE.Shape();
      innerShape.moveTo(-10, wall);
      innerShape.lineTo(length + 10, wall);
      innerShape.lineTo(length + 10, rightHeight - wall);
      if (radius > 0) {
        innerShape.lineTo(rightArcCenterX, rightHeight - wall);
        innerShape.absarc(rightArcCenterX, rightArcCenterY, radius + wall, -Math.PI / 2, -Math.PI, true);
      } else {
        innerShape.lineTo(xRightBranch - wall, rightHeight - wall);
      }
      innerShape.lineTo(xRightBranch - wall, branchTopY + 10);
      innerShape.lineTo(xLeftBranch + wall, branchTopY + 10);
      if (radius > 0) {
        innerShape.lineTo(xLeftBranch + wall, leftArcCenterY);
        innerShape.absarc(leftArcCenterX, leftArcCenterY, radius + wall, 0, -Math.PI / 2, true);
      } else {
        innerShape.lineTo(xLeftBranch + wall, leftHeight - wall);
      }
      innerShape.lineTo(-10, leftHeight - wall);
      innerShape.lineTo(-10, wall);

      const evaluator = new Evaluator();
      evaluator.useGroups = false;
      const makeBrush = (geometry) => {
        const brush = new Brush(geometry, materialSurface);
        brush.updateMatrixWorld();
        return brush;
      };

      const outerGeometry = new THREE.ExtrudeGeometry(outerShape, {
        depth,
        bevelEnabled: false,
        curveSegments: 32
      });
      outerGeometry.translate(-length / 2, -maxMainHeight / 2, -depth / 2);

      const innerDepth = Math.max(1, depth - 2 * wall);
      const innerGeometry = new THREE.ExtrudeGeometry(innerShape, {
        depth: innerDepth,
        bevelEnabled: false,
        curveSegments: 32
      });
      innerGeometry.translate(-length / 2, -maxMainHeight / 2, -innerDepth / 2);

      const shell = evaluator.evaluate(makeBrush(outerGeometry), makeBrush(innerGeometry), SUBTRACTION);
      shell.material = materialSurface;
      shell.geometry.computeVertexNormals();
      shell.castShadow = true;
      shell.receiveShadow = true;
      group.add(shell);

      return finishProduct(group, geometryArea(shell.geometry));
    }

    function buildRoundOffsetAssembly(p, includeCaps) {
      const radius = p.diameter / 2;
      const offset = p.offsetT || 0;
      const straightA = Math.max(0, p.straightA || 0);
      const straightH = Math.max(0, p.straightH || 0);
      const straightH1 = Math.max(0, p.straightH1 || 0);
      const transitionLength = Math.max(1, p.length);
      const segments = 96;
      const beadThickness = Math.max(4, p.diameter * 0.018);
      const group = new THREE.Group();

      const addSurface = (geometry) => {
        group.add(meshFromGeometry(geometry, materialSurface));
        return geometryArea(geometry);
      };
      const addCylinder = (length, centerX, centerZ) => {
        if (length <= 0) return 0;
        const geometry = new THREE.CylinderGeometry(radius, radius, length, segments, 1, true);
        geometry.rotateZ(-Math.PI / 2);
        geometry.translate(centerX, 0, centerZ);
        return addSurface(geometry);
      };
      const addRing = (x, centerZ) => {
        const geometry = new THREE.TorusGeometry(radius, beadThickness, 16, segments);
        geometry.rotateY(Math.PI / 2);
        geometry.translate(x, 0, centerZ);
        return addSurface(geometry);
      };

      const xLeftEnd = -straightH - straightA;
      const xLeftRing = -straightH;
      const xTransitionEnd = transitionLength;
      const xRightRing = transitionLength + straightH1;
      const xRightEnd = transitionLength + straightH1 + straightA;
      let areaMm2 = 0;

      areaMm2 += addCylinder(straightA, xLeftEnd + straightA / 2, 0);
      areaMm2 += addCylinder(straightH, xLeftRing + straightH / 2, 0);
      areaMm2 += addRing(xLeftRing, 0);

      const transition = roundOffsetLoftGeometry(transitionLength, radius, 0, -offset, segments, 48);
      areaMm2 += addSurface(transition);

      areaMm2 += addRing(xTransitionEnd + straightH1, -offset);
      areaMm2 += addCylinder(straightH1, xTransitionEnd + straightH1 / 2, -offset);
      areaMm2 += addCylinder(straightA, xRightRing + straightA / 2, -offset);

      if (includeCaps) {
        const leftCap = orientedCircleCapGeometry(radius, new THREE.Vector3(xLeftEnd, 0, 0), new THREE.Vector3(-1, 0, 0), segments);
        const rightCap = orientedCircleCapGeometry(radius, new THREE.Vector3(xRightEnd, 0, -offset), new THREE.Vector3(1, 0, 0), segments);
        group.add(meshFromGeometry(leftCap, materialCaps));
        group.add(meshFromGeometry(rightCap, materialCaps));
        areaMm2 += geometryArea(leftCap) + geometryArea(rightCap);
      }

      return finishProduct(group, areaMm2);
    }

    function roundOffsetLoftGeometry(length, radius, startOffsetZ, endOffsetZ, radialSegments, lengthSegments) {
      const vertices = [];
      const indices = [];
      const getIndex = (ix, i) => ix * radialSegments + ((i % radialSegments) + radialSegments) % radialSegments;

      for (let ix = 0; ix <= lengthSegments; ix += 1) {
        const k = ix / Math.max(lengthSegments, 1);
        const x = k * length;
        const centerZ = startOffsetZ + (endOffsetZ - startOffsetZ) * k;
        for (let i = 0; i < radialSegments; i += 1) {
          const angle = Math.PI * 2 * i / radialSegments;
          vertices.push(x, radius * Math.cos(angle), centerZ + radius * Math.sin(angle));
        }
      }

      for (let ix = 0; ix < lengthSegments; ix += 1) {
        for (let i = 0; i < radialSegments; i += 1) {
          const a = getIndex(ix, i);
          const b = getIndex(ix + 1, i);
          const c = getIndex(ix + 1, i + 1);
          const d = getIndex(ix, i + 1);
          indices.push(a, b, c, a, c, d);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function buildRectOffsetAssembly(p, includeCaps) {
      const height = Math.max(1, p.heightA ?? p.height ?? 320);
      const width = Math.max(1, p.widthB ?? p.width ?? 520);
      const offset = Math.max(0, p.offsetT || 0);
      const length = Math.max(1, p.length);
      const maxStraight = Math.max(20, length * 0.45);
      const straightH = Math.min(Math.max(0, p.straightH || 0), maxStraight);
      const straightH1 = Math.min(Math.max(0, p.straightH1 || 0), maxStraight);
      const topLeft = height / 2;
      const bottomLeft = -height / 2;
      const topRight = -offset + height / 2;
      const bottomRight = -offset - height / 2;
      const profile = [
        { x: 0, z: topLeft },
        { x: straightH, z: topLeft },
        { x: length - straightH1, z: topRight },
        { x: length, z: topRight },
        { x: length, z: bottomRight },
        { x: length - straightH, z: bottomRight },
        { x: straightH1, z: bottomLeft },
        { x: 0, z: bottomLeft }
      ];
      const group = new THREE.Group();
      const shellGeometry = rectangularOffsetDuctGeometry(profile, width);
      group.add(meshFromGeometry(shellGeometry, materialSurface));
      let areaMm2 = geometryArea(shellGeometry);

      if (includeCaps) {
        const leftCap = rectangularOffsetEndCapGeometry(0, height, width, 0, -1);
        const rightCap = rectangularOffsetEndCapGeometry(length, height, width, -offset, 1);
        group.add(meshFromGeometry(leftCap, materialCaps));
        group.add(meshFromGeometry(rightCap, materialCaps));
        areaMm2 += geometryArea(leftCap) + geometryArea(rightCap);
      }

      return finishProduct(group, areaMm2);
    }

    function rectangularOffsetDuctGeometry(profile, width) {
      const vertices = [];
      const indices = [];
      const yFront = -width / 2;
      const yBack = width / 2;
      const front = [];
      const back = [];
      const addVertex = (x, y, z) => {
        vertices.push(x, y, z);
        return vertices.length / 3 - 1;
      };

      profile.forEach((point) => {
        front.push(addVertex(point.x, yFront, point.z));
        back.push(addVertex(point.x, yBack, point.z));
      });

      const triangles = THREE.ShapeUtils.triangulateShape(
        profile.map((point) => new THREE.Vector2(point.x, point.z)),
        []
      );
      triangles.forEach(([a, b, c]) => {
        indices.push(front[c], front[b], front[a]);
        indices.push(back[a], back[b], back[c]);
      });

      const maxX = Math.max(...profile.map((point) => point.x));
      for (let i = 0; i < profile.length; i += 1) {
        const next = (i + 1) % profile.length;
        const a = profile[i];
        const b = profile[next];
        const isLeftEnd = Math.abs(a.x) < 1e-6 && Math.abs(b.x) < 1e-6;
        const isRightEnd = Math.abs(a.x - maxX) < 1e-6 && Math.abs(b.x - maxX) < 1e-6;
        if (isLeftEnd || isRightEnd) continue;
        indices.push(front[i], back[i], back[next], front[i], back[next], front[next]);
      }

      return indexedGeometry(vertices, indices);
    }

    function rectangularOffsetEndCapGeometry(x, height, width, centerZ, direction) {
      const halfWidth = width / 2;
      const halfHeight = height / 2;
      const vertices = [
        x, -halfWidth, centerZ - halfHeight,
        x, halfWidth, centerZ - halfHeight,
        x, halfWidth, centerZ + halfHeight,
        x, -halfWidth, centerZ + halfHeight
      ];
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function buildRectBracket(p, includeCaps) {
      const group = new THREE.Group();
      const halfB = p.sizeB / 2;
      const halfH = p.mountLengthH / 2;
      const halfL = p.centerFlatL / 2;
      const height = Math.max(1, p.sizeA);
      const notchDepth = Math.max(0, Math.min(p.stripT, height - 1));
      const notchRun = Math.max(notchDepth, 1);
      const sideStep = Math.max(0, Math.min(p.offsetH1, p.mountLengthH / 3));
      const lowerLevel = Math.max(1, Math.min(sideStep, height - 1));
      const lowerRun = lowerLevel / Math.tan(degToRad(p.angleDeg));
      const x0 = -halfH;
      const x5 = halfH;

      const notchLeftTop = Math.max(x0, -halfL - notchRun);
      const notchRightTop = Math.min(x5, halfL + notchRun);
      const bottomLeft = Math.min(x0 + sideStep + lowerRun, -halfL);
      const bottomRight = Math.max(x5 - sideStep - lowerRun, halfL);

      const topProfile = [
        [x0, height],
        [notchLeftTop, height],
        [-halfL, height - notchDepth],
        [halfL, height - notchDepth],
        [notchRightTop, height],
        [x5, height]
      ];

      const bottomProfile = [
        [x0, lowerLevel],
        [x0 + sideStep, lowerLevel],
        [bottomLeft, 0],
        [bottomRight, 0],
        [x5 - sideStep, lowerLevel],
        [x5, lowerLevel]
      ];

      const shell = bracketDuctShellGeometry(topProfile, bottomProfile, halfB);
      group.add(meshFromGeometry(shell, materialSurface));
      group.userData.frontAxis = "x";

      let areaMm2 = 0;
      group.traverse((child) => {
        if (child.isMesh) areaMm2 += geometryArea(child.geometry);
      });
      areaMm2 += bracketSideProfileArea(topProfile, bottomProfile);
      return finishProduct(group, areaMm2);
    }

    function quad3d(a, b, c, d) {
      const vertices = [...a, ...b, ...c, ...d];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function addBracketCenterSegment(group, x1, y1, x2, y2, band) {
      const halfBand = band / 2;
      group.add(meshFromGeometry(quad3d([x1, y1, -halfBand], [x2, y2, -halfBand], [x2, y2, halfBand], [x1, y1, halfBand]), materialSurface));
    }

    function bracketDuctShellGeometry(topProfile, bottomProfile, halfB) {
      const vertices = [];
      const indices = [];
      const frontTop = 0;
      const backTop = topProfile.length;
      const frontBottom = backTop + topProfile.length;
      const backBottom = frontBottom + bottomProfile.length;

      topProfile.forEach(([z, y]) => vertices.push(-halfB, y, z));
      topProfile.forEach(([z, y]) => vertices.push(halfB, y, z));
      bottomProfile.forEach(([z, y]) => vertices.push(-halfB, y, z));
      bottomProfile.forEach(([z, y]) => vertices.push(halfB, y, z));

      for (let i = 0; i < topProfile.length - 1; i += 1) {
        indices.push(frontTop + i, frontTop + i + 1, backTop + i + 1, frontTop + i, backTop + i + 1, backTop + i);
      }

      for (let i = 0; i < bottomProfile.length - 1; i += 1) {
        indices.push(frontBottom + i, backBottom + i + 1, frontBottom + i + 1, frontBottom + i, backBottom + i, backBottom + i + 1);
      }

      const sideProfile = topProfile.concat([...bottomProfile].reverse());
      const frontSide = vertices.length / 3;
      sideProfile.forEach(([z, y]) => vertices.push(-halfB, y, z));
      const backSide = vertices.length / 3;
      sideProfile.forEach(([z, y]) => vertices.push(halfB, y, z));

      const sideTriangles = THREE.ShapeUtils.triangulateShape(sideProfile.map(([x, y]) => new THREE.Vector2(x, y)), []);
      sideTriangles.forEach(([a, b, c]) => {
        indices.push(frontSide + c, frontSide + b, frontSide + a);
        indices.push(backSide + a, backSide + b, backSide + c);
      });

      return indexedGeometry(vertices, indices);
    }

    function bracketSideProfileArea(topProfile, bottomProfile) {
      const points = topProfile.concat([...bottomProfile].reverse());
      let area = 0;
      for (let i = 0; i < points.length; i += 1) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        area += x1 * y2 - x2 * y1;
      }
      return Math.abs(area) / 2;
    }

    function rectFrameBandGeometry(length, width, band, y) {
      const outerL = length / 2;
      const outerW = width / 2;
      const innerL = Math.max(outerL - band, 1);
      const innerW = Math.max(outerW - band, 1);
      const vertices = [
        -outerL, y, -outerW,
         outerL, y, -outerW,
         outerL, y,  outerW,
        -outerL, y,  outerW,
        -innerL, y, -innerW,
         innerL, y, -innerW,
         innerL, y,  innerW,
        -innerL, y,  innerW
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function buildRawRoundTakeoff(diameter, length, angle) {
      const group = new THREE.Group();
      const geometry = new THREE.CylinderGeometry(diameter / 2, diameter / 2, length, 64, 1, true);
      geometry.rotateX(Math.PI / 2);
      group.add(meshFromGeometry(geometry, materialSurface));
      return {
        group,
        areaMm2: Math.PI * diameter * length / Math.sin(degToRad(angle))
      };
    }

    function buildRawRoundShell(radius, length, material) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, 64, 1, true);
      geometry.rotateX(Math.PI / 2);
      return meshFromGeometry(geometry, material);
    }

    function skewedCylinderAlongDirection(radius, length, origin, direction, skewDeg, skewSign = 1) {
      const radialSteps = 72;
      const vertices = [];
      const indices = [];
      const axis = direction.clone().normalize();
      const ref = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const u = new THREE.Vector3().crossVectors(axis, ref).normalize().negate();
      const v = new THREE.Vector3().crossVectors(axis, u).normalize();
      const clampedSkew = Math.max(1, Math.min(80, skewDeg));
      const tanSkew = Math.tan(degToRad(clampedSkew));
      const skewFactor = 1 / Math.max(tanSkew, 1e-6);
      const skewSpan = 2 * radius * skewFactor;

      for (let i = 0; i <= radialSteps; i += 1) {
        const t = (i / radialSteps) * Math.PI * 2;
        const ct = Math.cos(t);
        const st = Math.sin(t);
        const radial = u.clone().multiplyScalar(ct * radius).add(v.clone().multiplyScalar(st * radius));
        const p0 = origin.clone().add(radial);
        const ramp = (ct + 1) * 0.5;
        const localOffset = (skewSign >= 0 ? ramp : (1 - ramp)) * skewSpan;
        const p1 = origin.clone().add(axis.clone().multiplyScalar(length + localOffset)).add(radial);
        vertices.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }

      for (let i = 0; i < radialSteps; i += 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, d, a, d, b);
      }

      return indexedGeometry(vertices, indices);
    }

    function roundObliqueTakeoffGeometry(radius, saddleHeight, straightHeight, angleDeg, radialSteps, lengthSteps) {
      const vertices = [];
      const indices = [];
      const angle = degToRad(angleDeg);
      const axis = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
      const radialX = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
      const radialZ = new THREE.Vector3(0, 0, 1);
      const axisY = Math.max(Math.sin(angle), 0.01);
      const totalLength = saddleHeight + straightHeight;

      for (let i = 0; i <= radialSteps; i += 1) {
        const theta = (i / radialSteps) * Math.PI * 2;
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);
        const crossOffset = radialX.clone().multiplyScalar(cosTheta * radius)
          .add(radialZ.clone().multiplyScalar(sinTheta * radius));
        const startAlong = -crossOffset.y / axisY;

        for (let j = 0; j <= lengthSteps; j += 1) {
          const along = startAlong + (totalLength - startAlong) * (j / lengthSteps);
          const point = axis.clone().multiplyScalar(along).add(crossOffset);
          vertices.push(point.x, point.y, point.z);
        }
      }

      const row = lengthSteps + 1;
      for (let i = 0; i < radialSteps; i += 1) {
        for (let j = 0; j < lengthSteps; j += 1) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          indices.push(a, b, b + 1, a, b + 1, a + 1);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function roundObliqueFlangeGeometry(radius, angleDeg, flangeWidth, radialSteps) {
      const vertices = [];
      const indices = [];
      const angle = degToRad(angleDeg);
      const axis = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
      const radialX = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
      const radialZ = new THREE.Vector3(0, 0, 1);
      const axisY = Math.max(Math.sin(angle), 0.01);

      for (let i = 0; i <= radialSteps; i += 1) {
        const theta = (i / radialSteps) * Math.PI * 2;
        const crossOffset = radialX.clone().multiplyScalar(Math.cos(theta) * radius)
          .add(radialZ.clone().multiplyScalar(Math.sin(theta) * radius));
        const startAlong = -crossOffset.y / axisY;
        const inner = axis.clone().multiplyScalar(startAlong).add(crossOffset);
        const outward = new THREE.Vector3(inner.x, 0, inner.z);
        if (outward.lengthSq() < 1e-6) {
          outward.set(Math.cos(theta), 0, Math.sin(theta));
        } else {
          outward.normalize();
        }
        const outer = inner.clone().addScaledVector(outward, flangeWidth);
        vertices.push(inner.x, 0, inner.z, outer.x, 0, outer.z);
      }

      for (let i = 0; i < radialSteps; i += 1) {
        const a = i * 2;
        const b = (i + 1) * 2;
        indices.push(a, b, b + 1, a, b + 1, a + 1);
      }

      return indexedGeometry(vertices, indices);
    }

    function roundCollarCurveY(z, mainRadius) {
      const normalized = Math.min(Math.abs(z) / mainRadius, 0.98);
      return mainRadius * (Math.sqrt(Math.max(0, 1 - normalized * normalized)) - 1);
    }

    function roundCollarBranchGeometry(mainRadius, branchRadius, saddleHeight, straightHeight, angleDeg, radialSteps, lengthSteps) {
      const vertices = [];
      const indices = [];
      const angle = degToRad(angleDeg);
      const axis = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
      const radialX = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
      const radialZ = new THREE.Vector3(0, 0, 1);
      const safeMainRadius = Math.max(mainRadius, branchRadius + 1);
      const totalLength = saddleHeight + straightHeight;
      const axisY = Math.max(Math.sin(angle), 0.01);

      for (let i = 0; i <= radialSteps; i += 1) {
        const theta = (i / radialSteps) * Math.PI * 2;
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);
        const crossOffset = radialX.clone().multiplyScalar(cosTheta * branchRadius)
          .add(radialZ.clone().multiplyScalar(sinTheta * branchRadius));
        const startAlong = roundCollarStartAlong(axis, crossOffset, axisY, safeMainRadius);

        for (let j = 0; j <= lengthSteps; j += 1) {
          const along = startAlong + (totalLength - startAlong) * (j / lengthSteps);
          const point = axis.clone().multiplyScalar(along).add(crossOffset);
          vertices.push(point.x, point.y, point.z);
        }
      }

      const row = lengthSteps + 1;
      for (let i = 0; i < radialSteps; i += 1) {
        for (let j = 0; j < lengthSteps; j += 1) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          indices.push(a, b, b + 1, a, b + 1, a + 1);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function roundCollarPlateGeometry(mainRadius, plateLength, branchRadius, extension, angleDeg, radialSteps) {
      const vertices = [];
      const indices = [];
      const halfLength = plateLength / 2;
      const halfWidth = Math.min(mainRadius * 0.98, branchRadius + extension);
      const safeRadius = Math.max(mainRadius, halfWidth + 1);
      const angle = degToRad(angleDeg);
      const axis = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
      const radialX = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
      const radialZ = new THREE.Vector3(0, 0, 1);
      const axisY = Math.max(Math.sin(angle), 0.01);
      const holePoints = [];

      for (let i = 0; i < radialSteps; i += 1) {
        const theta = Math.PI * 2 * (i / radialSteps);
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);
        const crossOffset = radialX.clone().multiplyScalar(cosTheta * branchRadius)
          .add(radialZ.clone().multiplyScalar(sinTheta * branchRadius));
        const startAlong = roundCollarStartAlong(axis, crossOffset, axisY, safeRadius);
        const bottom = axis.clone().multiplyScalar(startAlong).add(crossOffset);
        holePoints.push({ x: bottom.x, z: bottom.z });
      }

      const xs = holePoints.map((point) => point.x);
      const holeMinX = Math.max(-halfLength, Math.min(...xs));
      const holeMaxX = Math.min(halfLength, Math.max(...xs));
      const plateY = (z) => roundCollarCurveY(z, safeRadius);
      const holeBoundsAt = (x) => {
        const intersections = [];
        for (let i = 0; i < holePoints.length; i += 1) {
          const a = holePoints[i];
          const b = holePoints[(i + 1) % holePoints.length];
          if ((a.x <= x && b.x > x) || (b.x <= x && a.x > x)) {
            const t = (x - a.x) / (b.x - a.x);
            intersections.push(a.z + t * (b.z - a.z));
          }
        }
        intersections.sort((a, b) => a - b);
        if (intersections.length < 2) return null;
        return [intersections[0], intersections[intersections.length - 1]];
      };

      const addPatch = (xStart, xEnd, zStartAt, zEndAt, xDivisions, zDivisions) => {
        if (xEnd <= xStart) return;
        const startIndex = vertices.length / 3;
        for (let i = 0; i <= xDivisions; i += 1) {
          const x = xStart + (i / xDivisions) * (xEnd - xStart);
          const zStart = typeof zStartAt === "function" ? zStartAt(x) : zStartAt;
          const zEnd = typeof zEndAt === "function" ? zEndAt(x) : zEndAt;
          for (let j = 0; j <= zDivisions; j += 1) {
            const z = zStart + (j / zDivisions) * (zEnd - zStart);
            vertices.push(x, plateY(z), z);
          }
        }

        const row = zDivisions + 1;
        for (let i = 0; i < xDivisions; i += 1) {
          for (let j = 0; j < zDivisions; j += 1) {
            const a = startIndex + i * row + j;
            const b = startIndex + (i + 1) * row + j;
            indices.push(a, b, b + 1, a, b + 1, a + 1);
          }
        }
      };

      addPatch(-halfLength, holeMinX, -halfWidth, halfWidth, 18, 36);
      addPatch(holeMaxX, halfLength, -halfWidth, halfWidth, 18, 36);
      addPatch(holeMinX, holeMaxX, -halfWidth, (x) => holeBoundsAt(x)?.[0] ?? 0, 72, 18);
      addPatch(holeMinX, holeMaxX, (x) => holeBoundsAt(x)?.[1] ?? 0, halfWidth, 72, 18);

      return indexedGeometry(vertices, indices);
    }

    function roundCollarStartAlong(axis, crossOffset, axisY, mainRadius) {
      return (roundCollarCurveY(crossOffset.z, mainRadius) - crossOffset.y) / axisY;
    }

    function rawRectHood(p) {
      const group = new THREE.Group();
      const body = rectTransitionGeometry(p.baseWidth, p.baseDepth, p.topWidth, p.topDepth, p.height);
      group.add(meshFromGeometry(body, materialSurface));
      if (p.rim > 0) {
        const rim = rectTubeGeometry(p.baseWidth, p.baseDepth, p.rim);
        rim.translate(0, 0, -p.height / 2 - p.rim / 2);
        group.add(meshFromGeometry(rim, materialCaps));
      }
      const areaMm2 = geometryArea(body) + 2 * (p.baseWidth + p.baseDepth) * p.rim;
      return { group, areaMm2 };
    }

    function groupWith(mesh) {
      const group = new THREE.Group();
      group.add(mesh);
      return group;
    }

    function finishProduct(group, areaMm2) {
      const triangulatedAreaMm2 = triangulatedSurfaceArea(group);
      addEdges(group);
      centerGroup(group);
      const size = getModelSize(group);
      return {
        group,
        areaMm2: triangulatedAreaMm2 > 0 ? triangulatedAreaMm2 : areaMm2,
        boundsText: formatSize(size)
      };
    }

    function triangulatedSurfaceArea(group) {
      let area = 0;
      group.traverse((child) => {
        if (!child.isMesh) return;
        if (child.material !== materialSurface && child.material !== materialCaps) return;
        area += geometryArea(child.geometry);
      });
      return area;
    }

    function meshFromGeometry(geometry, material) {
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    function rectTubeGeometry(width, height, length) {
      return rectTransitionGeometry(width, height, width, height, length);
    }

    function rectTubeWithoutTopGeometry(width, height, length) {
      const w = width / 2;
      const h = height / 2;
      const l = length / 2;
      const vertices = [
        -w, -h, -l,
         w, -h, -l,
         w, -h,  l,
        -w, -h,  l,
        -w,  h, -l,
         w,  h, -l,
         w,  h,  l,
        -w,  h,  l
      ];
      const indices = [
        0, 1, 2, 0, 2, 3,
        1, 5, 6, 1, 6, 2,
        0, 3, 7, 0, 7, 4
      ];
      return indexedGeometry(vertices, indices);
    }

    function openSlotBoxGeometry(length, height, depth) {
      const l = length / 2;
      const h = height / 2;
      const d = depth / 2;
      const vertices = [
        -l, -h, -d,
         l, -h, -d,
         l,  h, -d,
        -l,  h, -d,
        -l, -h,  d,
         l, -h,  d,
         l,  h,  d,
        -l,  h,  d
      ];
      const indices = [
        0, 1, 2, 0, 2, 3,
        4, 7, 6, 4, 6, 5,
        1, 2, 6, 1, 6, 5,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function openRectTakeoffBoxGeometry(width, depth, height) {
      const w = width / 2;
      const d = depth / 2;
      const vertices = [
        -w, 0, -d,
         w, 0, -d,
         w, height, -d,
        -w, height, -d,
        -w, 0, d,
         w, 0, d,
         w, height, d,
        -w, height, d
      ];
      const indices = [
        0, 1, 2, 0, 2, 3,
        4, 7, 6, 4, 6, 5,
        1, 5, 6, 1, 6, 2,
        0, 3, 7, 0, 7, 4
      ];
      return indexedGeometry(vertices, indices);
    }

    function rectTakeoffFlangesGeometry(width, depth, flange) {
      const w = width / 2;
      const d = depth / 2;
      const vertices = [
        -w, 0, -d - flange,
         w, 0, -d - flange,
         w, 0, -d,
        -w, 0, -d,
        -w, 0, d,
         w, 0, d,
         w, 0, d + flange,
        -w, 0, d + flange,
        -w - flange, 0, -d,
        -w, 0, -d,
        -w, 0, d,
        -w - flange, 0, d,
         w, 0, -d,
         w + flange, 0, -d,
         w + flange, 0, d,
         w, 0, d
      ];
      const indices = [
        0, 1, 2, 0, 2, 3,
        4, 5, 6, 4, 6, 7,
        8, 9, 10, 8, 10, 11,
        12, 13, 14, 12, 14, 15
      ];
      return indexedGeometry(vertices, indices);
    }

    function getAdjustableFlangeSpecs(variant) {
      const outward = "out";
      const inward = "in";
      const flat = "flat";
      const flatIn = "flat-in";
      const none = "none";
      switch (variant) {
        case 1:
          // Тип 1: по стороне B вниз, по стороне A прямые.
          return { xNeg: outward, xPos: outward, zNeg: flat, zPos: flat };
        case 2:
          // Тип 2: только 2 отбортовки по стороне B, вбок (прямые).
          return { xNeg: flat, xPos: flat, zNeg: none, zPos: none };
        case 3:
          // Тип 3: отгиб по всем 4 сторонам внутрь (рамка внутри проема).
          return { xNeg: flatIn, xPos: flatIn, zNeg: flatIn, zPos: flatIn };
        case 4:
          // Тип 4: одна отбортовка вниз, три вбок.
          return { xNeg: flat, xPos: flat, zNeg: outward, zPos: flat };
        case 5:
          // Тип 5: только 2 отбортовки по стороне A, вниз.
          return { xNeg: none, xPos: none, zNeg: outward, zPos: outward };
        default:
          return { xNeg: outward, xPos: outward, zNeg: flat, zPos: flat };
      }
    }

    function flangeAreaBySpecs(width, depth, flange, specs) {
      let area = 0;
      if (specs.xNeg !== "none") area += depth * flange;
      if (specs.xPos !== "none") area += depth * flange;
      if (specs.zNeg !== "none") area += width * flange;
      if (specs.zPos !== "none") area += width * flange;
      return area;
    }

    function buildAdjustableFlangeGeometry(width, depth, flange, specs) {
      const w = width / 2;
      const d = depth / 2;
      const pieces = [];

      if (specs.xNeg !== "none") {
        pieces.push(flangeOnXEdge(-w, -d, d, flange, specs.xNeg));
      }
      if (specs.xPos !== "none") {
        pieces.push(flangeOnXEdge(w, -d, d, flange, specs.xPos));
      }
      if (specs.zNeg !== "none") {
        pieces.push(flangeOnZEdge(-d, -w, w, flange, specs.zNeg));
      }
      if (specs.zPos !== "none") {
        pieces.push(flangeOnZEdge(d, -w, w, flange, specs.zPos));
      }

      return mergeIndexedGeometries(pieces);
    }

    function flangeOnXEdge(xEdge, zMin, zMax, flange, mode) {
      if (mode === "flat") {
        const isLeft = xEdge < 0;
        const dir = isLeft ? -1 : 1;
        return indexedGeometry(
          [xEdge, 0, zMin, xEdge + dir * flange, 0, zMin, xEdge + dir * flange, 0, zMax, xEdge, 0, zMax],
          [0, 1, 2, 0, 2, 3]
        );
      }
      if (mode === "flat-in") {
        const isLeft = xEdge < 0;
        const dir = isLeft ? 1 : -1;
        return indexedGeometry(
          [xEdge, 0, zMin, xEdge + dir * flange, 0, zMin, xEdge + dir * flange, 0, zMax, xEdge, 0, zMax],
          [0, 1, 2, 0, 2, 3]
        );
      }

      if (mode === "in") {
        const isLeft = xEdge < 0;
        const dir = isLeft ? 1 : -1;
        const inset = 0.8;
        return indexedGeometry(
          [xEdge + dir * inset, 0, zMin, xEdge + dir * inset, 0, zMax, xEdge + dir * inset, flange, zMax, xEdge + dir * inset, flange, zMin],
          [0, 1, 2, 0, 2, 3]
        );
      }

      const yDir = -1;
      return indexedGeometry(
        [xEdge, 0, zMin, xEdge, 0, zMax, xEdge, yDir * flange, zMax, xEdge, yDir * flange, zMin],
        [0, 1, 2, 0, 2, 3]
      );
    }

    function flangeOnZEdge(zEdge, xMin, xMax, flange, mode) {
      if (mode === "flat") {
        const isFront = zEdge < 0;
        const dir = isFront ? -1 : 1;
        return indexedGeometry(
          [xMin, 0, zEdge, xMax, 0, zEdge, xMax, 0, zEdge + dir * flange, xMin, 0, zEdge + dir * flange],
          [0, 1, 2, 0, 2, 3]
        );
      }
      if (mode === "flat-in") {
        const isFront = zEdge < 0;
        const dir = isFront ? 1 : -1;
        return indexedGeometry(
          [xMin, 0, zEdge, xMax, 0, zEdge, xMax, 0, zEdge + dir * flange, xMin, 0, zEdge + dir * flange],
          [0, 1, 2, 0, 2, 3]
        );
      }

      if (mode === "in") {
        const isFront = zEdge < 0;
        const dir = isFront ? 1 : -1;
        const inset = 0.8;
        return indexedGeometry(
          [xMin, 0, zEdge + dir * inset, xMin, flange, zEdge + dir * inset, xMax, flange, zEdge + dir * inset, xMax, 0, zEdge + dir * inset],
          [0, 1, 2, 0, 2, 3]
        );
      }

      const yDir = -1;
      return indexedGeometry(
        [xMin, 0, zEdge, xMin, yDir * flange, zEdge, xMax, yDir * flange, zEdge, xMax, 0, zEdge],
        [0, 1, 2, 0, 2, 3]
      );
    }

    function rectBootTakeoffGeometry(width, depth, height, topHeight, variant, slopeLength, radius) {
      const w = width / 2;
      const d = depth / 2;
      const leftX = -w;
      const rightX = w;
      const run = rectBootToeRun(height, topHeight, variant, slopeLength, radius);
      const toeX = leftX - run;
      const steps = variant === 2 ? 64 : 1;
      const rise = Math.max(0, height - topHeight);
      const profile = [];
      if (variant === 2) {
        const arcRise = Math.min(rise, run);
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const angle = t * Math.PI / 2;
          const x = leftX - run * (1 - Math.sin(angle));
          const y = arcRise * (1 - Math.cos(angle));
          profile.push([x, y]);
        }
        if (rise > arcRise + 1e-6) {
          profile.push([leftX, rise]);
        }
      } else {
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          profile.push([toeX + t * (leftX - toeX), rise * t]);
        }
      }

      const vertices = [];
      const indices = [];
      const addQuad = (p0, p1, p2, p3) => {
        const start = vertices.length / 3;
        vertices.push(...p0, ...p1, ...p2, ...p3);
        indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      };

      const lastY = profile[profile.length - 1][1];
      const front2d = [...profile];
      if (height > lastY + 1e-6) {
        front2d.push([leftX, height]);
      }
      front2d.push([rightX, height], [rightX, 0]);

      const addSideFace = (z, reverse = false) => {
        const contour = front2d.map(([x, y]) => new THREE.Vector2(x, y));
        const triangles = THREE.ShapeUtils.triangulateShape(contour, []);
        const start = vertices.length / 3;
        front2d.forEach(([x, y]) => vertices.push(x, y, z));
        triangles.forEach(([a, b, c]) => {
          if (reverse) {
            indices.push(start + a, start + c, start + b);
          } else {
            indices.push(start + a, start + b, start + c);
          }
        });
      };

      addSideFace(-d, false);
      addSideFace(d, true);

      addQuad([rightX, 0, -d], [rightX, 0, d], [rightX, height, d], [rightX, height, -d]);

      for (let i = 1; i < profile.length; i += 1) {
        const [x0, y0] = profile[i - 1];
        const [x1, y1] = profile[i];
        addQuad([x0, y0, -d], [x1, y1, -d], [x1, y1, d], [x0, y0, d]);
      }

      if (topHeight > 0) {
        addQuad([leftX, lastY, -d], [leftX, lastY, d], [leftX, height, d], [leftX, height, -d]);
      }

      return indexedGeometry(vertices, indices);
    }

    function rectBootToeRun(height, topHeight, variant, slopeLength, radius) {
      if (variant === 2) {
        return Math.max(radius, 1);
      }
      return Math.max(slopeLength, 0);
    }

    function rectBootFlangesGeometry(width, depth, height, topHeight, flange, variant, slopeLength, radius) {
      const w = width / 2;
      const d = depth / 2;
      const toeExtension = rectBootToeRun(height, topHeight, variant, slopeLength, radius);
      const totalWidth = width + Math.max(0, toeExtension);
      const centerX = -Math.max(0, toeExtension) / 2;
      const geometry = rectTakeoffFlangesGeometry(totalWidth, depth, flange);
      geometry.translate(centerX, 0, 0);
      return geometry;
    }

    function curvedPatchGeometry(x0, x1, z0, z1, yFn, xSteps = 8, zSteps = 8) {
      const vertices = [];
      const indices = [];

      for (let iz = 0; iz <= zSteps; iz += 1) {
        const tz = zSteps === 0 ? 0 : iz / zSteps;
        const z = z0 + (z1 - z0) * tz;
        for (let ix = 0; ix <= xSteps; ix += 1) {
          const tx = xSteps === 0 ? 0 : ix / xSteps;
          const x = x0 + (x1 - x0) * tx;
          vertices.push(x, yFn(x), z);
        }
      }

      const row = xSteps + 1;
      for (let iz = 0; iz < zSteps; iz += 1) {
        for (let ix = 0; ix < xSteps; ix += 1) {
          const a = iz * row + ix;
          const b = a + 1;
          const c = a + row + 1;
          const d = a + row;
          indices.push(a, d, c, a, c, b);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function rectCollarNeckGeometry(width, depth, height, yBottomFn, xSteps = 48) {
      const halfA = width / 2;
      const halfB = depth / 2;
      const vertices = [];
      const indices = [];

      const addQuad = (p0, p1, p2, p3, reverse = false) => {
        const start = vertices.length / 3;
        vertices.push(...p0, ...p1, ...p2, ...p3);
        if (reverse) {
          indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
        } else {
          indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
        }
      };

      // Front and back walls with curved bottom edge.
      for (let i = 1; i <= xSteps; i += 1) {
        const x0 = -halfA + (width * (i - 1)) / xSteps;
        const x1 = -halfA + (width * i) / xSteps;
        const y0 = yBottomFn(x0);
        const y1 = yBottomFn(x1);

        addQuad(
          [x0, y0, -halfB],
          [x1, y1, -halfB],
          [x1, height, -halfB],
          [x0, height, -halfB],
          false
        );

        addQuad(
          [x0, y0, halfB],
          [x0, height, halfB],
          [x1, height, halfB],
          [x1, y1, halfB],
          false
        );
      }

      // Side walls.
      const yLeft = yBottomFn(-halfA);
      const yRight = yBottomFn(halfA);
      addQuad(
        [-halfA, yLeft, -halfB],
        [-halfA, height, -halfB],
        [-halfA, height, halfB],
        [-halfA, yLeft, halfB],
        false
      );
      addQuad(
        [halfA, yRight, -halfB],
        [halfA, yRight, halfB],
        [halfA, height, halfB],
        [halfA, height, -halfB],
        false
      );

      return indexedGeometry(vertices, indices);
    }

    function curvedPlateWithRectHoleGeometry(x0, x1, z0, z1, holeX0, holeX1, holeZ0, holeZ1, yFn, xSteps = 40, zSteps = 30) {
      const vertices = [];
      const indices = [];
      const row = xSteps + 1;

      for (let iz = 0; iz <= zSteps; iz += 1) {
        const tz = zSteps === 0 ? 0 : iz / zSteps;
        const z = z0 + (z1 - z0) * tz;
        for (let ix = 0; ix <= xSteps; ix += 1) {
          const tx = xSteps === 0 ? 0 : ix / xSteps;
          const x = x0 + (x1 - x0) * tx;
          vertices.push(x, yFn(x), z);
        }
      }

      const insideHole = (x, z) => x > holeX0 && x < holeX1 && z > holeZ0 && z < holeZ1;

      for (let iz = 0; iz < zSteps; iz += 1) {
        for (let ix = 0; ix < xSteps; ix += 1) {
          const xA = x0 + (x1 - x0) * (ix / xSteps);
          const xB = x0 + (x1 - x0) * ((ix + 1) / xSteps);
          const zA = z0 + (z1 - z0) * (iz / zSteps);
          const zB = z0 + (z1 - z0) * ((iz + 1) / zSteps);
          const cx = (xA + xB) * 0.5;
          const cz = (zA + zB) * 0.5;
          if (insideHole(cx, cz)) continue;

          const a = iz * row + ix;
          const b = a + 1;
          const c = a + row + 1;
          const d = a + row;
          indices.push(a, d, c, a, c, b);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function mergeIndexedGeometries(geometries) {
      const vertices = [];
      const indices = [];
      let vertexOffset = 0;

      geometries.forEach((geometry) => {
        const position = geometry.getAttribute("position");
        const index = geometry.getIndex();
        for (let i = 0; i < position.count; i += 1) {
          vertices.push(position.getX(i), position.getY(i), position.getZ(i));
        }
        for (let i = 0; i < index.count; i += 1) {
          indices.push(vertexOffset + index.getX(i));
        }
        vertexOffset += position.count;
      });

      return indexedGeometry(vertices, indices);
    }

    function curvedSlotBodyGeometry(length, height, depth, radius) {
      const vertices = [];
      const indices = [];
      const l = length / 2;
      const h = height / 2;
      const d = depth / 2;
      const steps = 24;
      const safeRadius = Math.max(radius, d + 1);
      const edgeY = Math.sqrt(Math.max(0, safeRadius * safeRadius - d * d));

      const bottomY = (z) => -h + Math.sqrt(Math.max(0, safeRadius * safeRadius - z * z)) - edgeY;
      const yLeft = bottomY(-d);
      const yRight = bottomY(d);

      vertices.push(
        -l, yLeft, -d,
         l, yLeft, -d,
         l, h, -d,
        -l, h, -d,
        -l, yRight, d,
         l, yRight, d,
         l, h, d,
        -l, h, d
      );
      indices.push(
        0, 1, 2, 0, 2, 3,
        4, 7, 6, 4, 6, 5
      );

      const startLeft = vertices.length / 3;
      const startRight = startLeft + (steps + 1) * 2;
      for (let i = 0; i <= steps; i += 1) {
        const z = -d + (i / steps) * depth;
        vertices.push(-l, bottomY(z), z);
        vertices.push(-l, h, z);
      }
      for (let i = 0; i <= steps; i += 1) {
        const z = -d + (i / steps) * depth;
        vertices.push(l, bottomY(z), z);
        vertices.push(l, h, z);
      }

      for (let i = 0; i < steps; i += 1) {
        const a = startLeft + i * 2;
        const b = a + 2;
        indices.push(a, b, b + 1, a, b + 1, a + 1);

        const c = startRight + i * 2;
        const e = c + 2;
        indices.push(c, c + 1, e + 1, c, e + 1, e);
      }

      return indexedGeometry(vertices, indices);
    }

    function longBentFlangeGeometry(length, y, z, height) {
      const l = length / 2;
      const vertices = [
        -l, y, z,
         l, y, z,
         l, y + height, z,
        -l, y + height, z
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function endBentFlangeGeometry(depth, y, x, height) {
      const d = depth / 2;
      const vertices = [
        x, y, -d,
        x, y,  d,
        x, y + height,  d,
        x, y + height, -d
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function thinPlateGeometry(length, width) {
      const l = length / 2;
      const w = width / 2;
      const vertices = [
        -l, -w, 0,
         l, -w, 0,
         l,  w, 0,
        -l,  w, 0
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function rectPlateRoundHoleGeometry(width, height, radius, segments) {
      const w = width / 2;
      const h = height / 2;
      const shape = new THREE.Shape([
        new THREE.Vector2(-w, -h),
        new THREE.Vector2( w, -h),
        new THREE.Vector2( w,  h),
        new THREE.Vector2(-w,  h)
      ]);
      const hole = new THREE.Path();

      for (let i = 0; i <= segments; i += 1) {
        const angle = Math.PI * 2 * (1 - i / segments);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) {
          hole.moveTo(x, y);
        } else {
          hole.lineTo(x, y);
        }
      }
      shape.holes.push(hole);

      const geometry = new THREE.ShapeGeometry(shape, 24);
      const position = geometry.getAttribute("position");
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i);
        const y = position.getY(i);
        position.setXYZ(i, x, 0, y);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      return geometry;
    }

    function curvedSlotPlateGeometry(radius, length, depth, extension) {
      const vertices = [];
      const indices = [];
      const steps = 48;
      const l = length / 2;
      const safeRadius = Math.max(radius, depth / 2 + extension + 1);
      const d = depth / 2;
      const maxZ = Math.min(safeRadius * 0.98, depth / 2 + extension);
      const edgeY = Math.sqrt(Math.max(0, safeRadius * safeRadius - d * d));

      const addStrip = (zStart, zEnd) => {
        const startIndex = vertices.length / 3;
        for (let i = 0; i <= steps; i += 1) {
          const z = zStart + (i / steps) * (zEnd - zStart);
          const y = Math.sqrt(Math.max(0, safeRadius * safeRadius - z * z)) - edgeY;
          vertices.push(-l, y, z);
          vertices.push( l, y, z);
        }

        for (let i = 0; i < steps; i += 1) {
          const a = startIndex + i * 2;
          const b = a + 2;
          indices.push(a, b, b + 1, a, b + 1, a + 1);
        }
      };

      addStrip(-maxZ, -d);
      addStrip(d, maxZ);

      return indexedGeometry(vertices, indices);
    }

    function rectSkewDuctGeometry(width, height, lengthTop, lengthBottom) {
      const w = width / 2;
      const h = height / 2;
      const averageLength = (lengthTop + lengthBottom) / 2;
      const zStart = -averageLength / 2;
      const zTop = zStart + lengthTop;
      const zBottom = zStart + lengthBottom;
      const vertices = [
        -w, -h, zStart,
         w, -h, zStart,
         w,  h, zStart,
        -w,  h, zStart,
        -w, -h, zBottom,
         w, -h, zBottom,
         w,  h, zTop,
        -w,  h, zTop
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function rectLHalfGeometry(width, leg, length, sideHeight) {
      const w = width / 2;
      const h = leg / 2;
      const z1 = -length / 2;
      const z2 = length / 2;
      const side = Math.max(leg, sideHeight);
      const vertices = [
        -w, -h, z1,
         w, -h, z1,
         w,  h, z1,
        -w,  h, z1,
        -w, -h, z2,
         w, -h, z2,
         w,  h, z2,
        -w,  h, z2,
        -w, -h, z1,
        -w,  side, z1,
        -w + leg, side, z1,
        -w + leg, -h, z1,
        -w, -h, z2,
        -w,  side, z2,
        -w + leg, side, z2,
        -w + leg, -h, z2
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        2, 3, 7, 2, 7, 6,
        8, 12, 13, 8, 13, 9,
        10, 14, 15, 10, 15, 11,
        1, 2, 6, 1, 6, 5,
        9, 13, 14, 9, 14, 10
      ];
      return indexedGeometry(vertices, indices);
    }

    function rectTransitionGeometry(w1, h1, w2, h2, length, offsetX = 0, offsetY = 0) {
      const z1 = -length / 2;
      const z2 = length / 2;
      const vertices = [
        -w1 / 2, -h1 / 2, z1,
         w1 / 2, -h1 / 2, z1,
         w1 / 2,  h1 / 2, z1,
        -w1 / 2,  h1 / 2, z1,
        offsetX - w2 / 2, offsetY - h2 / 2, z2,
        offsetX + w2 / 2, offsetY - h2 / 2, z2,
        offsetX + w2 / 2, offsetY + h2 / 2, z2,
        offsetX - w2 / 2, offsetY + h2 / 2, z2
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function rectOffsetReducerProfile(height, width, centerY, centerZ) {
      return [
        { y: centerY + height / 2, z: centerZ - width / 2 },
        { y: centerY + height / 2, z: centerZ + width / 2 },
        { y: centerY - height / 2, z: centerZ + width / 2 },
        { y: centerY - height / 2, z: centerZ - width / 2 }
      ];
    }

    function rectOffsetReducerShellGeometry(rings) {
      const vertices = [];
      const indices = [];
      rings.forEach((ring) => {
        ring.profile.forEach((point) => {
          vertices.push(ring.x, point.y, point.z);
        });
      });
      for (let ringIndex = 0; ringIndex < rings.length - 1; ringIndex += 1) {
        const start = ringIndex * 4;
        const end = start + 4;
        for (let i = 0; i < 4; i += 1) {
          const next = (i + 1) % 4;
          indices.push(start + i, start + next, end + next, start + i, end + next, end + i);
        }
      }
      return indexedGeometry(vertices, indices);
    }

    function rectReducerTypeInletProfile(height, width) {
      return [
        { y: height / 2, z: -width / 2 },
        { y: height / 2, z: width / 2 },
        { y: -height / 2, z: width / 2 },
        { y: -height / 2, z: -width / 2 }
      ];
    }

    function rectReducerTypeOutletProfile(type, heightIn, widthIn, heightOut, widthOut) {
      if (type === 1) {
        return [
          { y: heightIn / 2, z: -widthIn / 2 },
          { y: heightIn / 2, z: -widthIn / 2 + widthOut },
          { y: heightIn / 2 - heightOut, z: -widthIn / 2 + widthOut },
          { y: heightIn / 2 - heightOut, z: -widthIn / 2 }
        ];
      }
      if (type === 2) {
        return [
          { y: heightIn / 2, z: -widthOut / 2 },
          { y: heightIn / 2, z: widthOut / 2 },
          { y: heightIn / 2 - heightOut, z: widthOut / 2 },
          { y: heightIn / 2 - heightOut, z: -widthOut / 2 }
        ];
      }
      if (type === 3) {
        return [
          { y: heightIn / 2, z: widthIn / 2 - widthOut },
          { y: heightIn / 2, z: widthIn / 2 },
          { y: heightIn / 2 - heightOut, z: widthIn / 2 },
          { y: heightIn / 2 - heightOut, z: widthIn / 2 - widthOut }
        ];
      }
      return [
        { y: heightOut / 2, z: -widthOut / 2 },
        { y: heightOut / 2, z: widthOut / 2 },
        { y: -heightOut / 2, z: widthOut / 2 },
        { y: -heightOut / 2, z: -widthOut / 2 }
      ];
    }

    function rectReducerTypeSectionGeometry(xStart, xEnd, startProfile, endProfile) {
      const vertices = [];
      const indices = [];
      for (let i = 0; i < 4; i += 1) {
        vertices.push(xStart, startProfile[i].y, startProfile[i].z);
      }
      for (let i = 0; i < 4; i += 1) {
        vertices.push(xEnd, endProfile[i].y, endProfile[i].z);
      }
      for (let i = 0; i < 4; i += 1) {
        const next = (i + 1) % 4;
        const a = i;
        const b = next;
        const c = next + 4;
        const d = i + 4;
        indices.push(a, b, c, a, c, d);
      }
      return indexedGeometry(vertices, indices);
    }

    function rectReducerTypeCapGeometry(x, profile, direction) {
      const vertices = [];
      profile.forEach((point) => vertices.push(x, point.y, point.z));
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function rectToRoundRectProfile(height, width, segments) {
      const points = [];
      const perSide = Math.max(1, Math.floor(segments / 4));
      for (let i = 0; i < perSide; i += 1) points.push({ z: -width / 2 + width * (i / perSide), y: height / 2 });
      for (let i = 0; i < perSide; i += 1) points.push({ z: width / 2, y: height / 2 - height * (i / perSide) });
      for (let i = 0; i < perSide; i += 1) points.push({ z: width / 2 - width * (i / perSide), y: -height / 2 });
      for (let i = 0; i < perSide; i += 1) points.push({ z: -width / 2, y: -height / 2 + height * (i / perSide) });
      return points;
    }

    function rectToRoundCircleCenter(type, height, width, radius) {
      if (type === 1) return { y: height / 2 - radius, z: -width / 2 + radius };
      if (type === 2) return { y: height / 2 - radius, z: 0 };
      if (type === 3) return { y: height / 2 - radius, z: width / 2 - radius };
      return { y: 0, z: 0 };
    }

    function rectToRoundCircleProfile(radius, centerY, centerZ, segments) {
      const points = [];
      const startAngle = Math.PI * 0.75;
      for (let i = 0; i < segments; i += 1) {
        const angle = startAngle - (i / segments) * Math.PI * 2;
        points.push({
          y: centerY + radius * Math.sin(angle),
          z: centerZ + radius * Math.cos(angle)
        });
      }
      return points;
    }

    function rectToRoundRingsGeometry(rings, segments) {
      const vertices = [];
      const indices = [];
      rings.forEach((ring) => {
        ring.profile.forEach((point) => vertices.push(ring.x, point.y, point.z));
      });
      for (let ring = 0; ring < rings.length - 1; ring += 1) {
        const row = ring * segments;
        const nextRow = (ring + 1) * segments;
        for (let i = 0; i < segments; i += 1) {
          const next = (i + 1) % segments;
          const a = row + i;
          const b = row + next;
          const c = nextRow + next;
          const d = nextRow + i;
          indices.push(a, b, c, a, c, d);
        }
      }
      return indexedGeometry(vertices, indices);
    }

    function rectToRoundProfileCapGeometry(x, profile, direction) {
      const vertices = [];
      const shapePoints = profile.map((point) => new THREE.Vector2(point.z, point.y));
      const triangles = THREE.ShapeUtils.triangulateShape(shapePoints, []);
      profile.forEach((point) => vertices.push(x, point.y, point.z));
      const indices = [];
      triangles.forEach(([a, b, c]) => {
        if (direction > 0) {
          indices.push(a, b, c);
        } else {
          indices.push(a, c, b);
        }
      });
      return indexedGeometry(vertices, indices);
    }

    function rectToRectHoodGeometryY(bottomW, bottomD, topW, topD, yBottom, yTop) {
      const bw = bottomW / 2;
      const bd = bottomD / 2;
      const tw = topW / 2;
      const td = topD / 2;
      const vertices = [
        -bw, yBottom, -bd, // 0
         bw, yBottom, -bd, // 1
         bw, yBottom,  bd, // 2
        -bw, yBottom,  bd, // 3
        -tw, yTop, -td,    // 4
         tw, yTop, -td,    // 5
         tw, yTop,  td,    // 6
        -tw, yTop,  td     // 7
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function zvo1SeamLines(topA, topB, h, h1, bottomStrip, side) {
      const zOuter = side * topB / 2;
      const zInner = side * bottomStrip / 2;
      const yKnee = -h1;
      const yBottom = -h;
      const geometry = new THREE.BufferGeometry();
      const vertices = new Float32Array([
        -topA / 2, yKnee, zOuter, -bottomStrip / 2, yBottom, zInner,
         topA / 2, yKnee, zOuter,  bottomStrip / 2, yBottom, zInner
      ]);
      geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
      return new THREE.LineSegments(geometry, materialEdge);
    }

    function zvo1ProfileWallGeometry(topA, h, h1, bottomStrip, z) {
      const yTop = 0;
      const yKnee = -h1;
      const yBottom = -h;
      const halfTop = topA / 2;
      const halfBottom = bottomStrip / 2;
      const vertices = [
        -halfTop, yTop, z,
         halfTop, yTop, z,
         halfTop, yKnee, z,
         halfBottom, yBottom, z,
        -halfBottom, yBottom, z,
        -halfTop, yKnee, z
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
    }

    function zvo2ProfileWallGeometry(bottomA, topA1, h, h1, bottomStrip, z) {
      const yTop = 0;
      const yKnee = -h1;
      const yBottom = -h;
      const halfTop = topA1 / 2;
      const halfBottom = bottomA / 2;
      const halfStrip = bottomStrip / 2;
      const vertices = [
        -halfTop, yTop, z,
         halfTop, yTop, z,
         halfBottom, yKnee, z,
         halfBottom, yBottom, z,
         halfStrip, yBottom, z,
        -halfStrip, yBottom, z,
        -halfBottom, yBottom, z,
        -halfBottom, yKnee, z
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7]);
    }

    function zvp1ProfileWallGeometry(a, h, h1, bottomStrip, z) {
      const yTop = 0;
      const yKneeLeft = -h1;
      const yBottom = -h;
      const halfA = a / 2;
      const xJoin = halfA - bottomStrip;
      const vertices = [
        -halfA, yTop, z,
         halfA, yTop, z,
         halfA, yBottom, z,
         xJoin, yBottom, z,
        -halfA, yKneeLeft, z
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3, 0, 3, 4]);
    }

    function zvp2ProfileWallGeometry(a, topA1, h, h1, z) {
      const yTop = 0;
      const yBottom = -h;
      // H1 задается от нижней грани вверх (по эскизу ZVP-2).
      const yKneeLeft = yBottom + h1;
      const halfA = a / 2;
      const xTopSkew = halfA - topA1;

      // Если H1 доведен до полной высоты, профиль становится прямоугольным.
      if (yKneeLeft >= -1) {
        return indexedGeometry([
           xTopSkew, yTop, z,
           halfA, yTop, z,
           halfA, yBottom, z,
          -halfA, yBottom, z
        ], [0, 1, 2, 0, 2, 3]);
      }

      // Контур: левая вертикаль от низа до H1 и скос к верхней грани (как на эскизе).
      const contour = [
        new THREE.Vector2(xTopSkew, yTop),
        new THREE.Vector2(halfA, yTop),
        new THREE.Vector2(halfA, yBottom),
        new THREE.Vector2(-halfA, yBottom),
        new THREE.Vector2(-halfA, yKneeLeft)
      ];
      const triangles = THREE.ShapeUtils.triangulateShape(contour, []);
      const vertices = [];
      const indices = [];
      contour.forEach((p) => vertices.push(p.x, p.y, z));
      triangles.forEach(([aIdx, bIdx, cIdx]) => indices.push(aIdx, bIdx, cIdx));
      return indexedGeometry(vertices, indices);
    }

    function zvp1SlopeWallGeometry(depthB, x1, y1, x2, y2) {
      const halfB = depthB / 2;
      const vertices = [
        x1, y1, -halfB,
        x1, y1,  halfB,
        x2, y2,  halfB,
        x2, y2, -halfB
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function topPlateAreaWithRoundHoles(width, depth, holeRadius, holeCount) {
      return width * depth - holeCount * Math.PI * holeRadius * holeRadius;
    }

    function topPlateAreaWithMixedHoles(width, depth, roundRadius, roundCount, rectWidth, rectHeight, rectCount) {
      return width * depth
        - roundCount * Math.PI * roundRadius * roundRadius
        - rectCount * rectWidth * rectHeight;
    }

    function zvo2SideShellGeometry(bottomA, topA1, sizeB, h, h1, side) {
      const xTop = side * topA1 / 2;
      const xBottom = side * bottomA / 2;
      const yTop = 0;
      const yKnee = -h1;
      const yBottom = -h;
      const zFront = -sizeB / 2;
      const zBack = sizeB / 2;
      const vertices = [
        xTop, yTop, zFront,    // 0
        xTop, yTop, zBack,     // 1
        xBottom, yKnee, zBack, // 2
        xBottom, yKnee, zFront,// 3
        xBottom, yBottom, zBack,//4
        xBottom, yBottom, zFront//5
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]);
    }

    function rectPlateRoundHolesGeometry(width, depth, radius, centersX, segments = 64) {
      const w = width / 2;
      const d = depth / 2;
      const shape = new THREE.Shape([
        new THREE.Vector2(-w, -d),
        new THREE.Vector2(w, -d),
        new THREE.Vector2(w, d),
        new THREE.Vector2(-w, d)
      ]);

      centersX.forEach((centerX) => {
        const hole = new THREE.Path();
        for (let i = 0; i <= segments; i += 1) {
          const angle = Math.PI * 2 * (1 - i / segments);
          const x = centerX + Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          if (i === 0) {
            hole.moveTo(x, y);
          } else {
            hole.lineTo(x, y);
          }
        }
        shape.holes.push(hole);
      });

      const geometry = new THREE.ShapeGeometry(shape, 24);
      const position = geometry.getAttribute("position");
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i);
        const y = position.getY(i);
        position.setXYZ(i, x, 0, y);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      return geometry;
    }

    function rectPlateMixedHolesGeometry(
      width,
      depth,
      roundRadius,
      roundCentersX,
      rectWidth,
      rectHeight,
      rectCentersX,
      segments = 64
    ) {
      const w = width / 2;
      const d = depth / 2;
      const shape = new THREE.Shape([
        new THREE.Vector2(-w, -d),
        new THREE.Vector2(w, -d),
        new THREE.Vector2(w, d),
        new THREE.Vector2(-w, d)
      ]);

      roundCentersX.forEach((centerX) => {
        const hole = new THREE.Path();
        for (let i = 0; i <= segments; i += 1) {
          const angle = Math.PI * 2 * (1 - i / segments);
          const x = centerX + Math.cos(angle) * roundRadius;
          const y = Math.sin(angle) * roundRadius;
          if (i === 0) {
            hole.moveTo(x, y);
          } else {
            hole.lineTo(x, y);
          }
        }
        shape.holes.push(hole);
      });

      const rectHalfW = rectWidth / 2;
      const rectHalfH = rectHeight / 2;
      rectCentersX.forEach((centerX) => {
        const hole = new THREE.Path();
        hole.moveTo(centerX - rectHalfW, -rectHalfH);
        hole.lineTo(centerX - rectHalfW, rectHalfH);
        hole.lineTo(centerX + rectHalfW, rectHalfH);
        hole.lineTo(centerX + rectHalfW, -rectHalfH);
        hole.lineTo(centerX - rectHalfW, -rectHalfH);
        shape.holes.push(hole);
      });

      const geometry = new THREE.ShapeGeometry(shape, 24);
      const position = geometry.getAttribute("position");
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i);
        const y = position.getY(i);
        position.setXYZ(i, x, 0, y);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      return geometry;
    }

    function rectCapGeometry(width, height, z, direction, centerX = 0, centerY = 0) {
      const vertices = [
        centerX - width / 2, centerY - height / 2, z,
        centerX + width / 2, centerY - height / 2, z,
        centerX + width / 2, centerY + height / 2, z,
        centerX - width / 2, centerY + height / 2, z
      ];
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function horizontalRectCapGeometry(width, depth, y, direction, centerX = 0, centerZ = 0) {
      const vertices = [
        centerX - width / 2, y, centerZ - depth / 2,
        centerX + width / 2, y, centerZ - depth / 2,
        centerX + width / 2, y, centerZ + depth / 2,
        centerX - width / 2, y, centerZ + depth / 2
      ];
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function horizontalRectWallGeometry(width, height, z, centerX = 0, bottomY = -height) {
      const halfW = width / 2;
      const yTop = bottomY + height;
      const vertices = [
        centerX - halfW, bottomY, z,
        centerX + halfW, bottomY, z,
        centerX + halfW, yTop, z,
        centerX - halfW, yTop, z
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function verticalRectWallGeometry(depth, height, x, centerZ = 0, bottomY = -height) {
      const halfD = depth / 2;
      const yTop = bottomY + height;
      const vertices = [
        x, bottomY, centerZ - halfD,
        x, bottomY, centerZ + halfD,
        x, yTop, centerZ + halfD,
        x, yTop, centerZ - halfD
      ];
      return indexedGeometry(vertices, [0, 1, 2, 0, 2, 3]);
    }

    function rectPlateRectHoleGeometry(outerWidth, outerDepth, holeWidth, holeDepth, y = 0) {
      const ow = outerWidth / 2;
      const od = outerDepth / 2;
      const hw = holeWidth / 2;
      const hd = holeDepth / 2;
      const vertices = [
        -ow, y, -od,
         ow, y, -od,
         ow, y,  od,
        -ow, y,  od,
        -hw, y, -hd,
         hw, y, -hd,
         hw, y,  hd,
        -hw, y,  hd
      ];
      const indices = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      return indexedGeometry(vertices, indices);
    }

    function horizontalCirclePlateWithHoleGeometry(outerRadius, hole, y = 0, segments = 96) {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);

      const holePath = new THREE.Path();
      if (hole.type === "circle") {
        holePath.absarc(0, 0, hole.radius, 0, Math.PI * 2, true);
      } else {
        const hw = hole.width / 2;
        const hd = hole.depth / 2;
        holePath.moveTo(-hw, -hd);
        holePath.lineTo(-hw, hd);
        holePath.lineTo(hw, hd);
        holePath.lineTo(hw, -hd);
        holePath.lineTo(-hw, -hd);
      }
      shape.holes.push(holePath);

      const geometry = new THREE.ShapeGeometry(shape, segments);
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, y, 0);
      return geometry.toNonIndexed();
    }

    function roundSkewDuctGeometry(radius, lengthTop, lengthBottom, segments) {
      const vertices = [];
      const indices = [];
      const averageLength = (lengthTop + lengthBottom) / 2;
      const lengthDelta = (lengthTop - lengthBottom) / 2;
      const zStart = -averageLength / 2;

      for (let i = 0; i <= segments; i += 1) {
        const angle = (i / segments) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        const localLength = averageLength + lengthDelta * Math.sin(angle);

        vertices.push(x, y, zStart);
        vertices.push(x, y, zStart + localLength);
      }

      for (let i = 0; i < segments; i += 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, d, a, d, b);
      }

      return indexedGeometry(vertices, indices);
    }

    function rectRingCapGeometry(innerWidth, innerHeight, outerWidth, outerHeight, z, direction) {
      const vertices = [
        -outerWidth / 2, -outerHeight / 2, z,
         outerWidth / 2, -outerHeight / 2, z,
         outerWidth / 2,  outerHeight / 2, z,
        -outerWidth / 2,  outerHeight / 2, z,
        -innerWidth / 2, -innerHeight / 2, z,
         innerWidth / 2, -innerHeight / 2, z,
         innerWidth / 2,  innerHeight / 2, z,
        -innerWidth / 2,  innerHeight / 2, z
      ];
      const forward = [
        0, 1, 5, 0, 5, 4,
        1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6,
        3, 0, 4, 3, 4, 7
      ];
      const indices = direction > 0 ? forward : reverseTriangles(forward);
      return indexedGeometry(vertices, indices);
    }

    function roundTransitionGeometry(r1, r2, length, offsetX, offsetY, segments, includeCaps) {
      const vertices = [];
      const indices = [];
      const z1 = -length / 2;
      const z2 = length / 2;

      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        vertices.push(r1 * Math.cos(angle), r1 * Math.sin(angle), z1);
        vertices.push(offsetX + r2 * Math.cos(angle), offsetY + r2 * Math.sin(angle), z2);
      }

      for (let i = 0; i < segments; i += 1) {
        const next = (i + 1) % segments;
        const a = i * 2;
        const b = next * 2;
        const c = next * 2 + 1;
        const d = i * 2 + 1;
        indices.push(a, b, c, a, c, d);
      }

      const side = indexedGeometry(vertices, indices);
      let areaMm2 = geometryArea(side);
      const caps = [];

      if (includeCaps) {
        caps.push(circleCapGeometry(r1, z1, -1, segments));
        caps.push(circleCapGeometry(r2, z2, 1, segments, offsetX, offsetY));
        areaMm2 += Math.PI * r1 * r1 + Math.PI * r2 * r2;
      }

      return { side, caps, areaMm2 };
    }

    function roundElbowGeometry(radius, tubeRadius, theta, steps, radialSteps, includeCaps) {
      const vertices = [];
      const indices = [];

      for (let i = 0; i <= steps; i += 1) {
        const u = theta * i / steps;
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);
        const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
        const radial = new THREE.Vector3(cosU, 0, sinU);

        for (let j = 0; j < radialSteps; j += 1) {
          const v = Math.PI * 2 * j / radialSteps;
          const point = center.clone()
            .addScaledVector(radial, tubeRadius * Math.cos(v))
            .add(new THREE.Vector3(0, tubeRadius * Math.sin(v), 0));
          vertices.push(point.x, point.y, point.z);
        }
      }

      for (let i = 0; i < steps; i += 1) {
        for (let j = 0; j < radialSteps; j += 1) {
          const a = i * radialSteps + j;
          const b = i * radialSteps + (j + 1) % radialSteps;
          const c = (i + 1) * radialSteps + (j + 1) % radialSteps;
          const d = (i + 1) * radialSteps + j;
          indices.push(a, b, c, a, c, d);
        }
      }

      const caps = includeCaps ? [
        roundElbowCapGeometry(radius, tubeRadius, 0, radialSteps, -1),
        roundElbowCapGeometry(radius, tubeRadius, theta, radialSteps, 1)
      ] : [];

      return { side: indexedGeometry(vertices, indices), caps };
    }

    function roundSkewElbowGeometry(radius, tubeRadius, theta, steps, radialSteps, startSkewDeg, endSkewDeg) {
      const vertices = [];
      const indices = [];
      const startTan = Math.tan(degToRad(Math.max(0, Math.min(80, startSkewDeg))));
      const endTan = Math.tan(degToRad(Math.max(0, Math.min(80, endSkewDeg))));

      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const baseU = theta * t;

        for (let j = 0; j < radialSteps; j += 1) {
          const v = Math.PI * 2 * j / radialSteps;
          const cosV = Math.cos(v);
          const sinV = Math.sin(v);
          const startOffset = -cosV * tubeRadius * startTan * (1 - t);
          const endOffset = cosV * tubeRadius * endTan * t;
          const u = baseU + (startOffset + endOffset) / radius;
          const cosU = Math.cos(u);
          const sinU = Math.sin(u);
          const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
          const radial = new THREE.Vector3(cosU, 0, sinU);
          const point = center.clone()
            .addScaledVector(radial, tubeRadius * cosV)
            .add(new THREE.Vector3(0, tubeRadius * sinV, 0));
          vertices.push(point.x, point.y, point.z);
        }
      }

      for (let i = 0; i < steps; i += 1) {
        for (let j = 0; j < radialSteps; j += 1) {
          const a = i * radialSteps + j;
          const b = i * radialSteps + (j + 1) % radialSteps;
          const c = (i + 1) * radialSteps + (j + 1) % radialSteps;
          const d = (i + 1) * radialSteps + j;
          indices.push(a, b, c, a, c, d);
        }
      }

      return { side: indexedGeometry(vertices, indices), caps: [] };
    }

    function roundElbowCapGeometry(radius, tubeRadius, u, radialSteps, direction) {
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
      const radial = new THREE.Vector3(cosU, 0, sinU);
      const vertices = [center.x, center.y, center.z];
      const indices = [];

      for (let j = 0; j < radialSteps; j += 1) {
        const v = Math.PI * 2 * j / radialSteps;
        const point = center.clone()
          .addScaledVector(radial, tubeRadius * Math.cos(v))
          .add(new THREE.Vector3(0, tubeRadius * Math.sin(v), 0));
        vertices.push(point.x, point.y, point.z);
      }

      for (let j = 0; j < radialSteps; j += 1) {
        const a = 0;
        const b = 1 + j;
        const c = 1 + ((j + 1) % radialSteps);
        if (direction > 0) {
          indices.push(a, b, c);
        } else {
          indices.push(a, c, b);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function roundElbowRingCapGeometry(radius, innerTubeRadius, outerTubeRadius, u, radialSteps, direction) {
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
      const radial = new THREE.Vector3(cosU, 0, sinU);
      const vertices = [];
      const indices = [];

      for (let j = 0; j < radialSteps; j += 1) {
        const v = Math.PI * 2 * j / radialSteps;
        const cosV = Math.cos(v);
        const sinV = Math.sin(v);
        const outer = center.clone()
          .addScaledVector(radial, outerTubeRadius * cosV)
          .add(new THREE.Vector3(0, outerTubeRadius * sinV, 0));
        const inner = center.clone()
          .addScaledVector(radial, innerTubeRadius * cosV)
          .add(new THREE.Vector3(0, innerTubeRadius * sinV, 0));
        vertices.push(outer.x, outer.y, outer.z);
        vertices.push(inner.x, inner.y, inner.z);
      }

      for (let j = 0; j < radialSteps; j += 1) {
        const next = (j + 1) % radialSteps;
        const a = j * 2;
        const b = next * 2;
        const c = next * 2 + 1;
        const d = j * 2 + 1;
        if (direction > 0) {
          indices.push(a, b, c, a, c, d);
        } else {
          indices.push(a, c, b, a, d, c);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function rectElbowGeometry(width, height, radius, theta, steps, includeCaps) {
      const vertices = [];
      const indices = [];
      const corners = [
        [-width / 2, -height / 2],
        [ width / 2, -height / 2],
        [ width / 2,  height / 2],
        [-width / 2,  height / 2]
      ];

      for (let i = 0; i <= steps; i += 1) {
        const u = theta * i / steps;
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);
        const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
        const radial = new THREE.Vector3(cosU, 0, sinU);

        corners.forEach(([radialOffset, yOffset]) => {
          const point = center.clone()
            .addScaledVector(radial, radialOffset)
            .add(new THREE.Vector3(0, yOffset, 0));
          vertices.push(point.x, point.y, point.z);
        });
      }

      for (let i = 0; i < steps; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const a = i * 4 + j;
          const b = i * 4 + (j + 1) % 4;
          const c = (i + 1) * 4 + (j + 1) % 4;
          const d = (i + 1) * 4 + j;
          indices.push(a, b, c, a, c, d);
        }
      }

      const caps = includeCaps ? [
        rectElbowCapGeometry(width, height, radius, 0, -1),
        rectElbowCapGeometry(width, height, radius, theta, 1)
      ] : [];

      return { side: indexedGeometry(vertices, indices), caps };
    }

    function rectElbowUnifiedGeometry(width, depth, innerRadiusValue, theta, steps, includeCaps, inletExtension = 0, outletExtension = 0) {
      const vertices = [];
      const indices = [];
      const halfDepth = depth / 2;
      const innerRadius = Math.max(1, innerRadiusValue);
      const outerRadius = innerRadius + width;
      const safeSteps = Math.max(8, Math.floor(steps));
      const safeL = Math.max(0, inletExtension);
      const safeH = Math.max(0, outletExtension);
      const sections = [];
      const addSection = (innerX, innerY, outerX, outerY) => {
        const last = sections[sections.length - 1];
        if (
          last
          && Math.abs(last.innerX - innerX) < 1e-6
          && Math.abs(last.innerY - innerY) < 1e-6
          && Math.abs(last.outerX - outerX) < 1e-6
          && Math.abs(last.outerY - outerY) < 1e-6
        ) {
          return;
        }
        sections.push({ innerX, innerY, outerX, outerY });
      };

      for (let i = 0; i <= safeSteps; i += 1) {
        const u = theta * (1 - i / safeSteps);
        const cosU = Math.cos(u);
        const sinU = Math.sin(u);
        const innerX = innerRadius * cosU;
        const innerY = safeH + innerRadius * sinU;
        const outerX = outerRadius * cosU;
        const outerY = safeH + outerRadius * sinU;

        if (i === 0 && safeL > 0) {
          const backX = -Math.sin(theta) * safeL;
          const backY = Math.cos(theta) * safeL;
          addSection(innerX + backX, innerY + backY, outerX + backX, outerY + backY);
        }
        addSection(innerX, innerY, outerX, outerY);
        if (i === safeSteps && safeH > 0) {
          addSection(innerX, innerY - safeH, outerX, outerY - safeH);
        }
      }

      sections.forEach((section) => {
        vertices.push(
          section.innerX, section.innerY, -halfDepth,
          section.outerX, section.outerY, -halfDepth,
          section.outerX, section.outerY, halfDepth,
          section.innerX, section.innerY, halfDepth
        );
      });

      for (let i = 0; i < sections.length - 1; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const a = i * 4 + j;
          const b = i * 4 + (j + 1) % 4;
          const c = (i + 1) * 4 + (j + 1) % 4;
          const d = (i + 1) * 4 + j;
          indices.push(a, b, c, a, c, d);
        }
      }

      const first = sections[0];
      const last = sections[sections.length - 1];

      const caps = includeCaps ? [
        rectElbowUnifiedSectionCapGeometry(first, depth, -1),
        rectElbowUnifiedSectionCapGeometry(last, depth, 1)
      ] : [];

      return { side: indexedGeometry(vertices, indices), caps };
    }

    function rectElbowShelfGeometry(width, depth, h1, h2, theta, steps, includeCaps) {
      const halfDepth = depth / 2;
      const safeTheta = Math.min(Math.max(theta, degToRad(1)), degToRad(179));
      const safeSteps = Math.max(8, Math.floor(steps));
      const extIn = Math.max(0, h1);
      const extOut = Math.max(0, h2);
      const sections = [];
      const addSection = (innerX, innerY, outerX, outerY) => {
        const last = sections[sections.length - 1];
        if (
          last
          && Math.abs(last.innerX - innerX) < 1e-6
          && Math.abs(last.innerY - innerY) < 1e-6
          && Math.abs(last.outerX - outerX) < 1e-6
          && Math.abs(last.outerY - outerY) < 1e-6
        ) {
          return;
        }
        sections.push({ innerX, innerY, outerX, outerY });
      };

      if (extIn > 0) addSection(-extIn, 0, -extIn, width);
      addSection(0, 0, 0, width);

      for (let i = 1; i <= safeSteps; i += 1) {
        const phi = safeTheta * i / safeSteps;
        addSection(0, 0, width * Math.sin(phi), width * Math.cos(phi));
      }

      if (extOut > 0) {
        addSection(
          extOut * Math.cos(safeTheta),
          -extOut * Math.sin(safeTheta),
          width * Math.sin(safeTheta) + extOut * Math.cos(safeTheta),
          width * Math.cos(safeTheta) - extOut * Math.sin(safeTheta)
        );
      }

      // Keep the outlet bottom anchor fixed at (A, 0): the left side moves as angle changes.
      const end = sections[sections.length - 1];
      const shiftX = width - end.outerX;
      const shiftY = -end.outerY;
      sections.forEach((section) => {
        section.innerX += shiftX;
        section.outerX += shiftX;
        section.innerY += shiftY;
        section.outerY += shiftY;
      });

      // Mirror profile around fixed outlet axis so angle changes move the inlet side.
      sections.forEach((section) => {
        section.innerX = 2 * width - section.innerX;
        section.outerX = 2 * width - section.outerX;
      });

      const vertices = [];
      const indices = [];
      sections.forEach((section) => {
        vertices.push(
          section.innerX, section.innerY, halfDepth,
          section.outerX, section.outerY, halfDepth,
          section.outerX, section.outerY, -halfDepth,
          section.innerX, section.innerY, -halfDepth
        );
      });

      for (let i = 0; i < sections.length - 1; i += 1) {
        const curr = i * 4;
        const next = (i + 1) * 4;
        const P0 = curr + 0, P1 = curr + 1, P2 = curr + 2, P3 = curr + 3;
        const N0 = next + 0, N1 = next + 1, N2 = next + 2, N3 = next + 3;

        indices.push(P0, N0, P1, N0, N1, P1);
        indices.push(P3, P2, N3, N3, P2, N2);
        indices.push(P1, N1, P2, N1, N2, P2);

        const dx = sections[i + 1].innerX - sections[i].innerX;
        const dy = sections[i + 1].innerY - sections[i].innerY;
        if (dx * dx + dy * dy > 1e-8) {
          indices.push(P0, P3, N0, N0, P3, N3);
        }
      }

      const caps = includeCaps ? [
        rectElbowUnifiedSectionCapGeometry(sections[0], depth, -1),
        rectElbowUnifiedSectionCapGeometry(sections[sections.length - 1], depth, 1)
      ] : [];

      return { side: indexedGeometry(vertices, indices), caps };
    }

    function rectElbowShelfSideGeometry(outerPath, innerPath, z, reverseWinding) {
      const vertices = [];
      const indices = [];
      const outline = [
        ...innerPath,
        ...outerPath.slice().reverse()
      ];
      const triangles = THREE.ShapeUtils.triangulateShape(outline, []);
      outline.forEach((point) => vertices.push(point.x, point.y, z));
      triangles.forEach(([a, b, c]) => {
        if (reverseWinding) {
          indices.push(a, c, b);
        } else {
          indices.push(a, b, c);
        }
      });
      return indexedGeometry(vertices, indices);
    }

    function rectElbowRadiusBySketch(h1, h2, h, angleDeg) {
      const minH = Math.min(h1, h2);
      const base = minH - 30;
      const angleRad = angleDeg / 180 * Math.PI;
      if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(angleRad) || angleRad <= 0) {
        return NaN;
      }
      if (Math.abs(angleDeg - 90) < 1e-9) {
        return base;
      }
      if (angleDeg < 90) {
        const numerator = 2 * base * base - 2 * base * base * Math.cos((180 - angleDeg) / 180 * Math.PI);
        const denominator = 2 * Math.sin(angleDeg / 2 / 180 * Math.PI);
        if (numerator < 0 || Math.abs(denominator) < 1e-9) return NaN;
        return Math.sqrt(numerator) / denominator;
      }
      const denominator = Math.tan(angleDeg / 2 / 180 * Math.PI);
      if (Math.abs(denominator) < 1e-9) return NaN;
      return h1 - h / denominator;
    }



    function rectTubeAlongDirection(width, height, length, origin, direction) {
      const geometry = rectTubeGeometry(width, height, length);
      const axis = direction.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
      const matrix = new THREE.Matrix4().makeRotationFromQuaternion(quat);
      matrix.setPosition(origin.clone().addScaledVector(axis, length / 2));
      geometry.applyMatrix4(matrix);
      return geometry;
    }

    function rectElbowCapGeometry(width, height, radius, u, direction) {
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const center = new THREE.Vector3(radius * cosU, 0, radius * sinU);
      const radial = new THREE.Vector3(cosU, 0, sinU);
      const corners = [
        [-width / 2, -height / 2],
        [ width / 2, -height / 2],
        [ width / 2,  height / 2],
        [-width / 2,  height / 2]
      ];
      const vertices = [];
      corners.forEach(([radialOffset, yOffset]) => {
        const point = center.clone()
          .addScaledVector(radial, radialOffset)
          .add(new THREE.Vector3(0, yOffset, 0));
        vertices.push(point.x, point.y, point.z);
      });
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function rectElbowUnifiedCapGeometry(width, depth, radius, u, direction) {
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const halfDepth = depth / 2;
      const innerRadius = Math.max(1, radius - width / 2);
      const outerRadius = Math.max(innerRadius + 1, radius + width / 2);
      const vertices = [
        innerRadius * cosU, innerRadius * sinU, -halfDepth,
        outerRadius * cosU, outerRadius * sinU, -halfDepth,
        outerRadius * cosU, outerRadius * sinU, halfDepth,
        innerRadius * cosU, innerRadius * sinU, halfDepth
      ];
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function rectElbowUnifiedSectionCapGeometry(section, depth, direction) {
      const halfDepth = depth / 2;
      const vertices = [
        section.innerX, section.innerY, -halfDepth,
        section.outerX, section.outerY, -halfDepth,
        section.outerX, section.outerY, halfDepth,
        section.innerX, section.innerY, halfDepth
      ];
      const indices = direction > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      return indexedGeometry(vertices, indices);
    }

    function roundRectGeometry(radius, width, height, length, segments, includeCaps, offsetX = 0, offsetY = 0) {
      const vertices = [];
      const indices = [];
      const z1 = -length / 2;
      const z2 = length / 2;

      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        const circular = new THREE.Vector3(offsetX + radius * Math.cos(angle), offsetY + radius * Math.sin(angle), z1);
        const rectangular = rectanglePointByAngle(width, height, angle);
        vertices.push(circular.x, circular.y, circular.z);
        vertices.push(rectangular.x, rectangular.y, z2);
      }

      for (let i = 0; i < segments; i += 1) {
        const next = (i + 1) % segments;
        const a = i * 2;
        const b = next * 2;
        const c = next * 2 + 1;
        const d = i * 2 + 1;
        indices.push(a, b, c, a, c, d);
      }

      const side = indexedGeometry(vertices, indices);
      let areaMm2 = geometryArea(side);
      const caps = [];

      if (includeCaps) {
        const circleCap = circleCapGeometry(radius, z1, -1, segments, offsetX, offsetY);
        const rectCap = rectCapGeometry(width, height, z2, 1);
        caps.push(circleCap, rectCap);
        areaMm2 += Math.PI * radius * radius + width * height;
      }

      return { side, caps, areaMm2 };
    }

    function rectanglePointByAngle(width, height, angle) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const halfW = width / 2;
      const halfH = height / 2;
      const scaleX = Math.abs(cos) < 1e-8 ? Number.POSITIVE_INFINITY : halfW / Math.abs(cos);
      const scaleY = Math.abs(sin) < 1e-8 ? Number.POSITIVE_INFINITY : halfH / Math.abs(sin);
      const scale = Math.min(scaleX, scaleY);
      return new THREE.Vector2(cos * scale, sin * scale);
    }

    function circleCapGeometry(radius, z, direction, segments, centerX = 0, centerY = 0) {
      const vertices = [centerX, centerY, z];
      const indices = [];
      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        vertices.push(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle), z);
      }
      for (let i = 0; i < segments; i += 1) {
        const b = 1 + i;
        const c = 1 + ((i + 1) % segments);
        if (direction > 0) {
          indices.push(0, b, c);
        } else {
          indices.push(0, c, b);
        }
      }
      return indexedGeometry(vertices, indices);
    }

    function horizontalCircleCapGeometry(radius, y, centerX, centerZ, segments, direction) {
      const vertices = [centerX, y, centerZ];
      const indices = [];
      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        vertices.push(centerX + radius * Math.cos(angle), y, centerZ + radius * Math.sin(angle));
      }
      for (let i = 0; i < segments; i += 1) {
        const b = 1 + i;
        const c = 1 + ((i + 1) % segments);
        if (direction > 0) {
          indices.push(0, b, c);
        } else {
          indices.push(0, c, b);
        }
      }
      return indexedGeometry(vertices, indices);
    }

    function cylinderAlongDirection(radius, length, startCenter, direction, segments = 96) {
      const geometry = new THREE.CylinderGeometry(radius, radius, length, segments, 1, true);
      const normalized = direction.clone().normalize();
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalized));
      geometry.translate(
        startCenter.x + normalized.x * length / 2,
        startCenter.y + normalized.y * length / 2,
        startCenter.z + normalized.z * length / 2
      );
      return geometry;
    }

    function orientedCircleCapGeometry(radius, center, normal, segments) {
      const normalized = normal.clone().normalize();
      const reference = Math.abs(normalized.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const axisA = new THREE.Vector3().crossVectors(normalized, reference).normalize();
      const axisB = new THREE.Vector3().crossVectors(normalized, axisA).normalize();
      const vertices = [center.x, center.y, center.z];
      const indices = [];

      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        const point = center.clone()
          .addScaledVector(axisA, radius * Math.cos(angle))
          .addScaledVector(axisB, radius * Math.sin(angle));
        vertices.push(point.x, point.y, point.z);
      }

      for (let i = 0; i < segments; i += 1) {
        indices.push(0, 1 + i, 1 + ((i + 1) % segments));
      }

      return indexedGeometry(vertices, indices);
    }

    function ringCapGeometry(innerRadius, outerRadius, z, direction, segments) {
      const vertices = [];
      const indices = [];

      for (let i = 0; i < segments; i += 1) {
        const angle = Math.PI * 2 * i / segments;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        vertices.push(outerRadius * cos, outerRadius * sin, z);
        vertices.push(innerRadius * cos, innerRadius * sin, z);
      }

      for (let i = 0; i < segments; i += 1) {
        const next = (i + 1) % segments;
        const a = i * 2;
        const b = next * 2;
        const c = next * 2 + 1;
        const d = i * 2 + 1;
        if (direction > 0) {
          indices.push(a, b, c, a, c, d);
        } else {
          indices.push(a, c, b, a, d, c);
        }
      }

      return indexedGeometry(vertices, indices);
    }

    function reverseTriangles(indices) {
      const reversed = [];
      for (let i = 0; i < indices.length; i += 3) {
        reversed.push(indices[i], indices[i + 2], indices[i + 1]);
      }
      return reversed;
    }

    function indexedGeometry(vertices, indices) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }

    function geometryArea(geometry) {
      const position = geometry.getAttribute("position");
      const index = geometry.getIndex();
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      const ab = new THREE.Vector3();
      const ac = new THREE.Vector3();
      let area = 0;

      const triangleCount = index ? index.count : position.count;
      for (let i = 0; i < triangleCount; i += 3) {
        if (index) {
          a.fromBufferAttribute(position, index.getX(i));
          b.fromBufferAttribute(position, index.getX(i + 1));
          c.fromBufferAttribute(position, index.getX(i + 2));
        } else {
          a.fromBufferAttribute(position, i);
          b.fromBufferAttribute(position, i + 1);
          c.fromBufferAttribute(position, i + 2);
        }
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        area += ab.cross(ac).length() / 2;
      }

      return area;
    }

    function addEdges(group) {
      group.traverse((child) => {
        if (!child.isMesh) return;
        if (child.userData.skipEdges) return;
        const edgesGeometry = new THREE.EdgesGeometry(child.geometry, 24);
        const edges = new THREE.LineSegments(edgesGeometry, materialEdge);
        edges.visible = showEdges;
        edges.userData.isEdgeOverlay = true;
        child.add(edges);
      });
    }

    function setEdgesVisible(model, visible) {
      if (!model) return;
      model.traverse((child) => {
        if (child.userData.isEdgeOverlay) {
          child.visible = visible;
        }
      });
      showEdges = visible;
    }

    function centerGroup(group) {
      group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      group.position.sub(center);
      group.updateMatrixWorld(true);
    }

    function getModelSize(group) {
      group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(group);
      return box.getSize(new THREE.Vector3());
    }

  return {
    validate,
    buildProduct,
    setEdgesVisible,
    setShowEdges: (value) => { showEdges = Boolean(value); }
  };
}
