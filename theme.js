(function () {
  var root = document.documentElement;
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  function read() {
    try {
      var v = localStorage.getItem("theme");
      return v === "dark" || v === "light" ? v : null;
    } catch (e) {
      return null;
    }
  }
  function write(v) {
    try { localStorage.setItem("theme", v); } catch (e) {}
  }
  function apply(t) {
    root.dataset.theme = t;
    var b = document.querySelector(".toggle");
    if (b) {
      var n = t === "light" ? "dark" : "light";
      b.textContent = n === "dark" ? "Dark" : "Light";
      b.setAttribute("aria-label", "Switch to " + n + " mode");
    }
  }
  apply(read() || (mq.matches ? "dark" : "light"));
  mq.addEventListener("change", function () {
    if (!read()) apply(mq.matches ? "dark" : "light");
  });
  document.addEventListener("DOMContentLoaded", function () {
    apply(root.dataset.theme);
    document.querySelector(".toggle").addEventListener("click", function () {
      var t = root.dataset.theme === "light" ? "dark" : "light";
      apply(t);
      write(t);
    });
  });
})();

