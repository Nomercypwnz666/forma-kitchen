"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const header = document.querySelector(".site-header");
const mobileMenu = matchMedia("(max-width: 960px)");

function setMenu(open = false) {
  menuToggle.hidden = !mobileMenu.matches;
  menuToggle.setAttribute("aria-expanded", String(open));
  siteNav.hidden = mobileMenu.matches && !open;
}

header.classList.add("menu-ready");
setMenu();
mobileMenu.addEventListener("change", () => setMenu());
menuToggle.addEventListener("click", () => setMenu(siteNav.hidden));
siteNav.addEventListener("click", (event) => {
  if (mobileMenu.matches && event.target.closest("a")) setMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    setMenu();
    menuToggle.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!header.contains(event.target) && menuToggle.getAttribute("aria-expanded") === "true") {
    setMenu();
  }
});

const projects = [...document.querySelectorAll(".project")];
const filters = document.querySelector(".filters");
const filterStatus = document.querySelector("#filter-status");
filters.hidden = false;
filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;

  for (const filter of filters.children) {
    filter.setAttribute("aria-pressed", String(filter === button));
  }
  let visible = 0;
  for (const project of projects) {
    project.hidden = button.dataset.filter !== "all" && button.dataset.filter !== project.dataset.style;
    if (!project.hidden) visible++;
  }
  filterStatus.textContent = `Найдено концепций — ${visible}.`;
});

const concepts = {
  "warm-oak": {
    facade: "veneer",
    countertop: "quartz",
    description: "Вертикальный рисунок дуба и ровные фасады без ручек. Светлая столешница смягчает геометрию, а остров добавляет место для готовки и завтраков.",
  },
  ivory: {
    facade: "enamel",
    countertop: "quartz",
    description: "Узкая рамка на фасадах, молочная эмаль и тёплая латунь. Мягкая классика для кухни, которую хочется объединить со столовой.",
  },
  graphite: {
    facade: "enamel",
    countertop: "compact",
    description: "Матовый графит и открытые полки на фоне штукатурки. Тёплая столешница уравновешивает тёмные фасады.",
  },
  linen: {
    facade: "veneer",
    countertop: "compact",
    description: "Светлый ясень, чистые линии и минимум видимого крепежа. Глухие фасады скрывают утварь и оставляют на виду фактуру дерева.",
  },
  walnut: {
    facade: "veneer",
    countertop: "ceramic",
    description: "Выразительные прожилки на столешнице и ореховые фасады с непрерывным рисунком. Контраст материалов подчёркивает форму острова.",
  },
  sage: {
    facade: "enamel",
    countertop: "quartz",
    description: "Приглушённая зелень, филёнки и светлая столешница. Эмаль на фасадах меняет оттенок от серого утром до оливкового при вечернем свете.",
  },
};

const dialog = document.querySelector("#project-dialog");
const dialogImage = document.querySelector("#dialog-image");
const dialogCalculate = document.querySelector("#dialog-calculate");
let selectedConcept;
let dialogTrigger;

for (const project of projects) {
  const button = project.querySelector(".project-open");
  button.hidden = false;
  button.addEventListener("click", () => {
    const image = project.querySelector("img");
    selectedConcept = concepts[project.dataset.project];
    dialogTrigger = button;
    dialogImage.src = image.src;
    dialogImage.alt = image.alt;
    document.querySelector("#dialog-title").textContent = project.querySelector("h3").textContent;
    document.querySelector("#dialog-style").textContent = project.querySelector(".project-style").textContent;
    document.querySelector("#dialog-materials").textContent = project.querySelector(".project-materials").textContent;
    document.querySelector("#dialog-description").textContent = selectedConcept.description;
    dialog.showModal();
  });
}

dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  dialogTrigger?.focus({ preventScroll: true });
  dialogTrigger = undefined;
});

const layouts = {
  straight: { sides: 1, title: "Прямая", wallHint: "" },
  corner: { sides: 2, title: "Угловая", wallHint: "А — основная стена, Б — примыкающая. " },
  u: { sides: 3, title: "П-образная", wallHint: "А — основная стена, Б и В — примыкающие. " },
};
const facadeRates = { laminate: 48000, enamel: 60000, veneer: 78000, solid: 94000 };
const countertopRates = { hpl: 9000, compact: 18000, quartz: 31000, ceramic: 37000 };
const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});
const form = document.querySelector("#cost-form");
const layoutInputs = [...form.querySelectorAll('[name="layout"]')];
const sideInputs = [...form.querySelectorAll('input[type="text"]')];
const extras = [...form.querySelectorAll('input[type="checkbox"]')];
const dimensionHint = document.querySelector("#dimension-hint");
const dimensionRange = dimensionHint.textContent;
const facade = document.querySelector("#facade");
const countertop = document.querySelector("#countertop");
const cost = document.querySelector("#cost");
const estimateNote = document.querySelector("#estimate-note");
const defaultNote = estimateNote.textContent;
const useEstimate = document.querySelector("#use-estimate");
let currentEstimate = null;

