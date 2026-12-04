// Página web del servicio. Habla con el backend por /api/... (nginx lo redirige al contenedor backend).
const API = "/api";
const CLASES = ["verde", "pinton", "maduro"];
const NOMBRE = { verde: "Verde", pinton: "Pintón", maduro: "Maduro", error: "Error" };
let ultimoZip = null;
// Teléfono de cada código de celular (notebooks/Ordenar_fotos_Drive_Grupo3.ipynb y data/README.md).
// FRANCO es el código antiguo de R14P. Las 16 fotos con código LEONCIO se tomaron con un iPhone, no con su A56.
const TELEFONO = {
  A26: "Samsung Galaxy A26 · Ark",
  RN10: "Xiaomi Redmi Note 10 Pro · Guinno",
  R14P: "Xiaomi Redmi 14 Pro · Franco",
  FRANCO: "Xiaomi Redmi 14 Pro · Franco",
  A56: "Samsung Galaxy A56 5G · Leoncio",
  LEONCIO: "iPhone · Leoncio",
};

const $ = (id) => document.getElementById(id);
const pct = (p) => (p == null ? "-" : (100 * p).toFixed(1) + " %");
const prob4 = (p) => (p == null ? "" : p.toFixed(4));
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------------------------------------------------------------- pestañas
document.querySelectorAll(".pestana").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".pestana").forEach((x) => x.classList.toggle("activa", x === b));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("activo", p.id === b.dataset.panel));
    if (b.dataset.panel === "historial") cargarHistorial();
    if (b.dataset.panel === "lotes") { cargarLotes(); cargarRendimiento(); }
  })
);

// ---------------------------------------------------------------- estado y datos del modelo
async function cargarEstado() {
  try {
    const r = await fetch(`${API}/health`);
    if (!r.ok) throw new Error(r.status);
    const s = await r.json();
    $("estado").innerHTML =
      `<span class="ok">Servicio activo</span> · modelo ${esc(s.version_modelo)} · SHA-256 ${esc(s.sha256.slice(0, 16))}... ` +
      (s.sha256_coincide_con_info ? "(verificado)" : '<span class="mal">(no coincide con modelo_info.json)</span>');
  } catch (e) {
    $("estado").innerHTML = '<span class="mal">El servicio no responde.</span> Revisa docker compose. Reintentando...';
    setTimeout(cargarEstado, 5000);       // al arrancar, el backend tarda unos segundos en cargar el modelo
  }
}

// Las cifras salen de modelo/modelo_info.json (a través del backend), no están escritas en la página.
async function cargarModelo() {
  try {
    const r = await fetch(`${API}/modelo`);
    const m = await r.json();
    const mp = m.metricas_prueba || {};
    $("m-exactitud").textContent = mp.exactitud == null ? "-" : (100 * mp.exactitud).toFixed(1) + " %";
    $("m-f1").textContent = mp.f1_macro == null ? "-" : mp.f1_macro.toFixed(3);
    $("m-recall").textContent = mp.recall_maduro == null ? "-" : mp.recall_maduro.toFixed(3);
    $("m-fotos").textContent = m.n_train ?? "-";
    $("nota-metricas").textContent =
      `Métricas del modelo desplegado (semilla ${m.semilla}) sobre ${m.n_test} fotos de prueba. ` +
      `Fuente: modelo_info.json (${m.fecha}).`;
    $("sobre-pre").textContent = `${m.modelo}. Entrada: ${m.entrada}. Preprocesamiento: ${m.preprocesamiento}.`;
    const filas = [
      ["Versión", m.version_modelo], ["SHA-256", m.sha256], ["Formato", m.formato],
      ["Clases", (m.nombres || m.clases || []).join(", ")], ["Épocas", m.epocas], ["Semilla", m.semilla],
      ["Selección", m.seleccion], ["Fotos (entrenamiento / validación / prueba)", `${m.n_train} / ${m.n_val} / ${m.n_test}`],
      ["Umbral de tono amarillo", `H < ${m.umbral_h} (OpenCV 0-179)`], ["Fecha de exportación", m.fecha],
      ...Object.entries(mp).map(([k, v]) => [`Prueba: ${k}`, typeof v === "number" ? v.toFixed(4) : v]),
    ];
    $("tabla-modelo").innerHTML = filas.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  } catch (e) {
    $("nota-metricas").textContent = "No se pudieron leer los datos del modelo.";
  }
}

