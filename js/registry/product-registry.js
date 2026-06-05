export function createProductRegistry(catalogGroups, productTypes, productsRuntime) {
  const descriptors = new Map();
  const groups = catalogGroups
    .filter((group) => !group.hidden)
    .map((group) => ({
      label: group.label,
      items: group.items
        .filter((item) => !item.hidden)
        .map((item) => ({ id: item.id, name: item.label }))
    }))
    .filter((group) => group.items.length);

  catalogGroups.forEach((group) => {
    group.items.forEach((item) => {
      const type = item.template ? productTypes[item.template] : null;
      const parameters = type?.params ?? [];
      const defaultValues = Object.fromEntries(parameters.map((param) => [param.key, param.value]));

      const descriptor = {
        id: item.id,
        name: item.label,
        label: item.label,
        template: item.template ?? null,
        formula: type?.formula ?? "нужен эскиз",
        note: item.note ?? "",
        forceOpenEnds: Boolean(item.forceOpenEnds),
        parameters,
        defaultValues,
        hasGeometry: Boolean(type),
        modelBuilder: type
          ? (params, includeCaps) => productsRuntime.buildProduct(item.template, params, includeCaps)
          : null,
        surfaceAreaCalculator: type
          ? (params, includeCaps, buildResult = null) => buildResult?.areaMm2 ?? productsRuntime.buildProduct(item.template, params, includeCaps).areaMm2
          : null,
        dimensionsProvider: type
          ? (params) => ({ typeKey: item.template, params, paramDefs: parameters })
          : null
      };

      descriptors.set(item.id, descriptor);
    });
  });

  const defaultProductId = descriptors.has("duct-round-straight")
    ? "duct-round-straight"
    : (groups[0]?.items[0]?.id ?? "");

  return {
    groups,
    defaultProductId,
    listGroups: () => groups,
    getDescriptor: (id) => descriptors.get(id) ?? null,
    hasDescriptor: (id) => descriptors.has(id),
    listDescriptors: () => [...descriptors.values()]
  };
}
