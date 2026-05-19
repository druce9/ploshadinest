import { productTypes, catalogGroups, sketchRows } from "./catalog.js";
import { formatNumber } from "./utils.js";
import { createProductsRuntime } from "./products/runtime.js";
import { createSceneRuntime } from "./scene/runtime.js";
import { createDomBindings, createUiRuntime } from "./ui/runtime.js";

const dom = createDomBindings(document);
const ui = createUiRuntime(dom, catalogGroups, sketchRows, productTypes);
const products = createProductsRuntime(productTypes);
const scene = createSceneRuntime(dom.viewer);

let showEdges = true;
let lastResult = null;

ui.initUi(updateFromInputs);
updateFromInputs();
scene.resize();
scene.startAnimation();

window.addEventListener("resize", scene.resize);

dom.productType.addEventListener("change", () => {
  ui.renderParams(false, updateFromInputs);
  updateFromInputs();
});

dom.includeCaps.addEventListener("change", updateFromInputs);

dom.resetDefaults.addEventListener("click", () => {
  ui.renderParams(true, updateFromInputs);
  updateFromInputs();
});

dom.copyResult.addEventListener("click", copyResult);

dom.isoView.addEventListener("click", () => setView("iso"));
dom.frontView.addEventListener("click", () => setView("front"));
dom.sideView.addEventListener("click", () => setView("side"));
dom.topView.addEventListener("click", () => setView("top"));

dom.fitView.addEventListener("click", () => scene.fitCameraToModel());

dom.toggleEdges.addEventListener("click", () => {
  showEdges = !showEdges;
  products.setEdgesVisible(scene.getCurrentModel(), showEdges);
  dom.toggleEdges.classList.toggle("active", showEdges);
});

function setView(view) {
  [dom.isoView, dom.frontView, dom.sideView, dom.topView].forEach((button) => button.classList.remove("active"));
  if (view === "iso") {
    dom.isoView.classList.add("active");
  } else if (view === "front") {
    dom.frontView.classList.add("active");
  } else if (view === "side") {
    dom.sideView.classList.add("active");
  } else {
    dom.topView.classList.add("active");
  }
  scene.setView(view);
}

function updateFromInputs() {
  const catalogItem = ui.getSelectedCatalogItem();
  const typeKey = catalogItem?.template;
  const type = typeKey ? productTypes[typeKey] : null;

  dom.footerType.textContent = catalogItem?.label ?? "-";

  if (!type) {
    scene.clearModel();
    lastResult = null;
    ui.setResult(null, { label: catalogItem?.label ?? "-", formula: "нужен эскиз" }, null);
    dom.capsValue.textContent = "-";
    ui.setStatus(catalogItem?.note ?? "Для этого изделия нужно добавить расчетную геометрию.", true);
    return;
  }

  const params = ui.readParams();
  const validation = products.validate(typeKey, params);

  if (validation) {
    ui.setStatus(validation, true);
    scene.clearModel();
    ui.setResult(null, { label: catalogItem.label, formula: type.formula }, null);
    return;
  }

  const includeCaps = dom.includeCaps.checked && !catalogItem.forceOpenEnds;
  products.setShowEdges(showEdges);
  const result = products.buildProduct(typeKey, params, includeCaps);
  lastResult = { catalogItem, type, params, includeCaps, areaMm2: result.areaMm2 };

  ui.setStatus(catalogItem.note ?? "Геометрия обновлена.", false);
  ui.setResult(result.areaMm2, { label: catalogItem.label, formula: type.formula }, result.boundsText);
  scene.setModel(result.group);

  dom.formulaValue.textContent = type.formula;
  dom.capsValue.textContent = includeCaps ? "считаются" : "не считаются";
  dom.footerType.textContent = catalogItem.label;
}

async function copyResult() {
  if (!lastResult) return;
  const lines = [
    lastResult.catalogItem.label,
    `Площадь: ${formatNumber(lastResult.areaMm2 / 1_000_000, 3)} м²`,
    `Торцы: ${lastResult.includeCaps ? "считаются" : "не считаются"}`,
    ...lastResult.type.params.map((param) => `${param.label}: ${lastResult.params[param.key]} ${param.unit}`)
  ];

  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    ui.setStatus("Результат скопирован.", false);
  } catch {
    ui.setStatus("Буфер обмена недоступен в этом режиме браузера.", true);
  }
}