// ---------------------------------------------------------------- analizar
let elegido = null;
const zona = $("zona");
["dragenter", "dragover"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add("encima"); }));
["dragleave", "drop"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove("encima"); }));
zona.addEventListener("drop", (e) => { if (e.dataTransfer.files[0]) elegir(e.dataTransfer.files[0]); });
$("entrada").addEventListener("change", (e) => { if (e.target.files[0]) elegir(e.target.files[0]); e.target.value = ""; });
$("analizar-btn").addEventListener("click", () => elegido && enviar(elegido));
$("limpiar-btn").addEventListener("click", limpiar);

function elegir(archivo) {
  elegido = archivo;
  const esZip = archivo.name.toLowerCase().endsWith(".zip");
  $("previa").classList.toggle("oculto", esZip);
  if (!esZip) $("previa").src = URL.createObjectURL(archivo);
  $("zona-texto").innerHTML = esZip ? `<strong>${esc(archivo.name)}</strong><br>archivo .zip con fotos` : "";
  $("contador").textContent = `${esc(archivo.name)} · ${(archivo.size / 1024 / 1024).toFixed(2)} MB`;
  $("analizar-btn").disabled = false;
  $("resultado-foto").classList.add("oculto");
  $("resultado-zip").classList.add("oculto");
  mensaje("");
}

function limpiar() {
  elegido = null;
  $("previa").classList.add("oculto");
  $("zona-texto").innerHTML = "<strong>Arrastra aquí una foto o un .zip</strong><br>o haz clic para elegir (.jpg, .jpeg, .png o .zip)";
  $("contador").textContent = "Ningún archivo elegido";
  $("analizar-btn").disabled = true;
  $("resultado-foto").classList.add("oculto");
  $("resultado-zip").classList.add("oculto");
  mensaje("");
}

function mensaje(texto, mal = false, id = "mensaje") {
  $(id).textContent = texto;
  $(id).classList.toggle("mal", mal);
}

async function enviar(archivo) {
  const esZip = archivo.name.toLowerCase().endsWith(".zip");
  $("resultado-foto").classList.add("oculto");
  $("resultado-zip").classList.add("oculto");
  $("analizar-btn").disabled = true;
  mensaje(esZip ? `Clasificando las fotos de ${archivo.name}...` : "Clasificando...");
  const datos = new FormData();
  datos.append("archivo", archivo);
  const t0 = performance.now();
  try {
    const r = await fetch(`${API}/${esZip ? "predict_lote" : "predict"}`, { method: "POST", body: datos });
    const cuerpo = await r.json();
    if (!r.ok) throw new Error(cuerpo.detail || `Error ${r.status}`);
    const ms = performance.now() - t0;
    mensaje("");
    esZip ? mostrarZip(cuerpo) : mostrarFoto(cuerpo, ms);
  } catch (e) {
    mensaje(`No se pudo clasificar: ${e.message}`, true);
  } finally {
    $("analizar-btn").disabled = !elegido;
  }
}

function barras(prob) {
  return CLASES.map((c) => `
    <div class="barra">
      <span>${NOMBRE[c]}</span>
      <div class="riel"><div class="relleno f-${c}" style="width:${(100 * (prob?.[c] ?? 0)).toFixed(1)}%"></div></div>
      <span class="valor">${pct(prob?.[c])}</span>
    </div>`).join("");
}

function mostrarFoto(r, msTotal) {
  $("clase").textContent = NOMBRE[r.clase];
  $("clase").className = `clase c-${r.clase}`;
  $("barras").innerHTML = barras(r.probabilidades);
  $("detalle").textContent =
    `Modelo ${r.version_modelo} · inferencia ${r.latencia_ms.toFixed(1)} ms en el servidor · ` +
    `${msTotal.toFixed(0)} ms ida y vuelta desde el navegador`;
  $("resultado-foto").classList.remove("oculto");
}

function cifras(conteo, total, etiqueta = "fotos") {
  const partes = [`<div class="cifra"><b>${total}</b><span>${etiqueta}</span></div>`];
  for (const c of [...CLASES, "error"]) {
    if (c === "error" && !conteo[c]) continue;
    partes.push(`<div class="cifra"><b class="c-${c}">${conteo[c] || 0}</b><span>${NOMBRE[c]}</span></div>`);
  }
  return partes.join("");
}