function readSide(input) {
  const text = input.value.trim();
  const length = /^\d+(?:[.,]\d)?$/.test(text) ? Number(text.replace(",", ".")) : NaN;
  const valid = length >= 1 && length <= 8;
  if (valid) input.removeAttribute("aria-invalid");
  else input.setAttribute("aria-invalid", "true");
  return valid ? length : NaN;
}

function updateEstimate() {
  const layout = layoutInputs.find((input) => input.checked).value;
  const { sides, wallHint } = layouts[layout];
  const hint = wallHint + dimensionRange;
  if (dimensionHint.textContent !== hint) dimensionHint.textContent = hint;
  sideInputs.forEach((input, index) => {
    input.disabled = index >= sides;
    input.closest("label").hidden = input.disabled;
    if (input.disabled) input.removeAttribute("aria-invalid");
  });

  const lengths = sideInputs.slice(0, sides).map(readSide);
  if (lengths.some(Number.isNaN)) {
    currentEstimate = null;
    cost.value = "—";
    estimateNote.textContent = "Проверьте длину каждой стороны. Допустимо от 1 до 8 м с точностью до 0,1 м.";
    useEstimate.hidden = true;
    return;
  }

  const totalLength = lengths.reduce((sum, length) => sum + length, 0);
  // Общий участок двух рядов мебели в углу учитывается один раз.
  const effectiveLength = totalLength - (sides - 1) * 0.6;
  const extrasCost = extras.reduce((sum, input) => sum + (input.checked ? Number(input.value) : 0), 0);
  const amount = Math.round(effectiveLength * (facadeRates[facade.value] + countertopRates[countertop.value]) + extrasCost);
  currentEstimate = { amount, layout };
  cost.value = currency.format(amount);
  estimateNote.textContent = defaultNote;
  useEstimate.hidden = false;
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", updateEstimate);
updateEstimate();
document.querySelector(".calc-grid").hidden = false;

dialogCalculate.addEventListener("click", () => {
  facade.value = selectedConcept.facade;
  countertop.value = selectedConcept.countertop;
  updateEstimate();
  dialogTrigger = undefined;
  dialog.close();
  document.querySelector("#calculator-title").focus({ preventScroll: true });
});

const requestForm = document.querySelector("#request-form");
const requestLayout = document.querySelector("#request-layout");
const requestStage = document.querySelector("#request-stage");
const estimateAttachment = document.querySelector("#attached-estimate");
const attachedDescription = document.querySelector("#attached-description");
const removeEstimate = document.querySelector("#remove-estimate");
const requestResult = document.querySelector("#request-result");
const resultTitle = document.querySelector("#request-result-title");
const requestSummary = document.querySelector("#request-summary");
const editRequest = document.querySelector("#edit-request");
let attachedEstimate = null;

function showRequestForm() {
  requestResult.hidden = true;
  requestForm.hidden = false;
}

function clearAttachment() {
  attachedEstimate = null;
  estimateAttachment.hidden = true;
  attachedDescription.textContent = "";
}

useEstimate.addEventListener("click", () => {
  if (!currentEstimate) return;
  attachedEstimate = currentEstimate;
  requestLayout.value = attachedEstimate.layout;
  attachedDescription.textContent = `Расчёт FORMA · ${layouts[attachedEstimate.layout].title} · ${currency.format(attachedEstimate.amount)}`;
  estimateAttachment.hidden = false;
  showRequestForm();
  requestLayout.focus({ preventScroll: true });
});

removeEstimate.addEventListener("click", () => {
  clearAttachment();
  requestLayout.focus();
});

requestLayout.addEventListener("change", () => {
  if (attachedEstimate && attachedEstimate.layout !== requestLayout.value) clearAttachment();
});

requestForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const layoutLabel = requestLayout.selectedOptions[0].textContent;
  const stageLabel = requestStage.selectedOptions[0].textContent;
  const budget = attachedEstimate ? ` Оценка — ${currency.format(attachedEstimate.amount)}.` : "";
  requestSummary.textContent = `Планировка — ${layoutLabel.toLowerCase()}. Этап — ${stageLabel.toLowerCase()}.${budget}`;
  requestForm.hidden = true;
  requestResult.hidden = false;
  resultTitle.focus();
});

editRequest.addEventListener("click", () => {
  showRequestForm();
  requestLayout.focus();
});
showRequestForm();
