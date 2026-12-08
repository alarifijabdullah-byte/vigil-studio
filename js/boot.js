/* Runs before first paint: marks that scripts are on, and that motion is allowed. */
(function () {
  var h = document.documentElement;
  h.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    h.classList.add('motion');
    /* if the main script never arrives, show everything instead of leaving it hidden */
    setTimeout(function () { if (!window.VIGIL_APP) h.classList.remove('motion'); }, 4000);
  }
})();
