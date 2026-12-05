(function () {
  "use strict";
  const DATA = window.DATA;
  const state = { q: "", cat: "", rentOnly: false };
  const grid = document.getElementById("grid");
  const catsNav = document.getElementById("cats");
  const searchInput = document.getElementById("search");
  const rentToggle = document.getElementById("rent-toggle");
  const resultCount = document.getElementById("result-count");
  const emptyBox = document.getElementById("empty");
  const modal = document.getElementById("modal");

  const allItems = [];
  DATA.categories.forEach(function (cat) {
    cat.items.forEach(function (item) {
      allItems.push(Object.assign({ cat: cat.name, game: cat.game }, item));
    });
  });

  document.getElementById("notice-text").textContent = DATA.notice;
  const rentCount = allItems.filter(function (x) { return x.rentable; }).length;
  document.getElementById("stats").textContent =
    "· " + allItems.length + " 套 / " + rentCount + " 可外租";

  function buildChips() {
    const frag = document.createDocumentFragment();
    const all = document.createElement("button");
    all.className = "chip active";
    all.type = "button";
    all.dataset.cat = "";
    all.innerHTML = "全部<span class='n'>" + allItems.length + "</span>";
    frag.appendChild(all);
    DATA.categories.forEach(function (cat) {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.dataset.cat = cat.name;
      chip.innerHTML = escapeHtml(cat.name) + "<span class='n'>" + cat.items.length + "</span>";
      frag.appendChild(chip);
    });
    catsNav.appendChild(frag);
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function matches(item) {
    if (state.cat && item.cat !== state.cat) return false;
    if (state.rentOnly && !item.rentable) return false;
    if (state.q) {
      const hay = (item.name + " " + item.skin + " " + item.cat + " " + item.game).toLowerCase();
      const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (let i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) return false;
      }
    }
    return true;
  }

  function cardNode(item) {
    const card = document.createElement("button");
    card.className = "card";
    card.type = "button";
    card.dataset.id = item.id;
    const skinText = item.skin && item.skin !== "原皮" ? item.skin : (item.skin === "原皮" ? "原皮" : "");
    let imgHtml;
    if (item.img) {
      imgHtml = "<img class='card-img' loading='lazy' decoding='async' src='img/" + item.id +
        ".jpg' alt='" + escapeHtml(item.name + (skinText ? " " + skinText : "")) + " COS'>";
    } else {
      imgHtml = "<div class='card-ph'><span>" + escapeHtml(item.name.slice(0, 2)) +
        "</span><small>图片待补</small></div>";
    }
    let badges = "";
    if (item.size) badges += "<span class='badge badge-size'>" + escapeHtml(item.size) + "</span>";
    if (item.rentable) badges += "<span class='badge badge-rent'>可外租</span>";
    card.innerHTML = imgHtml +
      "<div class='card-body'>" +
      "<div class='card-name'>" + escapeHtml(item.name) + "</div>" +
      (skinText ? "<div class='card-skin'>" + escapeHtml(skinText) + "</div>" : "") +
      "<div class='card-cat'>" + escapeHtml(item.cat) + "</div>" +
      "<div class='badges'>" + badges + "</div>" +
      "</div>";
    return card;
  }

  function render() {
    const list = allItems.filter(matches);
    grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    list.forEach(function (item) { frag.appendChild(cardNode(item)); });
    grid.appendChild(frag);
    emptyBox.hidden = list.length > 0;
    resultCount.textContent = "共 " + list.length + " 套" +
      (state.cat ? " · " + state.cat : "") + (state.rentOnly ? " · 可外租" : "");
  }

  function openModal(item) {
    const img = document.getElementById("modal-img");
    if (item.img) {
      img.src = "img/" + item.id + ".jpg";
      img.alt = item.name + " COS";
      img.style.display = "";
    } else {
      img.removeAttribute("src");
      img.style.display = "none";
    }
    document.getElementById("modal-title").textContent = item.name;
    document.getElementById("modal-sub").textContent =
      (item.skin ? item.skin + " · " : "") + item.cat;
    let badges = "<span class='badge badge-cat'>" + escapeHtml(item.cat) + "</span>";
    if (item.size) badges += "<span class='badge badge-size'>尺码 " + escapeHtml(item.size) + "</span>";
    badges += item.rentable
      ? "<span class='badge badge-rent'>可外租</span>"
      : "<span class='badge badge-cat'>仅到店</span>";
    document.getElementById("modal-badges").innerHTML = badges;
    document.getElementById("modal-rent").textContent = item.rentable
      ? "可外租：需押金，当天 22:00 前归还。到店前请先确认角色是否被预订。"
      : "该套仅到店使用，不接受外租。到店前请先确认角色是否被预订。";
    document.getElementById("modal-link").href =
      "https://www.bing.com/images/search?q=" + encodeURIComponent(item.query);
    modal.hidden = false;
    document.body.classList.add("locked");
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("locked");
  }

  catsNav.addEventListener("click", function (ev) {
    const chip = ev.target.closest(".chip");
    if (!chip) return;
    state.cat = chip.dataset.cat;
    catsNav.querySelectorAll(".chip").forEach(function (c) {
      c.classList.toggle("active", c === chip);
    });
    render();
  });

  let timer = null;
  searchInput.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      state.q = searchInput.value.trim();
      render();
    }, 150);
  });

  rentToggle.addEventListener("click", function () {
    state.rentOnly = !state.rentOnly;
    rentToggle.setAttribute("aria-pressed", String(state.rentOnly));
    render();
  });

  grid.addEventListener("click", function (ev) {
    const card = ev.target.closest(".card");
    if (!card) return;
    const item = allItems.find(function (x) { return x.id === Number(card.dataset.id); });
    if (item) openModal(item);
  });

  modal.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !modal.hidden) closeModal();
  });

  buildChips();
  render();

  const backtop = document.getElementById("backtop");
  window.addEventListener("scroll", function () {
    backtop.hidden = window.scrollY < 600;
  }, { passive: true });
  backtop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
