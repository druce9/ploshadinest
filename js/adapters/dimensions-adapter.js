export function createDimensionsAdapter() {
  function buildSceneMeta(descriptor, params) {
    if (!descriptor?.dimensionsProvider) return null;
    return descriptor.dimensionsProvider(params);
  }

  return {
    buildSceneMeta
  };
}
