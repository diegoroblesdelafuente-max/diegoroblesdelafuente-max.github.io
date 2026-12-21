// Aparición suave de las secciones al hacer scroll. Sin dependencias, sin cookies, sin peticiones a terceros.
(function () {
  "use strict";
  var anio = document.getElementById("anio");
  if (anio) anio.textContent = String(new Date().getFullYear());
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js");
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".aparece").forEach(function (el) { obs.observe(el); });
})();
