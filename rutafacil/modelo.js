/* RutaFácil · modelo
   Traducción a JavaScript de las clases Java del proyecto (paquete renta.modelo y renta.servicio).
   Mismas reglas, mismo orden de validación y mismos mensajes de error que la versión en Java. */

// Equivalente a la visibilidad "de paquete" de Java: solo este archivo conoce estas llaves.
const SET_DISPONIBLE = Symbol("setDisponible");
const AGREGAR_RENTA = Symbol("agregarRenta");
const CREAR_LICENCIA = Symbol("crearLicencia");

const vacio = (s) => s == null || String(s).trim() === "";
const dinero = (n) => "$" + n.toFixed(2);

/* Vehiculo (abstracta): datos comunes y equals por placa */
export class Vehiculo {
  #placa; #marca; #tarifaBase; #disponible = true;

  constructor(placa, marca, tarifaBase) {
    if (new.target === Vehiculo) throw new TypeError("Vehiculo es abstracta");
    if (vacio(placa)) throw new RangeError("La placa no puede estar vacía");
    if (vacio(marca)) throw new RangeError("La marca no puede estar vacía");
    if (!(tarifaBase > 0)) throw new RangeError("La tarifa debe ser mayor que 0");
    this.#placa = placa;
    this.#marca = marca;
    this.#tarifaBase = tarifaBase;
  }

  // protected en Java: lo usan las subclases
  costoBase(dias) {
    if (!(dias > 0)) throw new RangeError("Los días deben ser mayores que 0");
    return this.#tarifaBase * dias;
  }

  calcularCosto(_dias) { throw new Error("abstracto"); }
  getTipo() { throw new Error("abstracto"); }

