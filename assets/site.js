"use strict";

const themeButton = document.getElementById("theme");
const scheme = matchMedia("(prefers-color-scheme: dark)");
let preferred = null;
try { preferred = localStorage.getItem("sigic-evidencias-theme"); } catch { /* File browsing may disable storage. */ }

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", String(theme === "dark"));
}
setTheme(preferred || (scheme.matches ? "dark" : "light"));
scheme.addEventListener("change", () => {
  if (!preferred) setTheme(scheme.matches ? "dark" : "light");
});
themeButton.addEventListener("click", () => {
  preferred = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(preferred);
  try { localStorage.setItem("sigic-evidencias-theme", preferred); } catch { /* Theme remains active. */ }
});
themeButton.hidden = false;

const round = document.getElementById("round");
const profile = document.getElementById("profile");
const names = {
  "previa-smoke": "Previa smoke", basal: "Basal", nominal: "Nominal",
  concurrencia: "Concurrencia", carrera: "Carrera de stock", catalogo: "Catálogo sostenido",
  "escala-50": "Escala 50", "escala-220": "Escala 220", "escala-500": "Escala 500",
  "escala-1000": "Escala 1 000", "escala-2000": "Escala 2 000",
};
const context = [
  "4 dic. 2026 · Azure Chile Central · .NET 8 / Next.js 14 · k6 1.8.3",
  "4 dic. 2026 · Azure Chile Central · .NET 8 / Next.js 14 · k6 1.8.3",
  "7 dic. 2026 · Azure Chile Central · fed084e · .NET 10 / Next.js 16 · k6 2.4.0",
];
const number = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
const display = value => value == null ? "—" : number.format(value);
const id = name => document.getElementById(name);

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function status(pass) {
  return element("span", pass ? "PASS" : "FAIL", "status " + (pass ? "pass" : "fail"));
}

function metric(label, value) {
  const card = element("div", null, "metric");
  card.append(element("span", label), element("strong", value));
  return card;
}

function row(title, cells) {
  const tr = element("tr");
  const header = element("th", title);
  header.scope = "row";
  tr.append(header);
  for (const cell of cells) {
    const td = element("td");
    td.append(cell);
    tr.append(td);
  }
  return tr;
}

function printPercentiles(scenario) {
  const table = element("table");
  table.setAttribute("aria-label", "Percentiles de latencia en milisegundos");
  const header = table.createTHead().insertRow();
  for (const title of ["Operación", "p50", "p95", "p99"]) {
    const th = element("th", title);
    th.scope = "col";
    header.append(th);
  }
  const body = table.createTBody();
  body.append(
    row("POS", ["p50", "p95", "p99"].map(key => display(scenario.pos[key]))),
    row("Catálogo", ["p50", "p95", "p99"].map(key => display(scenario.catalogo[key]))),
  );
  id("percentiles").replaceChildren(table);
}

function render() {
  const scenarios = series[round.selectedIndex];
  const scenario = scenarios.find(item => item.perfil === profile.value);
  const passed = scenario.salida === 0;
  id("run-meta").textContent = context[round.selectedIndex];
  id("scenario-status").textContent = round.value + ", " + names[scenario.perfil] + ". " + (passed ? "PASS" : "FAIL");
  id("metrics").replaceChildren(
    metric("Estado de k6", passed ? "PASS" : "FAIL"),
    metric("VUs máximos", display(scenario.vu)),
    metric("Solicitudes HTTP", display(scenario.solicitudes)),
    metric("Solicitudes por segundo", display(scenario.rps)),
  );
  printPercentiles(scenario);
  const results = [
    ["Ventas POS HTTP 201", scenario.ventas], ["Reservas WEB HTTP 201", scenario.reservas],
    ["Catálogo HTTP 200", scenario.catalogo200], ["HTTP 429 identificado", scenario.http429],
    ["HTTP 5xx", scenario.http5xx], ["Sin respuesta HTTP", scenario.transporte],
    ["Respuestas inesperadas", scenario.inesperadas], ["Conflictos de stock HTTP 409", scenario.conflictos],
  ];
  const outcomes = element("dl", null, "outcomes");
  for (const [label, value] of results) {
    const pair = element("div");
    pair.append(element("dt", label), element("dd", display(value)));
    outcomes.append(pair);
  }
  id("outcomes").replaceChildren(outcomes);
  const thresholds = element("ul");
  for (const threshold of [...scenario.umbrales].sort((a, b) => Number(a.cumple) - Number(b.cumple))) {
    const line = element("li");
    line.append(status(threshold.cumple), " ", element("code", threshold.metrica + " · " + threshold.regla));
    thresholds.append(line);
  }
  id("thresholds").replaceChildren(thresholds);
  id("threshold-box").hidden = thresholds.childElementCount === 0;
  id("all-profiles").replaceChildren(...scenarios.map(item => {
    const tr = row(names[item.perfil], [
      status(item.salida === 0), ...[item.vu, item.solicitudes, item.rps, item.pos.p95, item.catalogo.p95,
        item.http429, item.http5xx, item.transporte, item.conflictos].map(display),
    ]);
    if (item === scenario) tr.setAttribute("aria-current", "true");
    return tr;
  }));
}

function updateRound() {
  const selected = profile.value || "nominal";
  profile.replaceChildren(...series[round.selectedIndex].map(scenario => new Option(names[scenario.perfil], scenario.perfil)));
  profile.value = [...profile.options].some(option => option.value === selected) ? selected : "nominal";
  render();
}

const bars = element("div", null, "bars");
for (const [label, key] of [["POS", "posExitosoP95"], ["Catálogo", "catalogo200P95"]]) {
  for (let index = 0; index < 2; index++) {
    const scenario = series[index].find(item => item.perfil === "nominal");
    const bar = element("div", null, "bar");
    const name = label + " R" + (index + 1);
    const meter = element("meter");
    meter.max = 450;
    meter.value = scenario[key];
    meter.setAttribute("aria-label", name + " p95 en milisegundos");
    bar.append(element("span", name), meter, element("code", display(scenario[key])));
    bars.append(bar);
  }
}
id("comparison-bars").replaceChildren(bars);
round.addEventListener("change", updateRound);
profile.addEventListener("change", render);
updateRound();
id("explorer").hidden = false;
