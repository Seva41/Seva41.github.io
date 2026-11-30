// Antes de pintar: idioma y vista activa (según el #), para que no parpadee. Va en un archivo aparte
// (no inline) porque la CSP del sitio solo permite scripts del propio dominio.
(function () {
  // Trusted Types: la CSP los exige sin políticas propias. La única excepción es el decodificador de correos de
  // Cloudflare (Email Obfuscation), que arma `<a href="…"></a>` con innerHTML para leer el href: se acepta solo
  // esa forma exacta (un enlace vacío, sin otros atributos ni etiquetas, y sin «:» para que no quepa ningún esquema). Cualquier otra cadena se rechaza.
  if (window.trustedTypes && trustedTypes.createPolicy) {
    try {
      trustedTypes.createPolicy('default', {
        createHTML: function (s) { return /^<a href="[^"<>:]*"><\/a>$/.test(s) ? s : null; },
      });
    } catch (e) {}
  }
  var d = document.documentElement, l = 'es';
  try { l = localStorage.getItem('idiomaSeleccionado'); } catch (e) {}
  if (l !== 'en') l = 'es'; // solo es/en: un valor raro (con espacios) haría fallar classList.add
  var vistas = ['inicio', 'syncdisp', 'experiencia', 'proyectos', 'sobre-mi', 'contacto'];
  var alias = { intro: 'inicio', about: 'sobre-mi', experience: 'experiencia', skills: 'sobre-mi', habilidades: 'sobre-mi', reconocimientos: 'sobre-mi', contact: 'contacto' };
  var v = '';
  try { v = decodeURIComponent(location.hash.slice(1)); } catch (e) {} // un # malformado (p. ej. #%E0) lanza URIError
  v = alias[v] || v;
  d.classList.add('lang-' + l, 'js');
  d.lang = l;
  d.setAttribute('data-view', vistas.indexOf(v) >= 0 ? v : 'inicio');
  // Si main.js no llega a correr, se vuelve a la versión sin JS (todas las vistas a la vista).
  setTimeout(function () { if (!window.__mainOk) d.classList.remove('js'); }, 3000);
})();
