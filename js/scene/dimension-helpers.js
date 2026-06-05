import * as THREE from "three";

const DEFAULT_LINE_COLOR = 0x1f5f52;

function makeTextSprite(text, position, scale = 120) {
  const canvas = document.createElement("canvas");
  const measureContext = canvas.getContext("2d");
  measureContext.font = "24px Arial";
  const measuredWidth = Math.ceil(measureContext.measureText(text).width);
  canvas.width = Math.max(160, measuredWidth + 28);
  canvas.height = 52;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(244,247,246,0.9)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1b3831";
  ctx.font = "24px Arial";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 14, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  const width = scale * Math.max(1, canvas.width / 256);
  sprite.scale.set(width, width * canvas.height / canvas.width, 1);
  sprite.position.copy(position);
  sprite.renderOrder = 1000;
  return sprite;
}

function createLine(points, material) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
  line.renderOrder = 999;
  return line;
}

function makeArrow(position, direction, size, color) {
  const geometry = new THREE.ConeGeometry(size * 0.35, size, 10);
  const material = new THREE.MeshBasicMaterial({
    color,
    depthTest: false,
    depthWrite: false
  });
  const arrow = new THREE.Mesh(geometry, material);
  arrow.position.copy(position);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  arrow.renderOrder = 1000;
  return arrow;
}

export function buildDimensionLine(label, from, to, offset = new THREE.Vector3(), material = null, labelOffset = null) {
  const lineMaterial = material ?? new THREE.LineBasicMaterial({
    color: DEFAULT_LINE_COLOR,
    depthTest: false,
    depthWrite: false
  });
  const group = new THREE.Group();
  const a = from.clone().add(offset);
  const b = to.clone().add(offset);
  const direction = b.clone().sub(a);
  const length = direction.length();

  if (offset.lengthSq() > 1e-8) {
    group.add(createLine([from, a], lineMaterial));
    group.add(createLine([to, b], lineMaterial));
  }
  group.add(createLine([a, b], lineMaterial));
  if (length > 1e-6) {
    direction.normalize();
    const arrowSize = THREE.MathUtils.clamp(length * 0.055, 7, 24);
    const color = lineMaterial.color?.getHex?.() ?? DEFAULT_LINE_COLOR;
    group.add(makeArrow(a, direction, arrowSize, color));
    group.add(makeArrow(b, direction.clone().negate(), arrowSize, color));
  }
  const labelDistance = labelOffset ?? Math.max(8, Math.min(24, length * 0.04));
  const labelDirection = offset.clone();
  if (length > 1e-6 && labelDirection.lengthSq() > 1e-8) {
    labelDirection.projectOnPlane(direction);
  }
  if (labelDirection.lengthSq() <= 1e-8) {
    labelDirection.set(0, 1, 0);
  }
  group.add(makeTextSprite(
    label,
    a.clone().add(b).multiplyScalar(0.5).add(labelDirection.normalize().multiplyScalar(labelDistance))
  ));
  return group;
}

export function buildRadiusDimension(label, center, radius, startAngle, endAngle, material = null) {
  const lineMaterial = material ?? new THREE.LineBasicMaterial({ color: DEFAULT_LINE_COLOR });
  const group = new THREE.Group();
  const steps = 20;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = startAngle + (endAngle - startAngle) * t;
    points.push(new THREE.Vector3(center.x + radius * Math.cos(a), center.y + radius * Math.sin(a), center.z));
  }
  group.add(createLine(points, lineMaterial));
  const start = points[0];
  const end = points[points.length - 1];
  group.add(createLine([center.clone(), start.clone()], lineMaterial));
  group.add(createLine([center.clone(), end.clone()], lineMaterial));
  group.add(makeTextSprite(label, points[Math.floor(points.length / 2)].clone()));
  return group;
}

export function buildAngleDimension(label, center, fromAngle, toAngle, radius = 100, material = null) {
  return buildRadiusDimension(label, center, radius, fromAngle, toAngle, material);
}

export function buildDimensionsFromBoundingBox(object, options = {}) {
  const group = new THREE.Group();
  const lineMaterial = options.lineMaterial ?? new THREE.LineBasicMaterial({ color: DEFAULT_LINE_COLOR });
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const min = box.min.clone();
  const max = box.max.clone();
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const offset = Math.max(30, maxDim * 0.06);

  group.add(buildDimensionLine(
    `W ${Math.round(size.x)}`,
    new THREE.Vector3(min.x, min.y, max.z),
    new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(0, -offset, offset),
    lineMaterial
  ));
  group.add(buildDimensionLine(
    `H ${Math.round(size.y)}`,
    new THREE.Vector3(min.x, min.y, max.z),
    new THREE.Vector3(min.x, max.y, max.z),
    new THREE.Vector3(-offset, 0, offset),
    lineMaterial
  ));
  group.add(buildDimensionLine(
    `D ${Math.round(size.z)}`,
    new THREE.Vector3(max.x, min.y, min.z),
    new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(offset, -offset, 0),
    lineMaterial
  ));

  return group;
}

export function createDimensionHelpersLayer() {
  const group = new THREE.Group();
  const lineMaterial = new THREE.LineBasicMaterial({
    color: DEFAULT_LINE_COLOR,
    depthTest: false,
    depthWrite: false
  });

  function clear() {
    group.children.slice().forEach((child) => {
      group.remove(child);
      child.traverse?.((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          if (node.material.map) node.material.map.dispose();
          node.material.dispose();
        }
      });
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (child.material.map) child.material.map.dispose();
        child.material.dispose();
      }
    });
  }

  function add(object) {
    if (object) group.add(object);
  }

  function addBoundingBoxDimensions(targetObject) {
    if (!targetObject) return;
    add(buildDimensionsFromBoundingBox(targetObject, { lineMaterial }));
  }

  return {
    group,
    clear,
    add,
    addBoundingBoxDimensions,
    lineMaterial
  };
}
