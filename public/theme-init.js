(function () {
  try {
    var choice = localStorage.getItem("todo-priority-app:theme");
    var light =
      choice === "light" ||
      (choice === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
    document.documentElement.dataset.theme = light ? "winter" : "night";
  } catch (e) {
    /* Stockage bloqué : le thème sombre par défaut reste actif. */
  }
})();
