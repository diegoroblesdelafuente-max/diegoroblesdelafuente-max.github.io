/* RutaFácil · interfaz de la demo. Todo el texto entra con textContent (nada de innerHTML con datos). */
import { Agencia, Auto, Camioneta, Cliente, Renta, ejecutarMain } from "./modelo.js";

const $ = (s) => document.querySelector(s);
const dinero = (n) => "$" + n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LIMITE = 40;   // evita que la página crezca sin fin

let agencia;

/* Validación de la página (además de la del modelo, que es idéntica a la de Java).
   Topes razonables para que nadie meta datos absurdos aunque edite el HTML. */
const TOPES = { dias: 60, tarifa: 100000, capacidad: 20000, nombre: 40, correo: 60, placa: 12, marca: 40, licencia: 15 };
function exigir(cond, msg) { if (!cond) throw new RangeError(msg); }
function enteroODefault(txt) {           // "" -> NaN, "2.5" -> marca error, "3" -> 3
  const t = String(txt).trim();
  if (t === "") return NaN;
  return /^-?\d+$/.test(t) ? Number(t) : "no-entero";
}
function largoMax(texto, max, campo) { exigir(texto.length <= max, `${campo}: máximo ${max} caracteres`); }

/* ---------- utilidades de DOM ---------- */
function el(tag, props = {}, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
}
/* ---------- avisos y consola ---------- */
let temporizador;
function avisar(tipo, titulo, texto) {
  const a = $("#aviso");
  a.className = "aviso " + tipo;
  a.replaceChildren(el("b", { text: titulo }), document.createTextNode(texto));
  a.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { a.hidden = true; }, 4200);
}

function imprimir(linea, clase = "") {
  const salida = $("#salida");
  salida.append(el("li", { class: clase, text: linea }));
  while (salida.children.length > 400) salida.firstElementChild.remove();
  salida.scrollTop = salida.scrollHeight;
}

// Ejecuta una operación del modelo mostrando la "llamada" en consola, como en Java.
function operar(llamada, f, exito) {
  imprimir("> " + llamada, "sistema");
  try {
    const r = f();
    if (exito) exito(r);
    render();
    return r;
  } catch (e) {
    imprimir("Error: " + e.message, "error");
    avisar("error", "No se pudo", e.message);
    return undefined;
  }
}

/* ---------- datos iniciales ---------- */
function datosIniciales() {
  Renta.reiniciarContador();
  const a = new Agencia("RutaFácil");
  a.agregarVehiculo(new Auto("ABC-123", "Nissan Versa", 500));
  a.agregarVehiculo(new Auto("DEF-456", "Chevrolet Aveo"));
  a.agregarVehiculo(new Camioneta("GHI-789", "Toyota Hilux", 900, 1000));
  a.agregarVehiculo(new Auto("JKL-012", "Kia Rio", 480));
  a.agregarVehiculo(new Camioneta("MNO-345", "Ford Ranger", 950, 800));
  a.registrarCliente(new Cliente("Ana", "ana@mail.com", "L-1001", 2028));
  a.registrarCliente(new Cliente("Luis", "luis@mail.com", "L-2002", 2025));
  a.registrarCliente(new Cliente("Marta", "marta@mail.com", "L-3003", 2029));
  return a;
}

