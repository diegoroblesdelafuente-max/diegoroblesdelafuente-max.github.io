// Aparición suave de las secciones al hacer scroll. Sin dependencias, sin cookies, sin peticiones a terceros.
(function () {
  "use strict";
  var anio = document.getElementById("anio");
  if (anio) anio.textContent = String(new Date().getFullYear());
  // Filtro de proyectos por área
  var barra = document.querySelector(".filtros");
  if (barra) {
    var botones = barra.querySelectorAll("button");
    var tarjetas = document.querySelectorAll(".rejilla .tarjeta");
    var conteo = document.getElementById("conteo");
    barra.hidden = false;
    barra.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      var f = b.getAttribute("data-filtro"), n = 0;
      botones.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      tarjetas.forEach(function (t) {
        var ver = f === "todos" || (" " + t.getAttribute("data-areas") + " ").indexOf(" " + f + " ") !== -1;
        t.hidden = !ver;
        if (ver) { n++; t.classList.add("visto"); }
      });
      if (conteo) conteo.textContent = n + (n === 1 ? " proyecto" : " proyectos");
    });
  }
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js");
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".aparece").forEach(function (el) { obs.observe(el); });
})();
