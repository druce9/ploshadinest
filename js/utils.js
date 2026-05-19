export function clampInteger(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function degToRad(value) {
  return value * Math.PI / 180;
}

export function formatNumber(value, digits = 0) {
  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

export function formatSize(size) {
  return `${formatNumber(size.x)} x ${formatNumber(size.y)} x ${formatNumber(size.z)} мм`;
}
