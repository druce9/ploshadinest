import { formatNumber } from "../utils.js";

export function createDomBindings(doc) {
  return {
    productType: doc.getElementById("productType"),
    paramGrid: doc.getElementById("paramGrid"),
    includeCaps: doc.getElementById("includeCaps"),
    sketchGallery: doc.getElementById("sketchGallery"),
    areaValue: doc.getElementById("areaValue"),
    topArea: doc.getElementById("topArea"),
    formulaValue: doc.getElementById("formulaValue"),
    capsValue: doc.getElementById("capsValue"),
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
    toggleEdges: doc.getElementById("toggleEdges")
  };
}

export function createUiRuntime(dom, catalogGroups, sketchRows, productTypes) {
  function initUi(onParamInput) {
    catalogGroups.forEach((group) => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = group.label;

      group.items.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.label;
        optgroup.appendChild(option);
      });

      dom.productType.appendChild(optgroup);
    });
    dom.productType.value = "duct-round-straight";
    renderParams(true, onParamInput);
  }

  function renderParams(useDefaults = false, onParamInput = null) {
    const catalogItem = getSelectedCatalogItem();
    const type = getSelectedProductType();
    dom.paramGrid.replaceChildren();
    renderSketches(catalogItem);

    if (!type) {
      const placeholder = document.createElement("div");
      placeholder.className = "placeholder";
      placeholder.textContent = catalogItem?.note ?? "Для этого изделия нужно добавить расчетную геометрию.";
      dom.paramGrid.appendChild(placeholder);
      return;
    }

    type.params.forEach((param) => {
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

  function renderSketches(catalogItem) {
    dom.sketchGallery.replaceChildren();

    if (!catalogItem) {
      dom.sketchGallery.appendChild(sketchPlaceholder("Эскиз не выбран."));
      return;
    }

    const candidates = getSketchCandidates(catalogItem);
    if (!candidates.length) {
      dom.sketchGallery.appendChild(sketchPlaceholder("Для этого изделия эскиз не найден в индексе."));
      return;
    }

    const empty = sketchPlaceholder("Эскиз загружается...");
    dom.sketchGallery.appendChild(empty);

    let pending = candidates.length;
    let loaded = 0;

    candidates.forEach((fileName) => {
      const card = document.createElement("div");
      card.className = "sketch-card";

      const image = document.createElement("img");
      image.alt = catalogItem.label;
      image.loading = "lazy";
      image.src = encodeURI(`эскизы/${fileName}`);

      const caption = document.createElement("div");
      caption.className = "sketch-caption";
      caption.textContent = fileName;

      image.addEventListener("load", () => {
        loaded += 1;
        card.style.display = "block";
        empty.remove();
      });

      image.addEventListener("error", () => {
        pending -= 1;
        card.remove();
        if (pending === 0 && loaded === 0) {
          empty.textContent = "Эскиз не найден по ожидаемому имени файла.";
        }
      });

      card.append(image, caption);
      dom.sketchGallery.appendChild(card);
    });
  }

  function sketchPlaceholder(text) {
    const placeholder = document.createElement("div");
    placeholder.className = "placeholder";
    placeholder.textContent = text;
    return placeholder;
  }

  function getSketchCandidates(catalogItem) {
    const row = sketchRows[catalogItem.id];
    if (!row) return [];

    const label = normalizeSketchLabel(catalogItem.label);
    const suffixes = ["", ".1", ".2", ".3", ".4", ".5", ".6"];
    const extensions = ["jpg", "png", "jpeg"];
    const candidates = [];

    suffixes.forEach((suffix) => {
      extensions.forEach((extension) => {
        candidates.push(`${row}${suffix}_${label}.${extension}`);
      });
    });

    return candidates;
  }

  function normalizeSketchLabel(label) {
    return label.replace(/[\"]/g, "").replace(/\s+/g, " ").trim();
  }

  function getSelectedCatalogItem() {
    const selectedId = dom.productType.value;
    for (const group of catalogGroups) {
      const item = group.items.find((entry) => entry.id === selectedId);
      if (item) return item;
    }
    return null;
  }

  function getSelectedProductType() {
    const catalogItem = getSelectedCatalogItem();
    return catalogItem?.template ? productTypes[catalogItem.template] : null;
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
      dom.formulaValue.textContent = type?.formula ?? "-";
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
    getSelectedCatalogItem,
    getSelectedProductType,
    readParams,
    setResult,
    setStatus
  };
}
