(function () {
  const cfg = window.SEARCH_CONFIG;
  const $ = (s) => document.querySelector(s);

  const home = $("#home");
  const resultsView = $("#results-view");
  const list = $("#result-list");
  const featured = $("#featured");
  const meta = $("#meta");
  const empty = $("#empty");
  const loading = $("#loading");
  let timer = null;

  cfg.yokai.forEach((y, i) => (y.no = i + 1));
  const byId = Object.fromEntries(cfg.yokai.map((y) => [y.id, y]));

  // ---- 초기 세팅 ----
  document.title = cfg.siteName;
  document.querySelectorAll("[data-site-name]").forEach((el) => (el.textContent = cfg.siteName));
  document.querySelectorAll("[data-tagline]").forEach((el) => (el.textContent = cfg.tagline));
  $("#suggestions").append(...chips(cfg.suggestions));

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

  // 태그 클릭 → 해당 태그로 검색
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-q]");
    if (t) go(t.dataset.q);
  });

  window.addEventListener("popstate", render);

  // ---- 검색 ----
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, "");

  function search(query) {
    const q = norm(query);
    if (!q) return null;

    for (const c of cfg.custom || []) {
      if (c.keywords.some((k) => norm(k) === q)) {
        return { title: c.title, items: c.ids.map((id) => byId[id]).filter(Boolean), top: null };
      }
    }

    if (cfg.allKeywords.some((k) => norm(k) === q)) {
      return { title: "화도백귀야행 수록 요괴 전체", items: cfg.yokai, top: null };
    }

    const isTag = cfg.yokai.some((y) => y.tags.some((t) => norm(t) === q));
    const scored = [];
    for (const y of cfg.yokai) {
      const names = [y.name, y.jp, y.reading, y.id, ...(y.aliases || [])].map(norm);
      let s = 0;
      for (const n of names) {
        if (n === q) s = Math.max(s, 100);
        else if (q.length >= 2 && q.includes(n) && n.length >= 2) s = Math.max(s, 80);
        else if (!isTag && q.length >= 2 && n.includes(q)) s = Math.max(s, 60);
      }
      for (const t of y.tags.map(norm)) {
        if (t === q) s = Math.max(s, 40);
        else if (q.includes(t)) s = Math.max(s, 30);
      }
      if (!s && q.length >= 2 && norm(y.desc).includes(q)) s = 10;
      if (s) scored.push({ y, s });
    }
    if (!scored.length) return null;

    scored.sort((a, b) => b.s - a.s || a.y.no - b.y.no);
    // 대표 결과: 이름 일치(80+)이거나, 부분 일치가 단 하나일 때
    const top = scored[0].s >= 80 || (scored[0].s >= 60 && !(scored[1] && scored[1].s >= 60)) ? scored[0].y : null;
    let items = scored.map((x) => x.y);

    // 이름으로 찾은 경우: 대표 결과 + 같은 특징을 가진 요괴를 '관련 요괴'로
    if (top) {
      items = items.filter((y) => y !== top);
      if (items.length < 3) {
        const related = cfg.yokai
          .filter((y) => y !== top && !items.includes(y))
          .map((y) => ({ y, n: y.tags.filter((t) => top.tags.includes(t)).length }))
          .filter((x) => x.n > 0)
          .sort((a, b) => b.n - a.n || a.y.no - b.y.no)
          .slice(0, 6 - items.length)
          .map((x) => x.y);
        items = items.concat(related);
      }
    }
    return { title: null, items, top };
  }

  // ---- 화면 전환 ----
  function go(query) {
    query = String(query).trim();
    if (!query) return;
    history.pushState(null, "", "?q=" + encodeURIComponent(query));
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    clearTimeout(timer);
    const query = (new URLSearchParams(location.search).get("q") || "").trim();

    if (!query) {
      resultsView.hidden = true;
      home.hidden = false;
      document.title = cfg.siteName;
      const input = home.querySelector("input");
      input.value = "";
      input.focus();
      return;
    }

    home.hidden = true;
    resultsView.hidden = false;
    document.title = `${query} - ${cfg.siteName}`;
    resultsView.querySelector("input").value = query;

    list.innerHTML = "";
    featured.innerHTML = "";
    meta.textContent = "";
    empty.hidden = true;
    loading.hidden = false;

    timer = setTimeout(() => show(query), cfg.delayMs || 0);
  }

  function show(query) {
    loading.hidden = true;
    const res = search(query);

    if (!res) {
      empty.hidden = false;
      empty.innerHTML = `<strong>‘${esc(query)}’</strong>${esc(cfg.noResultMessage)}`;
      const box = document.createElement("div");
      box.className = "suggestions";
      box.append(...chips(cfg.suggestions));
      empty.appendChild(box);
      return;
    }

    const count = res.items.length + (res.top ? 1 : 0);
    const secs = (0.1 + Math.random() * 0.3).toFixed(2);
    meta.innerHTML = res.title
      ? `<strong>${esc(res.title)}</strong> · ${count}종 (${secs}초)`
      : `<strong>‘${esc(query)}’</strong> 검색 결과 ${count}종 (${secs}초)`;

    if (res.top) {
      const y = res.top;
      featured.innerHTML = `
        <article class="featured">
          <div class="plate">${esc(y.jp)}<span class="no">No.${y.no}</span></div>
          <div>
            <span class="label">百鬼夜行 · 第${y.no}</span>
            <h2>${esc(y.name)}<span class="reading">${esc(y.reading)}</span></h2>
            <p class="desc">${highlight(y.desc, query)}</p>
            ${tagsHtml(y)}
            <a class="more" href="${cfg.detailBase}${encodeURIComponent(y.id)}" target="_blank" rel="noopener">상세 정보 보기 ↗</a>
          </div>
        </article>
        ${res.items.length ? `<span class="label">관련 요괴</span>` : ""}`;
    }

    res.items.forEach((y, i) => {
      const li = document.createElement("li");
      li.className = "card";
      li.style.animationDelay = Math.min(i, 12) * 50 + "ms";
      li.innerHTML = `
        <div class="plate">${esc(y.jp)}<span class="no">No.${y.no}</span></div>
        <div class="body">
          <h3>${esc(y.name)}<span class="reading">${esc(y.reading)}</span></h3>
          <p class="desc">${highlight(y.desc, query)}</p>
          ${tagsHtml(y)}
          <a class="more" href="${cfg.detailBase}${encodeURIComponent(y.id)}" target="_blank" rel="noopener">상세 정보 ↗</a>
        </div>`;
      list.appendChild(li);
    });
  }

  // ---- 헬퍼 ----
  function chips(words) {
    return words.map((w) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = w;
      b.dataset.q = w;
      return b;
    });
  }

  function tagsHtml(y) {
    return `<div class="tags">${y.tags.map((t) => `<button type="button" class="tag" data-q="${esc(t)}">${esc(t)}</button>`).join("")}</div>`;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function highlight(text, query) {
    const q = String(query).trim();
    const safe = esc(text);
    if (q.length < 1) return safe;
    const re = new RegExp(`(${esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }

  render();
})();