/* ---------- pintar ---------- */
function render() {
  const vehiculos = agencia.getVehiculos();
  const rentas = agencia.getRentas();

  $("#s-vehiculos").textContent = vehiculos.length;
  $("#s-disponibles").textContent = agencia.vehiculosDisponibles().length;
  $("#s-activas").textContent = rentas.filter((r) => r.isActiva()).length;
  $("#s-total").textContent = Renta.getTotalRentas();
  $("#s-ingresos").textContent = dinero(rentas.reduce((s, r) => s + r.getTotal(), 0));
  $("#conteo-tipos").textContent = agencia.contarPorTipo();
  $("#anio").textContent = Agencia.ANIO_ACTUAL;

  // flota
  $("#lista-flota").replaceChildren(...vehiculos.map((v) => {
    const libre = v.isDisponible();
    const detalle = v.getTipo() + (v instanceof Camioneta ? " · carga " + v.getCapacidadKg().toLocaleString("es-MX") + " kg" : "");
    return el("li", { class: "vehiculo" + (libre ? "" : " rentado") },
      el("span", { class: "placa", text: v.getPlaca() }),
      el("div", { class: "cuerpo-v" }, el("h3", { text: v.getMarca() }), el("span", { class: "datos", text: detalle })),
      el("span", { class: "precio", text: dinero(v.getTarifaBase()) + " / día" }),
      el("span", { class: "estado " + (libre ? "ok" : "no"), text: libre ? "Disponible" : "Rentado" }));
  }));

  // selects de la renta (se conservan las elecciones)
  const sc = $("#r-cliente"), sv = $("#r-vehiculo");
  const antC = sc.value, antV = sv.value;
  sc.replaceChildren(...agencia.getClientes().map((c) =>
    el("option", { value: c.getCorreo(), text: `${c.getNombre()} (${c.getCorreo()})` })));
  sv.replaceChildren(...vehiculos.map((v) =>
    el("option", { value: v.getPlaca(), text: `${v.getPlaca()} · ${v.getMarca()}${v.isDisponible() ? "" : " (rentado)"}` })));
  if ([...sc.options].some((o) => o.value === antC)) sc.value = antC;
  if ([...sv.options].some((o) => o.value === antV)) sv.value = antV;

  // rentas
  const cuerpo = $("#lista-rentas");
  const yaVistas = new Set([...cuerpo.querySelectorAll("tr")].map((t) => t.dataset.folio));
  cuerpo.replaceChildren(...rentas.slice().reverse().map((r) => {
    const fila = el("tr", { "data-folio": r.getFolio(), class: yaVistas.size && !yaVistas.has(r.getFolio()) ? "nueva" : "" },
      el("td", { class: "folio", text: r.getFolio() }),
      el("td", { text: r.getCliente().getNombre() }),
      el("td", { text: `${r.getVehiculo().getPlaca()} · ${r.getVehiculo().getMarca()}` }),
      el("td", { text: String(r.getDias()) }),
      el("td", { class: "total", text: dinero(r.getTotal()) }),
      el("td", {}, el("span", { class: "pastilla " + (r.isActiva() ? "activa" : "devuelta"), text: r.isActiva() ? "Activa" : "Devuelta" })),
      el("td", {}, r.isActiva()
        ? el("button", { class: "boton secundario chico", type: "button", text: "Devolver",
            "aria-label": `Devolver ${r.getVehiculo().getMarca()} de la renta ${r.getFolio()}`,
            onclick: () => devolver(r) })
        : null));
    return fila;
  }));
  $("#rentas-vacio").hidden = rentas.length > 0;

  // clientes
  $("#lista-clientes").replaceChildren(...agencia.getClientes().map((c) => {
    const vigente = c.licenciaVigente(Agencia.ANIO_ACTUAL);
    const lic = c.getLicencia();
    const n = c.getRentas().length;
    return el("li", { class: "cliente" },
      el("h3", { text: c.getNombre() }),
      el("span", { class: "correo", text: c.getCorreo() }),
      el("span", { class: "lic" },
        el("span", { text: lic.getNumero() }),
        el("span", { class: "pastilla " + (vigente ? "activa" : "devuelta"), text: vigente ? `Vigente ${lic.getAnioVencimiento()}` : `Vencida ${lic.getAnioVencimiento()}` })),
      el("p", { class: "gasto" },
        document.createTextNode(`${n} ${n === 1 ? "renta" : "rentas"} · Total gastado: `),
        el("b", { text: dinero(c.totalGastado()) })));
  }));

  cotizar();
  previa();
}

