(function () {
  const cfg = window.SEARCH_CONFIG;
  const $ = (s) => document.querySelector(s);

  const home = $("#home");
  const resultsView = $("#results-view");
  const list = $("#result-list");
  const meta = $("#meta");
  const empty = $("#empty");
  const loading = $("#loading");
  let timer = null;

  // ---- 초기 세팅 ----
  document.title = cfg.siteName;
  document.querySelectorAll("[data-site-name]").forEach((el) => (el.textContent = cfg.siteName));

  const sugBox = $("#suggestions");
  cfg.suggestions.forEach((word) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = word;
    b.addEventListener("click", () => go(word));
    sugBox.appendChild(b);
  });

  document.querySelectorAll("[data-search-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      go(form.q.value);
    });
  });

  $("[data-home-link]").addEventListener("click", (e) => {
    e.preventDefault();
    history.pushState(null, "", location.pathname);
    render();
  });

  window.addEventListener("popstate", render);

  // ---- 매칭 ----
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, "");

  function findEntry(query) {
    const q = norm(query);
    if (!q) return null;
    let best = null;
    let bestScore = 0;
    for (const entry of cfg.entries) {
      for (const kw of entry.keywords) {
        const k = norm(kw);
        let score = 0;
        if (k === q) score = 3;                              // 완전 일치
        else if (q.includes(k)) score = 2 + k.length / 1000; // 검색어에 키워드 포함 (긴 키워드 우선)
        else if (q.length >= 2 && k.includes(q)) score = 1;  // 키워드의 일부만 입력
        if (score > bestScore) { bestScore = score; best = entry; }
      }
    }
    return best;
  }

  // ---- 화면 전환 ----
  function go(query) {
    query = query.trim();
    if (!query) return;
    history.pushState(null, "", "?q=" + encodeURIComponent(query));
    render();
  }

  function render() {
    clearTimeout(timer);
    const query = (new URLSearchParams(location.search).get("q") || "").trim();

    if (!query) {
      resultsView.hidden = true;
      home.hidden = false;
      document.title = cfg.siteName;
      home.querySelector("input").value = "";
      home.querySelector("input").focus();
      return;
    }

    home.hidden = true;
    resultsView.hidden = false;
    document.title = `${query} - ${cfg.siteName}`;
    resultsView.querySelector("input").value = query;

    list.innerHTML = "";
    meta.textContent = "";
    empty.hidden = true;
    loading.hidden = false;

    timer = setTimeout(() => showResults(query), cfg.delayMs || 0);
  }

  function showResults(query) {
    loading.hidden = true;
    const entry = findEntry(query);

    if (!entry) {
      empty.hidden = false;
      empty.innerHTML = `<strong>${esc(query)}</strong>에 대한 ${esc(cfg.noResultMessage)}`;
      return;
    }

    const secs = (0.2 + Math.random() * 0.4).toFixed(2);
    meta.textContent = `검색결과 약 ${entry.results.length}개 (${secs}초)`;

    entry.results.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "result";
      li.style.animationDelay = i * 70 + "ms";
      li.innerHTML = `
        <div class="url">${esc(r.url)}</div>
        <a class="title" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>
        <p>${highlight(esc(r.description), entry.keywords)}</p>`;
      list.appendChild(li);
    });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function highlight(html, keywords) {
    const parts = keywords
      .map((k) => esc(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .sort((a, b) => b.length - a.length);
    return html.replace(new RegExp(`(${parts.join("|")})`, "gi"), "<mark>$1</mark>");
  }

  render();
})();
