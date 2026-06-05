import { catalogGroups, productTypes } from "./catalog.js";
import { createProductsRuntime } from "./products/runtime.js";
import { createSceneRuntime } from "./scene/runtime.js";
import { createDomBindings, createUiRuntime } from "./ui/runtime.js";
import { createProductRegistry } from "./registry/product-registry.js";
import { createAppState } from "./state/app-state.js";
import { createSceneAdapter } from "./adapters/scene-adapter.js";
import { createCalculationOutput } from "./calculation/output.js";

export function createVentilationApp(doc, win = window) {
  const dom = createDomBindings(doc);
  const products = createProductsRuntime(productTypes);
  const productRegistry = createProductRegistry(catalogGroups, productTypes, products);
  const ui = createUiRuntime(dom, productRegistry);
  const sceneRuntime = createSceneRuntime(dom.viewer);
  const sceneAdapter = createSceneAdapter(sceneRuntime, products);
  const calculationOutput = createCalculationOutput(dom, ui);
  const state = createAppState({
    selectedProductId: productRegistry.defaultProductId,
    showEdges: true,
    showDimensions: false,
    view: "iso",
    lastComputation: null
  });

  function setView(view) {
    const buttons = {
      iso: dom.isoView,
      front: dom.frontView,
      side: dom.sideView,
      top: dom.topView
    };
    Object.values(buttons).forEach((button) => button.classList.remove("active"));
    buttons[view]?.classList.add("active");
    state.patchState({ view });
    sceneAdapter.setView(view);
  }

  function updateFromInputs() {
    const descriptor = ui.getSelectedDescriptor();
    dom.footerType.textContent = descriptor?.name ?? "-";
    state.patchState({ selectedProductId: descriptor?.id ?? "" });

    if (!descriptor || !descriptor.hasGeometry) {
      sceneAdapter.clear();
      state.patchState({ lastComputation: null });
      calculationOutput.showEmpty(
        descriptor,
        descriptor?.note ?? "Для этого изделия нужно добавить расчетную геометрию.",
        true
      );
      return;
    }

    const params = ui.readParams();
    const validation = products.validate(descriptor.template, params);
    if (validation) {
      sceneAdapter.clear();
      state.patchState({ lastComputation: null });
      calculationOutput.showEmpty(descriptor, validation, true);
      return;
    }

    const includeCaps = false;
    const buildResult = sceneAdapter.renderProduct(
      descriptor,
      params,
      includeCaps,
      state.getState().showEdges
    );
    const areaMm2 = descriptor.surfaceAreaCalculator(params, includeCaps, buildResult);
    const lastComputation = {
      descriptor,
      params,
      areaMm2
    };

    state.patchState({ lastComputation });
    calculationOutput.showResult(
      descriptor,
      { ...buildResult, areaMm2 },
      descriptor.note ?? "Геометрия обновлена."
    );
    dom.footerType.textContent = descriptor.name;
  }

  async function copyResult() {
    const payload = calculationOutput.buildCopyText(state.getState().lastComputation);
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      ui.setStatus("Результат скопирован.", false);
    } catch {
      ui.setStatus("Буфер обмена недоступен в этом режиме браузера.", true);
    }
  }

  function wireEvents() {
    dom.productType.addEventListener("change", () => {
      ui.renderParams(false, updateFromInputs);
      updateFromInputs();
    });

    dom.resetDefaults.addEventListener("click", () => {
      ui.renderParams(true, updateFromInputs);
      updateFromInputs();
    });

    dom.copyResult.addEventListener("click", copyResult);
    dom.isoView.addEventListener("click", () => setView("iso"));
    dom.frontView.addEventListener("click", () => setView("front"));
    dom.sideView.addEventListener("click", () => setView("side"));
    dom.topView.addEventListener("click", () => setView("top"));
    dom.fitView.addEventListener("click", () => sceneAdapter.fit());

    dom.toggleEdges.addEventListener("click", () => {
      const showEdges = !state.getState().showEdges;
      state.patchState({ showEdges });
      sceneAdapter.setEdgesVisible(showEdges);
      dom.toggleEdges.classList.toggle("active", showEdges);
    });

    dom.toggleDimensions.addEventListener("click", () => {
      const showDimensions = !state.getState().showDimensions;
      state.patchState({ showDimensions });
      sceneAdapter.setDimensionsVisible(showDimensions);
      dom.toggleDimensions.classList.toggle("active", showDimensions);
    });
  }

  function init() {
    ui.initUi(updateFromInputs, () => {
      ui.renderParams(false, updateFromInputs);
      updateFromInputs();
    });
    ui.setSelectedProductId(state.getState().selectedProductId);
    wireEvents();
    updateFromInputs();
    sceneAdapter.resize();
    sceneAdapter.start();
    win.addEventListener("resize", sceneAdapter.resize);
  }

  return {
    init,
    getState: state.getState
  };
}
