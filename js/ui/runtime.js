import { formatNumber } from "../utils.js";

export function createDomBindings(doc) {
  return {
    productType: doc.getElementById("productType"),
    productSearch: doc.getElementById("productSearch"),
    paramGrid: doc.getElementById("paramGrid"),
    areaValue: doc.getElementById("areaValue"),
    topArea: doc.getElementById("topArea"),
    formulaValue: doc.getElementById("formulaValue"),
    status: doc.getElementById("status"),
    footerType: doc.getElementById("footerType"),
    footerSize: doc.getElementById("footerSize"),
    resetDefaults: doc.getElementById("resetDefaults"),
    copyResult: doc.getElementById("copyResult"),
    viewer: doc.getElementById("viewer"),
    isoView: doc.getElementById("isoView"),
    frontView: doc.getElementById("frontView"),
    sideView: doc.getElementById("sideView"),
    topView: doc.getElementById("topView"),
    fitView: doc.getElementById("fitView"),
    toggleEdges: doc.getElementById("toggleEdges"),
    toggleDimensions: doc.getElementById("toggleDimensions")
  };
}

export function createUiRuntime(dom, productRegistry) {
  function initUi(onParamInput, onProductSelect = null) {
    renderProductOptions(productRegistry.listGroups(), productRegistry.defaultProductId);
    dom.productType.value = productRegistry.defaultProductId;

    dom.productSearch.addEventListener("input", () => {
      const previousProductId = getSelectedProductId();
      renderProductOptions(filterProductGroups(dom.productSearch.value), previousProductId);
      if (getSelectedProductId() !== previousProductId && onProductSelect) {
        onProductSelect();
      }
    });

    dom.productSearch.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && onProductSelect) {
        event.preventDefault();
        onProductSelect();
      }
    });

    renderParams(true, onParamInput);
  }

  function renderProductOptions(groups, selectedProductId) {
    dom.productType.replaceChildren();
    let hasSelectedProduct = false;

    groups.forEach((group) => {
      if (!group.items.length) return;
      const optgroup = document.createElement("optgroup");
      optgroup.label = group.label;

      group.items.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name;
        if (item.id === selectedProductId) hasSelectedProduct = true;
        optgroup.appendChild(option);
      });

      dom.productType.appendChild(optgroup);
    });

    if (!dom.productType.options.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Ничего не найдено";
      option.disabled = true;
      dom.productType.appendChild(option);
      return;
    }

    if (hasSelectedProduct) {
      dom.productType.value = selectedProductId;
    } else {
      dom.productType.selectedIndex = 0;
    }
  }

  function filterProductGroups(query) {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return productRegistry.listGroups();

    return productRegistry.listGroups()
      .map((group) => ({
        label: group.label,
        items: group.items.filter((item) => normalizeSearchText(item.name).includes(normalizedQuery))
      }))
      .filter((group) => group.items.length);
  }

  function renderParams(useDefaults = false, onParamInput = null) {
    const descriptor = getSelectedDescriptor();
    dom.paramGrid.replaceChildren();

    if (!descriptor?.hasGeometry) {
      const placeholder = document.createElement("div");
      placeholder.className = "placeholder";
      placeholder.textContent = descriptor?.note ?? "Для этого изделия нужно добавить расчетную геометрию.";
      dom.paramGrid.appendChild(placeholder);
      return;
    }

    descriptor.parameters.forEach((param) => {
      const field = document.createElement("div");
      field.className = "field";

      const label = document.createElement("label");
      label.htmlFor = `param-${param.key}`;
      label.textContent = param.label;

      const wrap = document.createElement("div");
      wrap.className = "input-wrap";

      const input = document.createElement("input");
      input.id = `param-${param.key}`;
      input.name = param.key;
      input.type = "number";
      input.inputMode = "decimal";
      if (param.min != null) input.min = String(param.min);
      input.step = param.step ?? "1";
      if (param.max) input.max = String(param.max);
      input.value = String(useDefaults ? param.value : (getStoredParam(param.key) ?? param.value));
      if (onParamInput) {
        input.addEventListener("input", onParamInput);
      }

      const unit = document.createElement("span");
      unit.className = "unit";
      unit.textContent = param.unit;

      wrap.append(input, unit);
      field.append(label, wrap);
      dom.paramGrid.appendChild(field);
    });
  }

  function normalizeSearchText(text) {
    return String(text ?? "").toLocaleLowerCase("ru-RU").replace(/\s+/g, " ").trim();
  }

  function getSelectedProductId() {
    return dom.productType.value;
  }

  function setSelectedProductId(productId) {
    if (!productRegistry.hasDescriptor(productId)) return;
    dom.productType.value = productId;
  }

  function getSelectedDescriptor() {
    return productRegistry.getDescriptor(getSelectedProductId());
  }

  function getStoredParam(key) {
    const existing = dom.paramGrid.querySelector(`[name="${CSS.escape(key)}"]`);
    return existing ? existing.value : null;
  }

  function readParams() {
    const values = {};
    dom.paramGrid.querySelectorAll("input").forEach((input) => {
      values[input.name] = Number(input.value);
    });
    return values;
  }

  function setResult(areaMm2, type, boundsText) {
    if (areaMm2 == null) {
      dom.areaValue.textContent = "0,000 м²";
      dom.topArea.textContent = "0,000 м²";
      if (dom.formulaValue) dom.formulaValue.textContent = type?.formula ?? "-";
      dom.footerType.textContent = type?.label ?? "-";
      dom.footerSize.textContent = "-";
      return;
    }

    const areaText = `${formatNumber(areaMm2 / 1_000_000, 3)} м²`;
    dom.areaValue.textContent = areaText;
    dom.topArea.textContent = areaText;
    dom.footerSize.textContent = boundsText;
  }

  function setStatus(message, isError) {
    dom.status.textContent = message;
    dom.status.classList.toggle("error", Boolean(isError));
  }

  return {
    initUi,
    renderParams,
    getSelectedProductId,
    setSelectedProductId,
    getSelectedDescriptor,
    readParams,
    setResult,
    setStatus
  };
}
