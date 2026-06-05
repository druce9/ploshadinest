import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildAngleDimension, buildDimensionLine, createDimensionHelpersLayer } from "./dimension-helpers.js";

export function createSceneRuntime(viewerEl) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f7f6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewerEl.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 250000);
  camera.position.set(1400, 1000, 1400);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;
  controls.minZoom = 0.08;
  controls.maxZoom = 6;

  const ambient = new THREE.HemisphereLight(0xffffff, 0xb9c1bd, 2.2);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(1600, 2600, 2100);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf4efe5, 1.2);
  fillLight.position.set(-1800, 900, -900);
  scene.add(fillLight);

  const grid = new THREE.GridHelper(1800, 18, 0xaab5b0, 0xd7ddda);
  grid.position.y = -2;
  scene.add(grid);

  const dimensionLayer = createDimensionHelpersLayer();
  const dimensionHelpers = dimensionLayer.group;
  scene.add(dimensionHelpers);
  let showDimensions = false;

  let currentModel = null;
  let currentMeta = null;
  let activeView = "iso";

  function setView(view) {
    activeView = view;
    fitCameraToModel();
  }

  function getCurrentModel() {
    return currentModel;
  }

  function setModel(group, meta = null) {
    clearModel();
    currentModel = group;
    currentMeta = meta;
    scene.add(currentModel);
    rebuildDimensionHelpers();
    fitCameraToModel();
  }

  function clearModel() {
    if (currentModel) {
      scene.remove(currentModel);
      disposeObject(currentModel);
    }
    clearDimensionHelpers();
    currentModel = null;
    currentMeta = null;
  }

  function disposeObject(object) {
    object.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
    });
  }

  function fitCameraToModel() {
    if (!currentModel) return;

    const box = new THREE.Box3().setFromObject(currentModel);
    if (showDimensions && dimensionHelpers.children.length) {
      box.expandByObject(dimensionHelpers);
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 100);
    const distance = maxDim * 2.2;

    if (activeView === "front") {
      camera.position.set(center.x + distance, center.y, center.z);
    } else if (activeView === "side") {
      camera.position.set(center.x, center.y, center.z + distance);
    } else if (activeView === "top") {
      camera.position.set(center.x, center.y + distance, center.z);
    } else {
      camera.position.set(center.x + distance, center.y + distance * 0.72, center.z + distance);
    }

    camera.up.set(0, 1, 0);
    camera.lookAt(center);
    controls.target.copy(center);
    controls.update();

    const aspect = viewerEl.clientWidth / Math.max(viewerEl.clientHeight, 1);
    let viewWidth = maxDim;
    let viewHeight = maxDim;
    let verticalShift = 0;
    if (activeView === "front") {
      viewWidth = Math.max(size.z, 100);
      viewHeight = Math.max(size.y, 100);
    } else if (activeView === "side") {
      viewWidth = Math.max(size.x, 100);
      viewHeight = Math.max(size.y, 100);
    } else if (activeView === "top") {
      viewWidth = Math.max(size.x, 100);
      viewHeight = Math.max(size.z, 100);
    } else {
      verticalShift = maxDim * 0.18;
    }
    const span = Math.max(viewHeight, viewWidth / aspect) * 1.5;
    camera.left = -span * aspect / 2;
    camera.right = span * aspect / 2;
    camera.top = span / 2 - verticalShift;
    camera.bottom = -span / 2 - verticalShift;
    camera.near = 0.1;
    camera.far = distance * 8;
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    updateGrid(maxDim);
  }

  function setDimensionsVisible(visible) {
    showDimensions = Boolean(visible);
    rebuildDimensionHelpers();
    fitCameraToModel();
  }

  function rebuildDimensionHelpers() {
    clearDimensionHelpers();
    if (!showDimensions || !currentModel) return;
    const topology = buildTopologyDimensions(currentMeta?.typeKey, currentMeta?.params);
    if (topology) {
      dimensionLayer.add(topology);
      return;
    }
    addFallbackParamDimensions(currentMeta?.paramDefs, currentMeta?.params);
  }

  function addFallbackParamDimensions(paramDefs, params) {
    const box = new THREE.Box3().setFromObject(currentModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const baseOffset = Math.max(38, maxDim * 0.075);
    const entries = buildParamDimensions(paramDefs, params);
    const laneCounts = { x: 0, y: 0, z: 0 };

    entries.filter((entry) => entry.kind === "linear").forEach((entry, index) => {
      const axis = inferDimensionAxis(entry, index);
      const lane = laneCounts[axis]++;
      const laneOffset = baseOffset * (1 + lane * 0.72);
      const value = Math.max(1, Math.abs(entry.value));
      let from;
      let to;
      let offset;

      if (axis === "x") {
        from = new THREE.Vector3(center.x - value / 2, box.min.y, box.max.z);
        to = new THREE.Vector3(center.x + value / 2, box.min.y, box.max.z);
        offset = new THREE.Vector3(0, -laneOffset, baseOffset * 0.3);
      } else if (axis === "y") {
        from = new THREE.Vector3(box.min.x, center.y - value / 2, box.max.z);
        to = new THREE.Vector3(box.min.x, center.y + value / 2, box.max.z);
        offset = new THREE.Vector3(-laneOffset, 0, baseOffset * 0.3);
      } else {
        from = new THREE.Vector3(box.max.x, box.min.y, center.z - value / 2);
        to = new THREE.Vector3(box.max.x, box.min.y, center.z + value / 2);
        offset = new THREE.Vector3(laneOffset, -baseOffset * 0.3, 0);
      }

      dimensionLayer.add(buildDimensionLine(
        `${entry.symbol} ${formatDimensionValue(entry.value)} мм`,
        from,
        to,
        offset,
        dimensionLayer.lineMaterial
      ));
    });

    entries.filter((entry) => entry.kind === "angle").forEach((entry, index) => {
      const radius = baseOffset * (1.1 + index * 0.65);
      const angle = THREE.MathUtils.degToRad(Math.max(1, Math.min(359, Math.abs(entry.value))));
      const arc = buildAngleDimension(
        `${entry.symbol} ${formatDimensionValue(entry.value)}°`,
        new THREE.Vector3(box.max.x + baseOffset * 0.5, box.max.y + baseOffset * 0.4, box.max.z + baseOffset * 0.3),
        0,
        angle,
        radius,
        dimensionLayer.lineMaterial
      );
      dimensionLayer.add(arc);
    });
  }

  function buildParamDimensions(paramDefs, params) {
    if (!params || !Array.isArray(paramDefs)) return [];
    const out = [];
    paramDefs.forEach((param) => {
      const value = Number(params[param.key]);
      if (!Number.isFinite(value)) return;
      const key = String(param.key || "");
      const unit = String(param.unit || "").toLowerCase();
      const isAngle = unit.includes("град") || /angle|угол/i.test(`${key} ${param.label}`);
      const isLinear = unit.includes("мм");
      if (!isLinear && !isAngle) return;
      out.push({
        key,
        label: String(param.label || key),
        symbol: dimensionSymbol(param.label, key),
        unit,
        value,
        kind: isAngle ? "angle" : "linear"
      });
    });
    return out.slice(0, 16);
  }

  function dimensionSymbol(label, key) {
    const tokens = String(label || "")
      .replace(/[/:,()]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const symbol = tokens.find((token) => (
      token.length <= 4
      && (/^[A-Za-zА-Яа-яЁё]\d{0,2}$/u.test(token) || /^[α-ωΑ-Ω]$/u.test(token))
    ));
    if (symbol) return symbol;
    if (/angle/i.test(key)) return "угол";
    return tokens.slice(0, 2).join(" ") || key;
  }

  function inferDimensionAxis(entry, index) {
    const source = `${entry.key} ${entry.label}`.toLowerCase();
    if (/depth|ширин|widthb|offsetb|offsetz|смещение.*гориз/i.test(source)) return "z";
    if (/height|высот|offsety|смещение.*вертик/i.test(source)) return "y";
    if (/length|длин|straight|offsetx|полк|участ/i.test(source)) return "x";
    if (/diameter|диаметр|radius|радиус/i.test(source)) return "y";
    return ["x", "y", "z"][index % 3];
  }

  function formatDimensionValue(value) {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }

  function localPointFactory(min, max) {
    const center = min.clone().add(max).multiplyScalar(0.5);
    return (x, y, z) => new THREE.Vector3(x, y, z).sub(center);
  }

  function expandExtents(extents, min, max) {
    extents.min.min(min);
    extents.max.max(max);
  }

  function buildTopologyDimensions(typeKey, params) {
    if (!params) return null;
    if (typeKey === "adapterRectParametric") return buildAdapterRectTopologyDimensions(params);
    if (typeKey === "roundDuct") return buildRoundDuctTopologyDimensions(params);
    if (typeKey === "roundSkewDuct") return buildRoundSkewDuctTopologyDimensions(params);
    if (typeKey === "rectDuct") return buildRectDuctTopologyDimensions(params);
    if (typeKey === "rectLDuct") return buildRectLDuctTopologyDimensions(params);
    if (typeKey === "rectDuctTakeoffParametric") return buildRectDuctTakeoffTopologyDimensions(params);
    if (typeKey === "rectSkewDuct") return buildRectSkewDuctTopologyDimensions(params);
    if (typeKey === "roundOffsetAssembly") return buildRoundOffsetAssemblyTopologyDimensions(params);
    if (typeKey === "rectOffsetAssembly") return buildRectOffsetAssemblyTopologyDimensions(params);
    if (typeKey === "roundElbow" || typeKey === "roundSkewElbow") {
      return buildRoundElbowTopologyDimensions(params);
    }
    return null;
  }



  function buildRectOffsetAssemblyTopologyDimensions(params) {
    const a = Number(params.heightA);
    const b = Number(params.widthB);
    const t = Number(params.offsetT);
    const l = Number(params.length);
    const h = Math.min(Math.max(0, Number(params.straightH) || 0), l * 0.45);
    const h1 = Math.min(Math.max(0, Number(params.straightH1) || 0), l * 0.45);
    if (![a, b, t, l].every(Number.isFinite)) return null;

    const centerShift = new THREE.Vector3(l / 2, 0, -t / 2);
    const local = (x, y, z) => new THREE.Vector3(x, y, z).sub(centerShift);
    const topLeft = a / 2;
    const bottomLeft = -a / 2;
    const topRight = -t + a / 2;
    const bottomRight = -t - a / 2;
    const offset = Math.max(40, Math.max(a, b, l) * 0.12);
    const yDim = -b / 2 - offset;
    const yShort = yDim + offset * 0.45;
    const minBottom = Math.min(bottomLeft, bottomRight);
    const group = new THREE.Group();

    group.add(buildDimensionLine(
      `A ${Math.round(a)} мм`,
      local(0, 0, bottomLeft),
      local(0, 0, topLeft),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `B ${Math.round(b)} мм`,
      local(0, -b / 2, topLeft),
      local(0, b / 2, topLeft),
      new THREE.Vector3(-offset * 1.8, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `t ${Math.round(t)} мм`,
      local(l, 0, 0),
      local(l, 0, -t),
      new THREE.Vector3(offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(l)} мм`,
      local(0, yDim, minBottom),
      local(l, yDim, minBottom),
      new THREE.Vector3(0, 0, -offset * 0.65),
      dimensionLayer.lineMaterial
    ));
    if (h > 0) {
      group.add(buildDimensionLine(
        `H ${Math.round(h)} мм`,
        local(0, yShort, topLeft),
        local(h, yShort, topLeft),
        new THREE.Vector3(0, 0, offset * 0.55),
        dimensionLayer.lineMaterial
      ));
      group.add(buildDimensionLine(
        `H ${Math.round(h)} мм`,
        local(l - h, yShort, bottomRight),
        local(l, yShort, bottomRight),
        new THREE.Vector3(0, 0, -offset * 0.55),
        dimensionLayer.lineMaterial
      ));
    }
    if (h1 > 0) {
      group.add(buildDimensionLine(
        `H1 ${Math.round(h1)} мм`,
        local(0, yShort, bottomLeft),
        local(h1, yShort, bottomLeft),
        new THREE.Vector3(0, 0, -offset * 0.55),
        dimensionLayer.lineMaterial
      ));
      group.add(buildDimensionLine(
        `H1 ${Math.round(h1)} мм`,
        local(l - h1, yShort, topRight),
        local(l, yShort, topRight),
        new THREE.Vector3(0, 0, offset * 0.55),
        dimensionLayer.lineMaterial
      ));
    }
    return group;
  }

  function buildRoundOffsetAssemblyTopologyDimensions(params) {
    const d = Number(params.diameter);
    const t = Math.max(0, Number(params.offsetT) || 0);
    const a = Math.max(0, Number(params.straightA) || 0);
    const h = Math.max(0, Number(params.straightH) || 0);
    const l = Number(params.length);
    const h1 = Math.max(0, Number(params.straightH1) || 0);
    if (![d, t, l].every(Number.isFinite)) return null;

    const radius = d / 2;
    const leftEnd = -h - a;
    const rightEnd = l + h1 + a;
    const centerShift = new THREE.Vector3((leftEnd + rightEnd) / 2, 0, -t / 2);
    const local = (x, y, z) => new THREE.Vector3(x, y, z).sub(centerShift);
    const offset = Math.max(40, Math.max(d, l) * 0.12);
    const group = new THREE.Group();

    group.add(buildDimensionLine(
      `D ${Math.round(d)} мм`,
      local(leftEnd, -radius, 0),
      local(leftEnd, radius, 0),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `t ${Math.round(t)} мм`,
      local(rightEnd, 0, 0),
      local(rightEnd, 0, -t),
      new THREE.Vector3(offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(l)} мм`,
      local(0, -radius, -radius),
      local(l, -radius, -radius),
      new THREE.Vector3(0, -offset, -offset * 0.45),
      dimensionLayer.lineMaterial
    ));
    if (a > 0) {
      group.add(buildDimensionLine(
        `A ${Math.round(a)} мм`,
        local(leftEnd, radius, 0),
        local(-h, radius, 0),
        new THREE.Vector3(0, offset, offset * 0.45),
        dimensionLayer.lineMaterial
      ));
    }
    if (h > 0) {
      group.add(buildDimensionLine(
        `H ${Math.round(h)} мм`,
        local(-h, radius, 0),
        local(0, radius, 0),
        new THREE.Vector3(0, offset * 1.7, offset * 0.45),
        dimensionLayer.lineMaterial
      ));
    }
    if (h1 > 0) {
      group.add(buildDimensionLine(
        `H1 ${Math.round(h1)} мм`,
        local(l, radius, -t),
        local(l + h1, radius, -t),
        new THREE.Vector3(0, offset, offset * 0.45),
        dimensionLayer.lineMaterial
      ));
    }
    return group;
  }

  function buildRoundDuctTopologyDimensions(params) {
    const d = Number(params.diameter);
    const l = Number(params.length);
    if (!Number.isFinite(d) || !Number.isFinite(l)) return null;
    const r = d / 2;
    const offset = Math.max(40, d * 0.35);
    const group = new THREE.Group();
    group.add(buildDimensionLine(
      `D ${Math.round(d)} мм`,
      new THREE.Vector3(0, -r, -l / 2),
      new THREE.Vector3(0, r, -l / 2),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(l)} мм`,
      new THREE.Vector3(0, -r, -l / 2),
      new THREE.Vector3(0, -r, l / 2),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    return group;
  }

  function buildRoundSkewDuctTopologyDimensions(params) {
    const d = Number(params.diameter);
    const topLen = Number(params.lengthTop);
    const bottomLen = Number(params.lengthBottom);
    if (!Number.isFinite(d) || !Number.isFinite(topLen) || !Number.isFinite(bottomLen)) return null;
    const r = d / 2;
    const avgLen = (topLen + bottomLen) / 2;
    const offset = Math.max(40, d * 0.35);
    const group = new THREE.Group();
    group.add(buildDimensionLine(
      `D ${Math.round(d)} мм`,
      new THREE.Vector3(0, -r, -avgLen / 2),
      new THREE.Vector3(0, r, -avgLen / 2),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `H ${Math.round(topLen)} мм`,
      new THREE.Vector3(0, r, -topLen / 2),
      new THREE.Vector3(0, r, topLen / 2),
      new THREE.Vector3(0, offset * 0.9, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(bottomLen)} мм`,
      new THREE.Vector3(0, -r, -bottomLen / 2),
      new THREE.Vector3(0, -r, bottomLen / 2),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    return group;
  }

  function buildRectDuctTopologyDimensions(params) {
    const a = Number(params.width);
    const b = Number(params.height);
    const l = Number(params.length);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(l)) return null;
    return buildRectPrismDimensions(a, b, l, { aLabel: "A", bLabel: "B", lLabel: "L" });
  }

  function buildRectLDuctTopologyDimensions(params) {
    const a = Number(params.widthA);
    const b = Number(params.heightB);
    const l = Number(params.lengthL);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(l)) return null;
    return buildRectPrismDimensions(a, b, l, { aLabel: "A", bLabel: "B", lLabel: "L" });
  }

  function buildRectSkewDuctTopologyDimensions(params) {
    const a = Number(params.heightA);
    const b = Number(params.widthB);
    const topLen = Number(params.lengthTopH);
    const bottomLen = Number(params.lengthBottomL);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(topLen) || !Number.isFinite(bottomLen)) return null;
    const avgLen = (topLen + bottomLen) / 2;
    const group = buildRectPrismDimensions(b, a, avgLen, { aLabel: "B", bLabel: "A", lLabel: "Lср" });
    const offset = Math.max(40, Math.max(a, b) * 0.3);
    group.add(buildDimensionLine(
      `H ${Math.round(topLen)} мм`,
      new THREE.Vector3(0, a / 2, -topLen / 2),
      new THREE.Vector3(0, a / 2, topLen / 2),
      new THREE.Vector3(0, offset, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(bottomLen)} мм`,
      new THREE.Vector3(0, -a / 2, -bottomLen / 2),
      new THREE.Vector3(0, -a / 2, bottomLen / 2),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    return group;
  }

  function buildAdapterRectTopologyDimensions(params) {
    const a = Number(params.width);
    const b = Number(params.depth);
    const h = Number(params.height);
    const count = Math.max(1, Math.round(Number(params.portCount) || 1));
    const d = Number(params.portDiameter);
    const l = Number(params.portLength);
    const spacing = Number(params.spacing);
    const side = Math.max(1, Math.min(2, Math.round(Number(params.portSide) || 1)));
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(h) || !Number.isFinite(d) || !Number.isFinite(l)) return null;
    const radius = d / 2;
    const safeSpacing = Number.isFinite(spacing) ? spacing : 0;
    const portCenters = Array.from({ length: count }, (_, i) => ({
      x: Number(params.offsetX || 0) + (i - (count - 1) / 2) * safeSpacing,
      s: Number(params.offsetY || 0)
    }));
    const extents = {
      min: new THREE.Vector3(-a / 2, -h / 2, -b / 2),
      max: new THREE.Vector3(a / 2, h / 2, b / 2)
    };
    portCenters.forEach((center) => {
      if (side === 1) {
        expandExtents(
          extents,
          new THREE.Vector3(center.x - radius, h / 2, center.s - radius),
          new THREE.Vector3(center.x + radius, h / 2 + l, center.s + radius)
        );
      } else {
        expandExtents(
          extents,
          new THREE.Vector3(center.x - radius, center.s - radius, b / 2),
          new THREE.Vector3(center.x + radius, center.s + radius, b / 2 + l)
        );
      }
    });

    const local = localPointFactory(extents.min, extents.max);
    const offset = Math.max(40, Math.max(a, b, h) * 0.2);
    const group = new THREE.Group();

    group.add(buildDimensionLine(
      `A ${Math.round(a)} мм`,
      local(-a / 2, -h / 2, -b / 2),
      local(a / 2, -h / 2, -b / 2),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `H ${Math.round(h)} мм`,
      local(-a / 2, -h / 2, -b / 2),
      local(-a / 2, h / 2, -b / 2),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `B ${Math.round(b)} мм`,
      local(a / 2, -h / 2, -b / 2),
      local(a / 2, -h / 2, b / 2),
      new THREE.Vector3(offset, 0, 0),
      dimensionLayer.lineMaterial
    ));

    if (side === 1) {
      const firstPort = portCenters[0] ?? { x: 0, s: 0 };
      group.add(buildDimensionLine(
        `D ${Math.round(d)} мм`,
        local(firstPort.x, h / 2 + l, firstPort.s - radius),
        local(firstPort.x, h / 2 + l, firstPort.s + radius),
        new THREE.Vector3(offset * 0.45, 0, 0),
        dimensionLayer.lineMaterial
      ));
      group.add(buildDimensionLine(
        `L ${Math.round(l)} мм`,
        local(firstPort.x, h / 2, firstPort.s),
        local(firstPort.x, h / 2 + l, firstPort.s),
        new THREE.Vector3(offset * 0.7, 0, 0),
        dimensionLayer.lineMaterial
      ));
    } else {
      const firstPort = portCenters[0] ?? { x: 0, s: 0 };
      group.add(buildDimensionLine(
        `D ${Math.round(d)} мм`,
        local(firstPort.x - radius, firstPort.s, b / 2 + l),
        local(firstPort.x + radius, firstPort.s, b / 2 + l),
        new THREE.Vector3(0, offset * 0.4, 0),
        dimensionLayer.lineMaterial
      ));
      group.add(buildDimensionLine(
        `L ${Math.round(l)} мм`,
        local(firstPort.x, firstPort.s, b / 2),
        local(firstPort.x, firstPort.s, b / 2 + l),
        new THREE.Vector3(0, offset * 0.75, 0),
        dimensionLayer.lineMaterial
      ));
    }
    if (count > 1 && Number.isFinite(spacing)) {
      group.add(buildDimensionLine(
        `шаг ${Math.round(spacing)} мм`,
        local(-spacing / 2, side === 1 ? h / 2 + l : 0, side === 1 ? 0 : b / 2 + l),
        local(spacing / 2, side === 1 ? h / 2 + l : 0, side === 1 ? 0 : b / 2 + l),
        new THREE.Vector3(0, offset * 0.5, 0),
        dimensionLayer.lineMaterial
      ));
    }
    return group;
  }

  function buildRectDuctTakeoffTopologyDimensions(params) {
    const a = Number(params.mainHeightA);
    const b = Number(params.mainWidthB);
    const l = Number(params.mainLengthL);
    const h = Number(params.takeoffHeightH);
    const shape = Math.max(1, Math.min(2, Math.round(Number(params.takeoffShape) || 1)));
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(l) || !Number.isFinite(h)) return null;
    const takeoffWidthOnB = shape === 1 ? Number(params.roundDiameterD) : Number(params.rectHeightB1);
    const takeoffLengthOnL = shape === 1 ? Number(params.roundDiameterD) : Number(params.rectWidthA1);
    const x = -b / 2 + Number(params.offsetB2 || 0) + takeoffWidthOnB / 2;
    const z = l / 2 - Number(params.offsetA2 || 0) - takeoffLengthOnL / 2;
    const extents = {
      min: new THREE.Vector3(-b / 2, -a / 2, -l / 2),
      max: new THREE.Vector3(b / 2, a / 2, l / 2)
    };
    if (Number.isFinite(takeoffWidthOnB) && Number.isFinite(takeoffLengthOnL)) {
      expandExtents(
        extents,
        new THREE.Vector3(x - takeoffWidthOnB / 2, a / 2, z - takeoffLengthOnL / 2),
        new THREE.Vector3(x + takeoffWidthOnB / 2, a / 2 + h, z + takeoffLengthOnL / 2)
      );
    }
    const local = localPointFactory(extents.min, extents.max);
    const offset = Math.max(40, Math.max(a, b, l) * 0.18);
    const group = new THREE.Group();

    group.add(buildDimensionLine(
      `B ${Math.round(b)} мм`,
      local(-b / 2, -a / 2, -l / 2),
      local(b / 2, -a / 2, -l / 2),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `A ${Math.round(a)} мм`,
      local(-b / 2, -a / 2, -l / 2),
      local(-b / 2, a / 2, -l / 2),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `L ${Math.round(l)} мм`,
      local(b / 2, -a / 2, -l / 2),
      local(b / 2, -a / 2, l / 2),
      new THREE.Vector3(offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `H ${Math.round(h)} мм`,
      local(x, a / 2, z),
      local(x, a / 2 + h, z),
      new THREE.Vector3(offset * 0.4, 0, 0),
      dimensionLayer.lineMaterial
    ));
    if (shape === 1) {
      const d = Number(params.roundDiameterD);
      if (Number.isFinite(d)) {
        const r = d / 2;
        group.add(buildDimensionLine(
          `D ${Math.round(d)} мм`,
          local(x - r, a / 2 + h, z),
          local(x + r, a / 2 + h, z),
          new THREE.Vector3(0, offset * 0.4, 0),
          dimensionLayer.lineMaterial
        ));
      }
    } else {
      const a1 = Number(params.rectWidthA1);
      const b1 = Number(params.rectHeightB1);
      if (Number.isFinite(a1) && Number.isFinite(b1)) {
        group.add(buildDimensionLine(
          `A1 ${Math.round(a1)} мм`,
          local(x, a / 2 + h, z - a1 / 2),
          local(x, a / 2 + h, z + a1 / 2),
          new THREE.Vector3(offset * 0.45, 0, 0),
          dimensionLayer.lineMaterial
        ));
        group.add(buildDimensionLine(
          `B1 ${Math.round(b1)} мм`,
          local(x - b1 / 2, a / 2 + h, z),
          local(x + b1 / 2, a / 2 + h, z),
          new THREE.Vector3(0, offset * 0.4, 0),
          dimensionLayer.lineMaterial
        ));
      }
    }
    const a2 = Number(params.offsetA2);
    const b2 = Number(params.offsetB2);
    if (Number.isFinite(a2)) {
      group.add(buildDimensionLine(
        `A2 ${Math.round(a2)} мм`,
        local(b / 2, a / 2 + 2, l / 2),
        local(b / 2, a / 2 + 2, l / 2 - a2),
        new THREE.Vector3(offset * 0.35, 0, 0),
        dimensionLayer.lineMaterial
      ));
    }
    if (Number.isFinite(b2)) {
      group.add(buildDimensionLine(
        `B2 ${Math.round(b2)} мм`,
        local(-b / 2, a / 2 + 2, l / 2),
        local(-b / 2 + b2, a / 2 + 2, l / 2),
        new THREE.Vector3(0, 0, offset * 0.35),
        dimensionLayer.lineMaterial
      ));
    }
    return group;
  }

  function buildRectPrismDimensions(widthX, heightY, lengthZ, labels) {
    const group = new THREE.Group();
    const x = widthX / 2;
    const y = heightY / 2;
    const z = lengthZ / 2;
    const offset = Math.max(40, Math.max(widthX, heightY, lengthZ) * 0.18);
    group.add(buildDimensionLine(
      `${labels.aLabel} ${Math.round(widthX)} мм`,
      new THREE.Vector3(-x, -y, -z),
      new THREE.Vector3(x, -y, -z),
      new THREE.Vector3(0, -offset, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `${labels.bLabel} ${Math.round(heightY)} мм`,
      new THREE.Vector3(-x, -y, -z),
      new THREE.Vector3(-x, y, -z),
      new THREE.Vector3(-offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    group.add(buildDimensionLine(
      `${labels.lLabel} ${Math.round(lengthZ)} мм`,
      new THREE.Vector3(x, -y, -z),
      new THREE.Vector3(x, -y, z),
      new THREE.Vector3(offset, 0, 0),
      dimensionLayer.lineMaterial
    ));
    return group;
  }

  function buildRoundElbowTopologyDimensions(params) {
    const diameter = Number(params.diameter);
    const radius = Number(params.radius);
    const angleDeg = Number(params.angle);
    const straightA = Math.max(0, Number(params.straightA) || 0);
    const straightA1 = Math.max(0, Number(params.straightA1) || 0);
    if (!Number.isFinite(diameter) || !Number.isFinite(radius) || !Number.isFinite(angleDeg)) return null;

    const tubeRadius = diameter / 2;
    const theta = -angleDeg * Math.PI / 180;
    const startCenter = new THREE.Vector3(radius, 0, 0);
    const startDirection = new THREE.Vector3(0, 0, -1);
    const endCenter = new THREE.Vector3(radius * Math.cos(theta), 0, radius * Math.sin(theta));
    const endDirection = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));
    const startRadial = new THREE.Vector3(1, 0, 0);
    const endRadial = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));

    const cloud = [];
    const pushRingExtents = (center, radial) => {
      cloud.push(center.clone().addScaledVector(radial, tubeRadius));
      cloud.push(center.clone().addScaledVector(radial, -tubeRadius));
      cloud.push(center.clone().add(new THREE.Vector3(0, tubeRadius, 0)));
      cloud.push(center.clone().add(new THREE.Vector3(0, -tubeRadius, 0)));
    };

    for (let i = 0; i <= 64; i += 1) {
      const u = theta * (i / 64);
      const c = new THREE.Vector3(radius * Math.cos(u), 0, radius * Math.sin(u));
      const radial = new THREE.Vector3(Math.cos(u), 0, Math.sin(u));
      pushRingExtents(c, radial);
    }
    if (straightA > 0) {
      pushRingExtents(startCenter, startRadial);
      pushRingExtents(startCenter.clone().addScaledVector(startDirection, straightA), startRadial);
    }
    if (straightA1 > 0) {
      pushRingExtents(endCenter, endRadial);
      pushRingExtents(endCenter.clone().addScaledVector(endDirection, straightA1), endRadial);
    }

    const box = new THREE.Box3().setFromPoints(cloud);
    const modelCenter = box.getCenter(new THREE.Vector3());
    const local = (point) => point.clone().sub(modelCenter);

    const group = new THREE.Group();
    const baseOffset = Math.max(40, diameter * 0.3);
    const localStartCenter = local(startCenter);
    const localEndCenter = local(endCenter);
    const localArcCenter = local(new THREE.Vector3(0, 0, 0));
    const startMouthCenter = local(startCenter.clone().addScaledVector(startDirection, straightA));
    const endMouthCenter = local(endCenter.clone().addScaledVector(endDirection, straightA1));

    group.add(buildDimensionLine(
      `D ${Math.round(diameter)} мм`,
      startMouthCenter.clone().add(new THREE.Vector3(0, -tubeRadius, 0)),
      startMouthCenter.clone().add(new THREE.Vector3(0, tubeRadius, 0)),
      startRadial.clone().multiplyScalar(-baseOffset),
      dimensionLayer.lineMaterial
    ));

    group.add(buildDimensionLine(
      `R ${Math.round(radius)} мм`,
      localArcCenter,
      localStartCenter,
      new THREE.Vector3(0, -baseOffset * 0.9, 0),
      dimensionLayer.lineMaterial
    ));

    if (straightA > 0) {
      group.add(buildDimensionLine(
        `A ${Math.round(straightA)} мм`,
        localStartCenter,
        startMouthCenter,
        new THREE.Vector3(-baseOffset * 0.7, -baseOffset * 0.35, 0),
        dimensionLayer.lineMaterial
      ));
    }

    if (straightA1 > 0) {
      group.add(buildDimensionLine(
        `A1 ${Math.round(straightA1)} мм`,
        localEndCenter,
        endMouthCenter,
        new THREE.Vector3(baseOffset * 0.6, -baseOffset * 0.2, 0),
        dimensionLayer.lineMaterial
      ));
    }

    const angleRadius = Math.max(radius * 0.62, diameter * 0.9);
    const arcPoints = [];
    const arcSteps = 40;
    for (let i = 0; i <= arcSteps; i += 1) {
      const a = theta * (i / arcSteps);
      arcPoints.push(localArcCenter.clone().add(new THREE.Vector3(
        Math.cos(a) * angleRadius,
        -baseOffset * 0.15,
        Math.sin(a) * angleRadius
      )));
    }

    const arcGeometry = new THREE.BufferGeometry().setFromPoints(arcPoints);
    group.add(new THREE.Line(arcGeometry, dimensionLayer.lineMaterial));

    const mid = arcPoints[Math.floor(arcPoints.length / 2)];
    group.add(buildDimensionLine(
      `угол ${Math.round(angleDeg)}°`,
      mid,
      mid.clone().add(new THREE.Vector3(baseOffset * 0.35, 0, baseOffset * 0.35)),
      new THREE.Vector3(0, 0, 0),
      dimensionLayer.lineMaterial
    ));

    return group;
  }

  function clearDimensionHelpers() {
    dimensionLayer.clear();
  }

  function updateGrid(maxDim) {
    const size = Math.ceil(maxDim * 1.8 / 100) * 100;
    const divisions = Math.max(8, Math.min(36, Math.round(size / 100)));
    grid.geometry.dispose();
    const replacement = new THREE.GridHelper(size, divisions, 0xaab5b0, 0xd7ddda);
    grid.geometry = replacement.geometry;
    replacement.material.dispose();
  }

  function resize() {
    const rect = viewerEl.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(320, Math.floor(rect.height));
    renderer.setSize(width, height, false);
    fitCameraToModel();
  }

  function renderFrame() {
    controls.update();
    renderer.render(scene, camera);
  }

  function startAnimation() {
    function tick() {
      requestAnimationFrame(tick);
      renderFrame();
    }
    tick();
  }

  return {
    setView,
    getCurrentModel,
    setModel,
    clearModel,
    setDimensionsVisible,
    fitCameraToModel,
    resize,
    renderFrame,
    startAnimation
  };
}