function mostrarZip(r) {
  ultimoZip = r;
  $("resumen-zip").innerHTML = cifras(r.conteo, r.fotos);
  $("detalle-zip").textContent = `${r.fotos} fotos en ${r.tiempo_total_s} s · modelo ${r.version_modelo}`;
  $("tabla-zip").innerHTML =
    `<tr><th>Archivo</th><th>Foto</th><th>Clase</th>${CLASES.map((c) => `<th class="num">${NOMBRE[c]}</th>`).join("")}</tr>` +
    r.resultados.map((x, i) => `<tr><td>${esc(x.archivo)}</td><td>` +
      (x.miniatura ? `<img class="mini" src="${x.miniatura}" alt="${esc(x.archivo)}" data-i="${i}" title="Clic para ver en grande">` : "-") +
      `</td><td class="c-${x.clase}"><b>${NOMBRE[x.clase]}</b></td>` +
      CLASES.map((c) => `<td class="num">${pct(x.probabilidades?.[c])}</td>`).join("") + "</tr>").join("");
  $("resultado-zip").classList.remove("oculto");
}

// ---------------------------------------------------------------- visor de fotos del .zip
let visorI = -1;
const conFoto = () => (ultimoZip ? ultimoZip.resultados.map((x, i) => i).filter((i) => ultimoZip.resultados[i].miniatura) : []);
function abrirVisor(i) {
  const x = ultimoZip.resultados[i];
  visorI = i;
  $("visor-img").src = x.miniatura;
  $("visor-texto").innerHTML = `<b>${esc(x.archivo)}</b> · <b class="c-${x.clase}">${NOMBRE[x.clase]}</b> · ` +
    CLASES.map((c) => `${NOMBRE[c]} ${pct(x.probabilidades?.[c])}`).join(" · ");
  $("visor").classList.remove("oculto");
}
function moverVisor(paso) {
  const lista = conFoto();
  const k = lista.indexOf(visorI);
  if (lista.length) abrirVisor(lista[(k + paso + lista.length) % lista.length]);
}
const cerrarVisor = () => { $("visor").classList.add("oculto"); visorI = -1; };
$("tabla-zip").addEventListener("click", (e) => { if (e.target.classList.contains("mini")) abrirVisor(+e.target.dataset.i); });
$("visor").addEventListener("click", (e) => { if (e.target.id === "visor" || e.target.id === "visor-cerrar") cerrarVisor(); });
$("visor-ant").addEventListener("click", () => moverVisor(-1));
$("visor-sig").addEventListener("click", () => moverVisor(1));
document.addEventListener("keydown", (e) => {
  if (visorI < 0) return;
  if (e.key === "Escape") cerrarVisor();
  if (e.key === "ArrowLeft") moverVisor(-1);
  if (e.key === "ArrowRight") moverVisor(1);
});

