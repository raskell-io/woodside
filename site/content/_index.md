+++
title = "Woodside"
template = "index.html"
+++

```html
<head>
  <script src="woodside-head.js"></script>
  <link rel="stylesheet" href="woodside.css">
  <script type="module">
    import { init } from './woodside.js';
    init();
  </script>
</head>
<body>
  <div class="ws-shell" data-ws-shell>
    <header class="ws-titlebar">…</header>
    <nav class="ws-rail" data-ws-rail>…</nav>
    <aside class="ws-sidebar" data-ws-sidebar>…</aside>
    <main class="ws-page">…</main>
  </div>
</body>
```
