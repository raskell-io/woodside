/* Woodside head script. Load it as a classic, blocking <script> in <head>, before the stylesheet,
   so persisted preferences apply before the first paint and nothing animates or flashes on load.
   Server-rendered apps can instead read the woodside_* cookies and render the attributes themselves. */
(function () {
  var root = document.documentElement;
  function read(key) {
    try {
      var v = localStorage.getItem(key);
      if (v !== null) return v;
    } catch (e) { /* storage unavailable */ }
    var name = key.replace(/[^A-Za-z0-9_-]/g, '_') + '=';
    var parts = document.cookie.split('; ');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(name) === 0) return decodeURIComponent(parts[i].slice(name.length));
    }
    return null;
  }
  var sidebar = read('woodside.sidebar');
  if (sidebar === 'collapsed' || sidebar === 'expanded') root.setAttribute('data-sidebar', sidebar);
  var theme = read('woodside.theme');
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
})();