$("descargar").addEventListener("click", () => {
  if (!ultimoZip) return;
  const filas = [["archivo", "clase", ...CLASES.map((c) => `prob_${c}`)]];
  ultimoZip.resultados.forEach((x) => filas.push([x.archivo, x.clase, ...CLASES.map((c) => prob4(x.probabilidades?.[c]))]));
  const csv = filas.map((f) => f.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
  a.download = `clasificacion_${ultimoZip.id_envio}.csv`;
  a.click();
});

// ---------------------------------------------------------------- historial
async function cargarHistorial() {
  try {
    const r = await fetch(`${API}/historial?limite=100`);
    const h = await r.json();
    $("resumen-historial").innerHTML = cifras(h.por_clase, h.total, "predicciones guardadas");
    $("tabla-historial").innerHTML =
      "<tr><th>Fecha</th><th>Origen</th><th>Archivo</th><th>Clase</th>" +
      CLASES.map((c) => `<th class="num">${NOMBRE[c]}</th>`).join("") +
      '<th class="num">ms</th><th>Modelo (SHA-256)</th></tr>' +
      h.ultimas.map((x) => `<tr><td>${esc(x.fecha.replace("T", " ").slice(0, 19))}</td><td>${esc(x.origen)}</td>` +
        `<td>${esc(x.archivo)}</td><td class="c-${x.clase}"><b>${NOMBRE[x.clase] || esc(x.clase)}</b></td>` +
        `<td class="num">${pct(x.prob_verde)}</td><td class="num">${pct(x.prob_pinton)}</td><td class="num">${pct(x.prob_maduro)}</td>` +
        `<td class="num">${x.latencia_ms == null ? "-" : x.latencia_ms.toFixed(1)}</td>` +
        `<td>${esc(x.version_modelo)} · ${esc(x.sha256_modelo.slice(0, 12))}</td></tr>`).join("");
  } catch (e) {
    $("resumen-historial").textContent = "No se pudo leer el historial.";
  }
}
$("recargar-historial").addEventListener("click", cargarHistorial);

// ---------------------------------------------------------------- lotes de Spark
async function cargarLotes() {
  try {
    const r = await fetch(`${API}/lotes`);
    const d = await r.json();
    if (!d.lotes.length) {
      mensaje("Todavía no hay lotes cargados. Corre el job de Spark y luego pulsa el botón.", false, "mensaje-lotes");
      $("tabla-lotes").innerHTML = ""; $("tabla-lotes-detalle").innerHTML = "";
      return;
    }
    mensaje("", false, "mensaje-lotes");
    $("tabla-lotes").innerHTML = '<tr><th>Lote</th><th class="num">Fotos</th><th>Cargado</th></tr>' +
      d.lotes.map((l) => `<tr><td>${esc(l.lote)}</td><td class="num">${l.fotos}</td><td>${esc(l.cargado.replace("T", " ").slice(0, 19))}</td></tr>`).join("");
    // tabla dinámica: lote y celular en filas, predicción en columnas
    const claves = {};
    d.detalle.forEach((x) => {
      const k = `${x.lote}|${x.celular}`;
      claves[k] = claves[k] || { lote: x.lote, celular: x.celular, verde: 0, pinton: 0, maduro: 0, error: 0 };
      claves[k][x.prediccion] = x.fotos;
    });
    $("tabla-lotes-detalle").innerHTML =
      "<tr><th>Lote</th><th>Celular</th><th>Teléfono</th>" + CLASES.map((c) => `<th class="num">${NOMBRE[c]}</th>`).join("") + '<th class="num">Total</th></tr>' +
      Object.values(claves).map((f) => `<tr><td>${esc(f.lote)}</td><td>${esc(f.celular)}</td><td>${esc(TELEFONO[f.celular] || "-")}</td>` +
        CLASES.map((c) => `<td class="num c-${c}">${f[c]}</td>`).join("") +
        `<td class="num">${CLASES.reduce((s, c) => s + f[c], 0) + f.error}</td></tr>`).join("");
  } catch (e) {
    mensaje("No se pudieron leer los lotes.", true, "mensaje-lotes");
  }
}

$("sincronizar").addEventListener("click", async () => {
  const b = $("sincronizar");
  b.disabled = true;
  mensaje("Cargando el Parquet de Spark en PostgreSQL...", false, "mensaje-lotes");
  try {
    const r = await fetch(`${API}/lotes/sincronizar`, { method: "POST" });
    const d = await r.json();
    if (!r.ok) throw new Error(d.detail || r.status);
    await cargarLotes();
    mensaje("Cargado: " + d.cargados.map((c) => `lote ${c.lote} (${c.fotos} fotos, desde ${c.origen})`).join(", "), false, "mensaje-lotes");
  } catch (e) {
    mensaje(`No se pudo cargar: ${e.message}`, true, "mensaje-lotes");
  } finally {
    b.disabled = false;
  }
});

// ---------------------------------------------------------------- rendimiento de Spark (cifras reales del repositorio)
const n = (v, d = 1) => (v == null || v !== v ? "-" : Number(v).toLocaleString("es-PE", { minimumFractionDigits: d, maximumFractionDigits: d }));
function tabla(id, cab, filas) {
  $(id).innerHTML = "<tr>" + cab.map(([t, num]) => `<th${num ? ' class="num"' : ""}>${t}</th>`).join("") + "</tr>" +
    filas.map((f) => "<tr>" + f.map((v, i) => `<td${cab[i][1] ? ' class="num"' : ""}>${v}</td>`).join("") + "</tr>").join("");
}
let rendimientoCargado = false;
async function cargarRendimiento() {
  if (rendimientoCargado) return;
  try {
    const r = await fetch(`${API}/spark/rendimiento`);
    if (!r.ok) return;
    const d = await r.json();
    const t = d.tablas, e = d.equipo;
    rendimientoCargado = true;
    const fisicos = (e["nucleos fisicos"] || "").split(" ")[0] || "-";
    $("rend-equipo").textContent = `Mediciones reales del lote 2026-11-16 en la PC del equipo (Intel Core i7-4770: ${fisicos} núcleos físicos, ` +
      `${e.os_cpu_count || "-"} lógicos; Spark ${e["nucleos Spark"] || "-"}), en Docker. Fuente: resultados_spark/ del repositorio.`;
    const sp = t.spark_speedup || [], vol = t.spark_volumen || [], coh = (t.spark_coherencia || [])[0];
    const mejor = sp.filter((x) => x.configuracion.startsWith("Spark")).sort((a, b) => b.speedup - a.speedup)[0];
    const sec = sp.find((x) => x.configuracion.startsWith("Secuencial"));
    const v100 = vol.find((x) => x.fotos === 100), v500 = vol.find((x) => x.fotos === 500), v1000 = vol.find((x) => x.fotos === 1000);
    const cifrasRend = [];
    if (mejor) cifrasRend.push([`${n(mejor.speedup, 2)}×`, `speedup con ${mejor.particiones} particiones`]);
    if (sec && mejor) cifrasRend.push([`${n(sec.tiempo_s, 0)} s → ${n(mejor.tiempo_s, 0)} s`, "1,000 fotos: secuencial → Spark"]);
    if (v1000) cifrasRend.push([`${n(v1000.variacion_vs_100_pct)} %`, "variación ms/foto 100 → 1,000 (H2)"]);
    if (coh) cifrasRend.push([`${coh.misma_prediccion}/${coh.fotos}`, `iguales al secuencial (dif. máx. ${Number(coh.diferencia_maxima).toExponential(1)})`]);
    $("rend-cifras").innerHTML = cifrasRend.map(([b, s]) => `<div class="cifra"><b>${b}</b><span>${s}</span></div>`).join("");
    if (v100 && v1000) {
      const cumple = Math.abs(v1000.variacion_vs_100_pct) < 15;
      $("rend-h2").innerHTML = `<b>H2 (|variación| &lt; 15 % de 100 a 1,000 fotos): <span class="${cumple ? "c-verde" : "c-error"}">${cumple ? "cumple" : "no cumple"}</span></b>. ` +
        `El tiempo por foto bajó de ${n(v100.ms_por_foto)} a ${n(v1000.ms_por_foto)} ms: con 100 fotos pesa el costo fijo de Spark (arranque y carga del modelo)` +
        (v500 ? `; de 500 a 1,000 fotos la variación es ${v1000.ms_por_foto >= v500.ms_por_foto ? "+" : ""}${n(100 * (v1000.ms_por_foto / v500.ms_por_foto - 1))} %.` : ".");
    }
    tabla("rend-speedup", [["Configuración"], ["Particiones", 1], ["Tiempo (s)", 1], ["Speedup", 1], ["Ideal", 1], ["Eficiencia", 1]],
      sp.map((x) => [esc(x.configuracion), x.particiones, n(x.tiempo_s), n(x.speedup, 2) + "×", x.ideal, n(x.eficiencia, 2)]));
    tabla("rend-volumen", [["Fotos", 1], ["Tiempo (s)", 1], ["ms por foto", 1], ["Variación vs 100", 1]],
      vol.map((x) => [n(x.fotos, 0), n(x.tiempo_s), n(x.ms_por_foto), n(x.variacion_vs_100_pct) + " %"]));
    tabla("rend-cruce", [["Fotos", 1], ["Secuencial (s)", 1], ["Spark (s)", 1], ["Gana"]],
      (t.spark_cruce || []).map((x) => [n(x.fotos, 0), n(x.secuencial_s), n(x.spark_s), esc(x.gana)]));
    tabla("rend-particiones", [["Configuración"], ["Particiones", 1], ["Cargas del modelo", 1], ["Carga total (s)", 1], ["Tiempo (s)", 1], ["ms por foto", 1]],
      (t.spark_particiones || []).map((x) => [esc(x.configuracion), x.particiones, x.cargas_modelo, n(x.carga_total_s), n(x.tiempo_s), n(x.ms_por_foto)]));
    tabla("rend-parquet", [["Formato"], ["Tamaño (KB)", 1], ["Leer 1 columna (s)", 1]],
      (t.parquet_vs_csv || []).map((x) => [esc(x.formato), n(x.kb), n(x.leer_1_columna_s, 3)]));
    const titulos = { spark_speedup: "Speedup medido vs ideal", spark_volumen: "Tiempo por foto según volumen", spark_cruce: "Secuencial vs Spark" };
    $("rend-figuras").innerHTML = d.figuras.map((f) =>
      `<figure><a href="${API}/spark/figura/${f}" target="_blank" rel="noopener"><img src="${API}/spark/figura/${f}" alt="${titulos[f]}"></a>` +
      `<figcaption>${titulos[f]} (clic para ver en grande)</figcaption></figure>`).join("");
    $("rendimiento").classList.remove("oculto");
  } catch (e) {
    /* sin tablas de Spark: la sección queda oculta */
  }
}

cargarEstado();
cargarModelo();
