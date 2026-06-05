import { formatNumber } from "../utils.js";

export function createCalculationOutput(dom, ui) {
  function showEmpty(descriptor, statusMessage, isError) {
    ui.setResult(null, {
      label: descriptor?.name ?? "-",
      formula: descriptor?.formula ?? "-"
    }, null);
    ui.setStatus(statusMessage, isError);
  }

  function showResult(descriptor, buildResult, statusMessage) {
    ui.setResult(buildResult.areaMm2, {
      label: descriptor.name,
      formula: descriptor.formula
    }, buildResult.boundsText);
    if (dom.formulaValue) dom.formulaValue.textContent = "";
    ui.setStatus(statusMessage, false);
  }

  function buildCopyText(lastComputation) {
    if (!lastComputation) return "";
    const lines = [
      lastComputation.descriptor.name,
      `Площадь: ${formatNumber(lastComputation.areaMm2 / 1_000_000, 3)} м²`,
      ...lastComputation.descriptor.parameters.map(
        (param) => `${param.label}: ${lastComputation.params[param.key]} ${param.unit}`
      )
    ];
    return lines.join("\n");
  }

  return {
    showEmpty,
    showResult,
    buildCopyText
  };
}