/* ---------- cotizador ---------- */
function cotizar() {
  const dias = Number($("#c-dias").value);
  $("#c-dias-txt").textContent = dias + (dias === 1 ? " día" : " días");
  $("#lista-cotizacion").replaceChildren(...agencia.getVehiculos().map((v) => {
    const base = v.getTarifaBase() * dias;
    const total = v.calcularCosto(dias);
    let detalle;
    if (v instanceof Auto && dias >= Auto.DIAS_PARA_DESCUENTO) {
      detalle = el("small", {}, document.createTextNode(`${dinero(v.getTarifaBase())} × ${dias} = ${dinero(base)} · `),
        el("span", { class: "ahorro", text: `ahorras ${dinero(base - total)} (10 %)` }));
    } else if (v instanceof Camioneta) {
      detalle = el("small", { text: `${dinero(v.getTarifaBase())} × ${dias} + ${dinero(Camioneta.SEGURO_CARGA)} de seguro` });
    } else {
      detalle = el("small", { text: `${dinero(v.getTarifaBase())} × ${dias}` });
    }
    return el("li", {},
      el("b", { text: `${v.getTipo()} · ${v.getMarca()}` }),
      el("span", { class: "monto", text: dinero(total) }),
      detalle);
  }));
}

/* ---------- renta ---------- */
function diasDe(valor) { const d = enteroODefault(valor); return d === "no-entero" ? NaN : d; }

function previa() {
  const f = $("#f-renta");
  const c = agencia.buscarCliente(f.correo.value);
  const v = agencia.buscarVehiculo(f.placa.value);
  const dias = diasDe(f.dias.value);
  const p = $("#r-previo");
  if (!c || !v) { p.textContent = ""; return; }
  if (!v.isDisponible()) { p.replaceChildren(el("small", { text: `${v.getMarca()} está rentado ahora mismo.` })); return; }
  if (!c.licenciaVigente(Agencia.ANIO_ACTUAL)) { p.replaceChildren(el("small", { text: `La licencia de ${c.getNombre()} está vencida.` })); return; }
  if (!(dias > 0)) { p.textContent = ""; return; }
  p.replaceChildren(document.createTextNode("Total: " + dinero(v.calcularCosto(dias)) + " "),
    el("small", { text: `por ${dias} ${dias === 1 ? "día" : "días"}` }));
}

function devolver(r) {
  operar(`${r.getFolio()}.devolver()`, () => r.devolver(), () => {
    imprimir(String(r), "ok");
    avisar("ok", "Vehículo devuelto", `${r.getVehiculo().getMarca()} ya está disponible otra vez.`);
  });
}