  getPlaca() { return this.#placa; }
  getMarca() { return this.#marca; }
  getTarifaBase() { return this.#tarifaBase; }
  isDisponible() { return this.#disponible; }
  [SET_DISPONIBLE](v) { this.#disponible = v; }

  equals(o) { return o instanceof Vehiculo && o.getPlaca() === this.#placa; }

  toString() {
    return `${this.getTipo()} [${this.#placa}] ${this.#marca} - ${dinero(this.#tarifaBase)}/día - ${this.#disponible ? "Disponible" : "Rentado"}`;
  }
}

/* Auto: tarifa por defecto y 10 % de descuento desde 7 días */
export class Auto extends Vehiculo {
  static TARIFA_BASE = 450;
  static DIAS_PARA_DESCUENTO = 7;
  static DESCUENTO = 0.10;

  constructor(placa, marca, tarifaBase = Auto.TARIFA_BASE) {
    super(placa, marca, tarifaBase);
  }

  calcularCosto(dias) {
    let costo = this.costoBase(dias);
    if (dias >= Auto.DIAS_PARA_DESCUENTO) costo = costo - costo * Auto.DESCUENTO;
    return costo;
  }

  getTipo() { return "Auto"; }
}

/* Camioneta: capacidad de carga y seguro fijo de $200 por renta */
export class Camioneta extends Vehiculo {
  static SEGURO_CARGA = 200;
  #capacidadKg;

  constructor(placa, marca, tarifaBase, capacidadKg) {
    super(placa, marca, tarifaBase);
    if (!(capacidadKg > 0)) throw new RangeError("La capacidad debe ser mayor que 0");
    this.#capacidadKg = capacidadKg;
  }

  calcularCosto(dias) { return this.costoBase(dias) + Camioneta.SEGURO_CARGA; }
  getTipo() { return "Camioneta"; }
  getCapacidadKg() { return this.#capacidadKg; }
  toString() { return super.toString() + " | Carga: " + this.#capacidadKg + " kg"; }
}

/* Licencia: solo la crea Cliente (composición) */
export class Licencia {
  #numero; #anioVencimiento;

  constructor(llave, numero, anioVencimiento) {
    if (llave !== CREAR_LICENCIA) {
      throw new TypeError("Licencia(String,int) no es public en renta.modelo; no se puede acceder desde fuera del paquete");
    }
    this.#numero = numero;
    this.#anioVencimiento = anioVencimiento;
  }

  getNumero() { return this.#numero; }
  getAnioVencimiento() { return this.#anioVencimiento; }
  estaVigente(anioActual) { return this.#anioVencimiento >= anioActual; }
  toString() { return `${this.#numero} (vence ${this.#anioVencimiento})`; }
}

/* Cliente: tiene una Licencia y conoce sus Rentas */
export class Cliente {
  #nombre; #correo; #licencia; #rentas = [];

  constructor(nombre, correo, numeroLicencia, anioVencimiento) {
    if (vacio(nombre)) throw new RangeError("El nombre no puede estar vacío");
    if (correo == null || !String(correo).includes("@")) throw new RangeError("Correo inválido");
    this.#nombre = nombre;
    this.#correo = correo;
    this.#licencia = new Licencia(CREAR_LICENCIA, numeroLicencia, anioVencimiento);
  }

  licenciaVigente(anioActual) { return this.#licencia.estaVigente(anioActual); }
  [AGREGAR_RENTA](r) { this.#rentas.push(r); }
  getRentas() { return [...this.#rentas]; }            // copia defensiva
  totalGastado() { return this.#rentas.reduce((s, r) => s + r.getTotal(), 0); }
  getNombre() { return this.#nombre; }
  getCorreo() { return this.#correo; }
  getLicencia() { return this.#licencia; }
  equals(o) { return o instanceof Cliente && o.getCorreo() === this.#correo; }
  toString() { return `${this.#nombre} <${this.#correo}> - Licencia ${this.#licencia}`; }
}

/* Renta: folio consecutivo compartido (static), aparta el vehículo */
export class Renta {
  static #contador = 0;
  #folio; #cliente; #vehiculo; #dias; #total; #activa;

  constructor(cliente, vehiculo, dias) {
    const costo = vehiculo.calcularCosto(dias);   // si falla, no cambia nada
    Renta.#contador++;
    this.#folio = "R-" + String(Renta.#contador).padStart(3, "0");
    this.#cliente = cliente;
    this.#vehiculo = vehiculo;
    this.#dias = dias;
    this.#total = costo;
    this.#activa = true;
    vehiculo[SET_DISPONIBLE](false);
    cliente[AGREGAR_RENTA](this);
  }

  devolver() {
    if (!this.#activa) throw new Error(`La renta ${this.#folio} ya fue devuelta`);
    this.#activa = false;
    this.#vehiculo[SET_DISPONIBLE](true);
  }

  static getTotalRentas() { return Renta.#contador; }
  // Solo para la demo: equivale a volver a ejecutar el programa desde cero.
  static reiniciarContador() { Renta.#contador = 0; }

  getFolio() { return this.#folio; }
  getCliente() { return this.#cliente; }
  getVehiculo() { return this.#vehiculo; }
  getDias() { return this.#dias; }
  getTotal() { return this.#total; }
  isActiva() { return this.#activa; }

  toString() {
    return `${this.#folio} | ${this.#cliente.getNombre()} | ${this.#vehiculo.getPlaca()} | ${this.#dias} días | ${dinero(this.#total)} | ${this.#activa ? "ACTIVA" : "DEVUELTA"}`;
  }
}

/* Agencia: agrupa vehículos y clientes y coordina las rentas */
export class Agencia {
  static ANIO_ACTUAL = 2026;
  #nombre; #vehiculos = []; #clientes = []; #rentas = [];

  constructor(nombre) { this.#nombre = nombre; }
  getNombre() { return this.#nombre; }

  agregarVehiculo(v) {
    if (this.#vehiculos.some((x) => x.equals(v))) {
      throw new RangeError("Ya existe un vehículo con la placa " + v.getPlaca());
    }
    this.#vehiculos.push(v);
  }

  registrarCliente(c) {
    if (this.#clientes.some((x) => x.equals(c))) {
      throw new RangeError("Ya existe un cliente con el correo " + c.getCorreo());
    }
    this.#clientes.push(c);
  }

  buscarVehiculo(placa) { return this.#vehiculos.find((v) => v.getPlaca() === placa) ?? null; }
  buscarCliente(correo) { return this.#clientes.find((c) => c.getCorreo() === correo) ?? null; }
  getVehiculos() { return [...this.#vehiculos]; }
  getClientes() { return [...this.#clientes]; }
  getRentas() { return [...this.#rentas]; }
  vehiculosDisponibles() { return this.#vehiculos.filter((v) => v.isDisponible()); }

  rentar(correo, placa, dias) {
    const cliente = this.buscarCliente(correo);
    if (cliente === null) throw new RangeError("No existe el cliente con correo " + correo);
    const vehiculo = this.buscarVehiculo(placa);
    if (vehiculo === null) throw new RangeError("No existe el vehículo con placa " + placa);
    if (!vehiculo.isDisponible()) throw new Error("El vehículo " + placa + " no está disponible");
    if (!cliente.licenciaVigente(Agencia.ANIO_ACTUAL)) {
      throw new Error("La licencia del cliente " + cliente.getNombre() + " está vencida");
    }
    const r = new Renta(cliente, vehiculo, dias);
    this.#rentas.push(r);   // la versión web guarda el historial para mostrarlo
    return r;
  }

  contarPorTipo() {
    let autos = 0, camionetas = 0;
    for (const v of this.#vehiculos) {
      if (v instanceof Auto) autos++;
      else if (v instanceof Camioneta) camionetas++;
    }
    return `Autos: ${autos} | Camionetas: ${camionetas}`;
  }
}

/* Main.java, paso por paso. Devuelve la agencia final; cada línea va a `imprimir`. */
export function ejecutarMain(imprimir) {
  Renta.reiniciarContador();
  const error = (e) => imprimir("Error: " + e.message, "error");
  const intenta = (f) => { try { f(); } catch (e) { error(e); } };

  const agencia = new Agencia("RutaFácil");
  agencia.agregarVehiculo(new Auto("ABC-123", "Nissan Versa", 500));
  agencia.agregarVehiculo(new Auto("DEF-456", "Chevrolet Aveo"));
  agencia.agregarVehiculo(new Camioneta("GHI-789", "Toyota Hilux", 900, 1000));
  agencia.registrarCliente(new Cliente("Ana", "ana@mail.com", "L-1001", 2028));
  agencia.registrarCliente(new Cliente("Luis", "luis@mail.com", "L-2002", 2025));

  imprimir("Cotización a 7 días:");
  for (const v of agencia.getVehiculos()) {
    imprimir(`  ${v.getTipo()} ${v.getPlaca()}: ${dinero(v.calcularCosto(7))}`);
  }

  const r1 = agencia.rentar("ana@mail.com", "ABC-123", 3);
  imprimir(String(r1));
  intenta(() => agencia.rentar("ana@mail.com", "ABC-123", 2));
  intenta(() => agencia.rentar("luis@mail.com", "GHI-789", 2));

  const r2 = agencia.rentar("ana@mail.com", "GHI-789", 2);
  imprimir(String(r2));

  const ana = agencia.buscarCliente("ana@mail.com");
  imprimir(String(ana));
  imprimir(`Rentas de Ana: ${ana.getRentas().length} | Total gastado: ${dinero(ana.totalGastado())}`);
  imprimir(String(agencia.buscarVehiculo("GHI-789")));

  imprimir("Disponibles ahora: " + agencia.vehiculosDisponibles().length);
  r1.devolver();
  imprimir(String(r1));
  imprimir("Disponibles tras devolver R-001: " + agencia.vehiculosDisponibles().length);
  intenta(() => r1.devolver());

  imprimir(agencia.contarPorTipo());

  intenta(() => agencia.agregarVehiculo(new Auto("ABC-123", "Otro")));
  intenta(() => new Auto("XYZ-000", "Prueba", -10));
  intenta(() => new Cliente("Pedro", "pedro-mail", "L-3000", 2030));

  intenta(() => agencia.rentar("ana@mail.com", "DEF-456", 0));
  imprimir("DEF-456 disponible: " + agencia.buscarVehiculo("DEF-456").isDisponible());
  imprimir("Rentas creadas (static): " + Renta.getTotalRentas());

  const copia = ana.getRentas(); copia.length = 0;   // equivale a ana.getRentas().clear()
  imprimir("Rentas de Ana tras clear(): " + ana.getRentas().length);
  imprimir("Mismo vehículo (equals por placa): " + new Auto("ABC-123", "Otro").equals(agencia.buscarVehiculo("ABC-123")));

  return agencia;
}
