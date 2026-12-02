(function () {
  var d = document.documentElement;
  try {
    var p = localStorage.getItem("kcq:theme");
    var t =
      p === "light"
        ? "light"
        : p === "system"
          ? matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : "dark";
    d.setAttribute("data-theme", t);
  } catch (e) {
    d.setAttribute("data-theme", "dark");
  }
})();