/* ---------- eventos ---------- */
function conectar() {
  $("#c-dias").addEventListener("input", cotizar);

  const fr = $("#f-renta");
  fr.addEventListener("input", previa);
  fr.addEventListener("change", previa);
  fr.addEventListener("submit", (e) => {
    e.preventDefault();
    const correo = fr.correo.value, placa = fr.placa.value, crudo = enteroODefault(fr.dias.value);
    operar(`agencia.rentar("${correo}", "${placa}", ${fr.dias.value.trim() || "?"})`,
      () => {
        exigir(crudo !== "no-entero", "Los días deben ser un número entero");
        exigir(!(crudo > TOPES.dias), `Máximo ${TOPES.dias} días por renta`);
        return agencia.rentar(correo, placa, Number.isNaN(crudo) ? 0 : crudo);
      },
      (r) => {
        imprimir(String(r), "ok");
        avisar("ok", `Renta ${r.getFolio()} creada`, `${r.getCliente().getNombre()} se lleva ${r.getVehiculo().getMarca()} por ${dinero(r.getTotal())}.`);
      });
  });

  const fv = $("#f-vehiculo");
  const capacidad = fv.querySelector(".solo-camioneta");
  fv.addEventListener("change", () => {
    const esCamioneta = fv.tipo.value === "Camioneta";
    capacidad.hidden = !esCamioneta;
    fv.tarifa.placeholder = esCamioneta ? "900" : "450 si lo dejas vacío";
  });
  fv.addEventListener("submit", (e) => {
    e.preventDefault();
    if (agencia.getVehiculos().length >= LIMITE) { avisar("error", "Límite de la demo", `Máximo ${LIMITE} vehículos.`); return; }
    const tipo = fv.tipo.value;
    const placa = fv.placa.value.trim().toUpperCase();
    const marca = fv.marca.value.trim();
    const tarifaTxt = fv.tarifa.value.trim();
    const tarifa = Number(tarifaTxt);
    const cap = Number(fv.capacidad.value);
    const llamada = tipo === "Auto"
      ? `agencia.agregarVehiculo(new Auto("${placa}", "${marca}"${tarifaTxt ? ", " + tarifaTxt : ""}))`
      : `agencia.agregarVehiculo(new Camioneta("${placa}", "${marca}", ${tarifaTxt || "?"}, ${fv.capacidad.value || "?"}))`;
    operar(llamada, () => {
      largoMax(placa, TOPES.placa, "Placa");
      largoMax(marca, TOPES.marca, "Marca");
      exigir(/^[A-Z0-9-]*$/.test(placa), "La placa solo puede tener letras, números y guiones");
      if (tarifaTxt) {
        exigir(Number.isFinite(tarifa) && Math.round(tarifa * 100) === tarifa * 100, "La tarifa admite máximo 2 decimales");
        exigir(tarifa <= TOPES.tarifa, `La tarifa máxima es $${TOPES.tarifa.toLocaleString("es-MX")} por día`);
      }
      if (tipo === "Camioneta") {
        exigir(Number.isInteger(cap) || !fv.capacidad.value, "La capacidad debe ser un número entero de kg");
        exigir(!(cap > TOPES.capacidad), `La capacidad máxima es ${TOPES.capacidad.toLocaleString("es-MX")} kg`);
      }
      const v = tipo === "Auto"
        ? (tarifaTxt ? new Auto(placa, marca, tarifa) : new Auto(placa, marca))
        : new Camioneta(placa, marca, tarifaTxt ? tarifa : NaN, cap);
      agencia.agregarVehiculo(v);
      return v;
    }, (v) => {
      imprimir(String(v), "ok");
      avisar("ok", "Vehículo agregado", `${v.getMarca()} (${v.getPlaca()}) ya está en la flota.`);
      fv.reset(); capacidad.hidden = true;
    });
  });

  const fc = $("#f-cliente");
  fc.addEventListener("submit", (e) => {
    e.preventDefault();
    if (agencia.getClientes().length >= LIMITE) { avisar("error", "Límite de la demo", `Máximo ${LIMITE} clientes.`); return; }
    const nombre = fc.nombre.value.trim();
    const correo = fc.correo.value.trim().toLowerCase();
    const lic = fc.licencia.value.trim().toUpperCase() || "L-0000";
    const anioCrudo = enteroODefault(fc.anio.value);
    const anio = Number.isNaN(anioCrudo) ? Agencia.ANIO_ACTUAL : anioCrudo;
    operar(`agencia.registrarCliente(new Cliente("${nombre.slice(0, 40)}", "${correo.slice(0, 60)}", "${lic.slice(0, 15)}", ${fc.anio.value.trim() || anio}))`, () => {
      largoMax(nombre, TOPES.nombre, "Nombre");
      largoMax(correo, TOPES.correo, "Correo");
      largoMax(lic, TOPES.licencia, "Licencia");
      exigir(Number.isInteger(anio) && anio >= 1990 && anio <= 2099, "El año de vencimiento debe estar entre 1990 y 2099");
      const c = new Cliente(nombre, correo, lic, anio);
      agencia.registrarCliente(c);
      return c;
    }, (c) => {
      imprimir(String(c), "ok");
      avisar("ok", "Cliente registrado", `${c.getNombre()} ya puede rentar.`);
      fc.reset();
    });
  });

  $("#b-main").addEventListener("click", () => {
    $("#salida").replaceChildren();
    imprimir("$ java renta.app.Main", "sistema");
    agencia = ejecutarMain((linea, clase) => imprimir(linea, clase || ""));
    render();
    avisar("ok", "Corrida completa", "La consola muestra la misma salida que el programa en Java.");
    $("#consola").scrollIntoView({ block: "start" });
  });

  $("#b-reiniciar").addEventListener("click", () => {
    agencia = datosIniciales();
    $("#salida").replaceChildren();
    render();
    avisar("ok", "Listo", "La flota y los clientes volvieron al inicio.");
  });

  $("#b-limpiar").addEventListener("click", () => $("#salida").replaceChildren());
}

agencia = datosIniciales();
conectar();
render();
