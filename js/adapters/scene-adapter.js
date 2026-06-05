import { createDimensionsAdapter } from "./dimensions-adapter.js";

export function createSceneAdapter(sceneRuntime, productsRuntime) {
  const dimensionsAdapter = createDimensionsAdapter();

  function renderProduct(descriptor, params, includeCaps, showEdges) {
    if (!descriptor?.modelBuilder) return null;
    productsRuntime.setShowEdges(showEdges);
    const buildResult = descriptor.modelBuilder(params, includeCaps);
    sceneRuntime.setModel(buildResult.group, dimensionsAdapter.buildSceneMeta(descriptor, params));
    return buildResult;
  }

  function clear() {
    sceneRuntime.clearModel();
  }

  function setView(view) {
    sceneRuntime.setView(view);
  }

  function fit() {
    sceneRuntime.fitCameraToModel();
  }

  function setEdgesVisible(visible) {
    productsRuntime.setEdgesVisible(sceneRuntime.getCurrentModel(), visible);
  }

  function setDimensionsVisible(visible) {
    sceneRuntime.setDimensionsVisible(visible);
  }

  function resize() {
    sceneRuntime.resize();
  }

  function start() {
    sceneRuntime.startAnimation();
  }

  return {
    renderProduct,
    clear,
    setView,
    fit,
    setEdgesVisible,
    setDimensionsVisible,
    resize,
    start
  };
}
