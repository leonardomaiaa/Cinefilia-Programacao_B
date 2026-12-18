// Cinefilia — frontend sem build (JS puro, rotas por hash).
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get token() { return localStorage.getItem("cf_token"); },
  get user() { try { return JSON.parse(localStorage.getItem("cf_user")); } catch { return null; } },
  set(t, u) { localStorage.setItem("cf_token", t); localStorage.setItem("cf_user", JSON.stringify(u)); },
  clear() { localStorage.removeItem("cf_token"); localStorage.removeItem("cf_user"); },
};

async function api(path, { method = "GET", body } = {}) {
  const headers = {}, isForm = body instanceof FormData; // FormData: o navegador define o Content-Type (multipart)
  if (body && !isForm) headers["Content-Type"] = "application/json";
  if (store.token) headers.Authorization = "Bearer " + store.token;
  const res = await fetch("/api" + path, { method, headers, body: isForm ? body : body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // O backend responde { error: { message } } e, no middleware de auth, { message }
    const msg = data.error?.message || data.message || "Erro inesperado (" + res.status + ")";
    if (res.status === 401 && store.token) { store.clear(); renderNav(); }
    throw new Error(msg);
  }
  return data;
}

let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
}

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
const poster = (m, cls = "") => m.poster_url
  ? `<img class="poster ${cls}" src="${esc(m.poster_url)}" alt="${esc(m.title)}" loading="lazy">`
  : `<div class="poster ${cls}">${esc(m.title)}</div>`;
// Pôster quebrado (ex.: links de exemplo do seed) vira um cartaz de texto
document.addEventListener("error", (e) => {
  const i = e.target;
  if (i.tagName === "IMG" && i.classList.contains("poster")) {
    const d = document.createElement("div");
    d.className = i.className; d.textContent = i.alt; i.replaceWith(d);
  }
}, true);

function renderNav() {
  const u = store.user, here = location.hash || "#/";
  const a = (h, t) => `<a href="${h}" class="${here.startsWith(h) && h !== "#/" ? "on" : ""}">${t}</a>`;
  $("#nav").innerHTML = a("#/", "Filmes") + (u
    ? a("#/diario", "Meu diário") + a("#/listas", "Listas") +
      `<span class="mu sm">${esc(u.name)}${u.is_admin ? " (admin)" : ""}</span><button class="btn link" data-act="logout">Sair</button>`
    : a("#/entrar", "Entrar") + `<a class="btn" href="#/cadastro">Criar conta</a>`);
}

const reviewCard = (r, { showMovie = false } = {}) => {
  const u = store.user, canDel = u && (u.id === r.user_id || u.is_admin);
  const who = showMovie
    ? `<a href="#/filmes/${r.movie_id}"><b>${esc(r.movie.title)}</b></a> <span class="mu sm">por ${esc(r.user.name)}</span>`
    : `<b>${esc(r.user.name)}</b>`;
  const [y, m, d] = (r.watched_date || "--").split("-");
  return `<article class="stub" id="r${r.id}">
    <div class="d"><b>${d || "–"}</b><span class="mu sm">${m ? new Date(`${y}-${m}-15`).toLocaleDateString("pt-BR", { month: "short" }) + " " + y : ""}</span></div>
    <div class="b"><div>${who}</div><div class="rate" aria-label="Nota ${r.rating} de 5">${stars(r.rating)}</div>
    ${r.text ? `<p>${esc(r.text)}</p>` : ""}
    <div class="row sm"><button class="btn link" data-act="comments" data-id="${r.id}">Comentários (${r.comments_count})</button>
    ${canDel ? `<button class="btn link" data-act="del-review" data-id="${r.id}">Excluir</button>` : ""}</div>
    <div class="cmbox" id="cm${r.id}" hidden></div></div></article>`;
};

const views = {
  async home() {
    const [movies, reviews] = await Promise.all([api("/movies"), api("/reviews?limit=8")]);
    const admin = store.user?.is_admin;
    return `<section class="hero"><h1>Seu diário de cinema</h1>
      <p>Registre o que assistiu, dê uma nota e guarde o que sentiu.</p></section>
      ${admin ? `<details class="card"><summary>Cadastrar filme</summary><form data-form="movie-new">
        <label>ID no TMDB</label><input name="tmdb_id" type="number" required>
        <label>Título</label><input name="title" required>
        <label>Ano de lançamento</label><input name="release_year" type="number" required>
        <label>Link do pôster (opcional)</label><input name="poster_url" type="url">
        <p class="err"></p><button class="btn">Cadastrar filme</button></form></details>` : ""}
      <h2>Filmes</h2>
      ${movies.length ? `<div class="grid">${movies.map((m) => `<a class="mv" href="#/filmes/${m.id}">${poster(m)}<h3>${esc(m.title)}</h3><span class="mu sm">${m.release_year ?? ""}</span></a>`).join("")}</div>` : `<p class="mu">Nenhum filme cadastrado ainda.</p>`}
      <h2>Últimas avaliações</h2>
      ${reviews.length ? reviews.map((r) => reviewCard(r, { showMovie: true })).join("") : `<p class="mu">Ainda não há avaliações.</p>`}`;
  },

  async movie(id) {
    const u = store.user;
    const [m, reviews, lists] = await Promise.all([api("/movies/" + id), api("/reviews?movie_id=" + id), u ? api("/lists") : []]);
    const today = new Date().toISOString().slice(0, 10);
    const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;
    return `<div class="detail">${poster(m)}<div><h1>${esc(m.title)}</h1>
      <p class="mu">${m.release_year ?? ""}${avg ? ` · nota média <span class="rate">${avg}★</span> (${reviews.length})` : ""}</p>
      ${u && lists.length ? `<form class="row" data-form="add-to-list" data-movie="${m.id}"><select name="list" style="width:auto" aria-label="Lista">${lists.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join("")}</select><button class="btn ghost">Adicionar à lista</button></form>` : ""}
      ${u?.is_admin ? `<form class="row" data-form="poster-upload" data-movie="${m.id}" style="margin-top:1rem">
          <input type="file" name="poster" accept="image/jpeg,image/png,image/webp" required aria-label="Imagem do pôster" style="width:auto;flex:1;min-width:0">
          <button class="btn ghost">Enviar pôster</button></form><p class="err"></p>
        <p>${m.poster_url ? `<button class="btn link" data-act="del-poster" data-id="${m.id}">Remover pôster</button>` : ""}
        <button class="btn link" data-act="del-movie" data-id="${m.id}">Excluir filme</button></p>` : ""}</div></div>
      <h2>Minha avaliação</h2>
      ${u ? `<form class="card" data-form="review-new" data-movie="${m.id}">
        <div class="stars" role="radiogroup" aria-label="Nota">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="s${n}" value="${n}"><label for="s${n}" title="${n}">★</label>`).join("")}</div>
        <label for="wd">Assisti em</label><input id="wd" name="watched_date" type="date" value="${today}" max="${today}">
        <label for="tx">Resenha</label><textarea id="tx" name="text" rows="4" placeholder="O que você achou?"></textarea>
        <p class="err"></p><button class="btn">Salvar avaliação</button></form>`
      : `<p class="mu"><a href="#/entrar">Entre</a> para avaliar este filme.</p>`}
      <h2>Avaliações</h2>
      ${reviews.length ? reviews.map((r) => reviewCard(r)).join("") : `<p class="mu">Seja a primeira pessoa a avaliar.</p>`}`;
  },

  async diary() {
    const u = store.user; if (!u) return redirect("#/entrar");
    const [reviews, st] = await Promise.all([api("/reviews?user_id=" + u.id + "&limit=100"), api(`/users/${u.id}/stats`)]);
    const groups = {};
    reviews.forEach((r) => { const k = (r.watched_date || "").slice(0, 7); (groups[k] ||= []).push(r); });
    const monthName = (k) => new Date(k + "-15").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const maxDist = Math.max(1, ...Object.values(st.rating_distribution)), maxMonth = Math.max(1, ...st.reviews_per_month.map((m) => m.count));
    const bar = (label, n, max) => `<div class="bar"><span>${label}</span><i><u style="width:${(n / max) * 100}%"></u></i><b>${n}</b></div>`;
    const trend = { subindo: "subindo", caindo: "caindo", "estável": "estável", insuficiente: "poucos dados" }[st.rating_trend];
    return `<h1>Diário de ${esc(u.name)}</h1>
      <div class="stats"><div><b>${st.total_reviews}</b>filmes assistidos</div><div><b>${st.average_rating ?? "–"}</b>nota média</div>
        <div><b class="tr">${trend}</b><span title="Média dos 3 últimos filmes comparada à dos anteriores (precisa de 4 avaliações)">tendência das notas</span></div></div>
      ${st.favorite_movie ? `<p>Favorito: <a href="#/filmes/${st.favorite_movie.id}"><b>${esc(st.favorite_movie.title)}</b></a> <span class="rate">${stars(st.favorite_movie.rating)}</span></p>` : ""}
      ${st.total_reviews ? `<div class="charts"><section class="card"><h3>Notas que você deu</h3>${[5, 4, 3, 2, 1].map((n) => bar(n + "★", st.rating_distribution[n], maxDist)).join("")}</section>
        <section class="card"><h3>Filmes por mês</h3>${st.reviews_per_month.map((m) => bar(monthName(m.month).replace(" de ", " "), m.count, maxMonth)).join("")}</section></div>` : ""}
      ${reviews.length ? Object.keys(groups).sort().reverse().map((k) => `<h2>${k ? monthName(k) : "Sem data"}</h2>${groups[k].map((r) => reviewCard(r, { showMovie: true })).join("")}`).join("")
        : `<p class="mu">Seu diário está vazio. <a href="#/">Escolha um filme</a> para fazer o primeiro registro.</p>`}`;
  },

  async lists() {
    if (!store.user) return redirect("#/entrar");
    const lists = await api("/lists");
    return `<h1>Minhas listas</h1>
      <form class="card" data-form="list-new" style="margin:1rem 0"><label>Nome da lista</label><input name="name" required placeholder="Quero assistir">
        <label>Descrição (opcional)</label><input name="description"><p class="err"></p><button class="btn">Criar lista</button></form>
      ${lists.length ? `<ul class="items">${lists.map((l) => `<li><a href="#/listas/${l.id}"><b>${esc(l.name)}</b></a><span class="mu sm">${l.items_count} filme(s)</span></li>`).join("")}</ul>` : `<p class="mu">Você ainda não tem listas.</p>`}`;
  },

  async list(id) {
    if (!store.user) return redirect("#/entrar");
    const [l, movies] = await Promise.all([api("/lists/" + id), api("/movies")]);
    const free = movies.filter((m) => !l.items.some((i) => i.movie_id === m.id));
    return `<h1>${esc(l.name)}</h1><p class="mu">${esc(l.description || "")}</p>
      ${l.items.length ? `<ul class="items">${l.items.map((i) => `<li><a href="#/filmes/${i.movie_id}">${i.position}. ${esc(i.movie.title)} <span class="mu">(${i.movie.release_year ?? ""})</span></a><button class="btn link" data-act="del-item" data-list="${l.id}" data-id="${i.id}">Remover</button></li>`).join("")}</ul>` : `<p class="mu">Lista vazia.</p>`}
      ${free.length ? `<form class="row" data-form="item-new" data-list="${l.id}" style="margin-top:1rem"><select name="movie_id" style="width:auto" aria-label="Filme">${free.map((m) => `<option value="${m.id}">${esc(m.title)}</option>`).join("")}</select><button class="btn ghost">Adicionar filme</button></form>` : ""}
      <p><button class="btn link" data-act="del-list" data-id="${l.id}">Excluir lista</button></p>`;
  },

  login: async () => authForm("login"),
  register: async () => authForm("register"),
};

function authForm(kind) {
  const reg = kind === "register";
  return `<h1>${reg ? "Criar conta" : "Entrar"}</h1><form class="card" data-form="${kind}" style="margin-top:1rem">
    ${reg ? `<label>Nome</label><input name="name" required autocomplete="name">` : ""}
    <label>E-mail</label><input name="email" type="email" required autocomplete="email">
    <label>Senha${reg ? " (mínimo de 8 caracteres)" : ""}</label><input name="password" type="password" required minlength="${reg ? 8 : 1}" autocomplete="${reg ? "new-password" : "current-password"}">
    <p class="err"></p><button class="btn">${reg ? "Criar conta" : "Entrar"}</button></form>
    <p class="mu">${reg ? `Já tem conta? <a href="#/entrar">Entrar</a>` : `Novo por aqui? <a href="#/cadastro">Criar conta</a>`}</p>`;
}

const redirect = (h) => { location.hash = h; return ""; };
const routes = [[/^\/$/, "home"], [/^\/filmes\/(\d+)$/, "movie"], [/^\/entrar$/, "login"], [/^\/cadastro$/, "register"],
  [/^\/diario$/, "diary"], [/^\/listas$/, "lists"], [/^\/listas\/(\d+)$/, "list"]];

let navId = 0; // descarta respostas antigas se o usuário já navegou para outra página
async function route() {
  const mine = ++navId;
  renderNav();
  const path = location.hash.slice(1) || "/";
  const hit = routes.map(([re, v]) => [re.exec(path), v]).find(([m]) => m);
  const app = $("#app");
  if (!hit) { app.innerHTML = `<h1>Página não encontrada</h1><p><a href="#/">Voltar para os filmes</a></p>`; return; }
  app.innerHTML = `<p class="mu">Carregando…</p>`;
  try {
    const html = await views[hit[1]](hit[0][1]);
    if (mine !== navId) return;
    if (html) app.innerHTML = html;
    window.scrollTo(0, 0);
  } catch (e) {
    if (mine !== navId) return;
    app.innerHTML = `<h1>Algo deu errado</h1><p class="err">${esc(e.message)}</p><p><a href="#/">Voltar para os filmes</a></p>`;
  }
}

// ---- Ações (cliques) ----
const acts = {
  logout() { store.clear(); renderNav(); if (location.hash === "#/" || !location.hash) route(); else location.hash = "#/"; },
  async "del-review"(b) { if (!confirm("Excluir esta avaliação?")) return; await api("/reviews/" + b.dataset.id, { method: "DELETE" }); toast("Avaliação excluída"); route(); },
  async "del-movie"(b) { if (!confirm("Excluir este filme e suas avaliações?")) return; await api("/movies/" + b.dataset.id, { method: "DELETE" }); toast("Filme excluído"); location.hash = "#/"; },
  async "del-poster"(b) { await api(`/movies/${b.dataset.id}/poster`, { method: "DELETE" }); toast("Pôster removido"); route(); },
  async "del-list"(b) { if (!confirm("Excluir esta lista?")) return; await api("/lists/" + b.dataset.id, { method: "DELETE" }); toast("Lista excluída"); location.hash = "#/listas"; },
  async "del-item"(b) { await api(`/lists/${b.dataset.list}/items/${b.dataset.id}`, { method: "DELETE" }); toast("Filme removido da lista"); route(); },
  async comments(b) {
    const box = $("#cm" + b.dataset.id);
    if (!box.hidden) { box.hidden = true; return; }
    await loadComments(b.dataset.id); box.hidden = false;
  },
  async "del-comment"(b) { await api("/comments/" + b.dataset.id, { method: "DELETE" }); await loadComments(b.dataset.review); },
};

async function loadComments(rid) {
  const u = store.user, box = $("#cm" + rid);
  const cs = await api(`/reviews/${rid}/comments`);
  box.innerHTML = cs.map((c) => `<div class="cm"><b class="sm">${esc(c.user.name)}</b>
    ${u && (u.id === c.user_id || u.is_admin) ? `<button class="btn link sm" data-act="del-comment" data-id="${c.id}" data-review="${rid}">Excluir</button>` : ""}
    <div>${esc(c.text)}</div></div>`).join("") || `<p class="mu sm">Sem comentários.</p>`;
  if (u) box.insertAdjacentHTML("beforeend", `<form class="row" data-form="comment-new" data-review="${rid}"><input name="text" required maxlength="2000" placeholder="Escreva um comentário" aria-label="Comentário" style="flex:1"><button class="btn ghost">Comentar</button></form><p class="err"></p>`);
  else box.insertAdjacentHTML("beforeend", `<p class="sm"><a href="#/entrar">Entre</a> para comentar.</p>`);
  const n = document.querySelector(`[data-act=comments][data-id="${rid}"]`);
  if (n) n.textContent = `Comentários (${cs.length})`;
}

// ---- Formulários ----
async function doLogin(email, password) {
  const r = await api("/auth/login", { method: "POST", body: { email, password } });
  store.set(r.token, r.user);
}
const forms = {
  async login(f) { await doLogin(f.email.value, f.password.value); toast("Bem-vindo de volta!"); location.hash = "#/"; },
  async register(f) {
    await api("/auth/register", { method: "POST", body: { name: f.name.value, email: f.email.value, password: f.password.value } });
    await doLogin(f.email.value, f.password.value); toast("Conta criada!"); location.hash = "#/";
  },
  async "poster-upload"(f) {
    const file = f.poster.files[0];
    if (!file) throw new Error("Escolha uma imagem");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Use uma imagem JPEG, PNG ou WebP");
    if (file.size > 5 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 5 MB");
    const data = new FormData(); data.append("poster", file);
    await api(`/movies/${f.dataset.movie}/poster`, { method: "PUT", body: data });
    toast("Pôster atualizado"); route();
  },
  async "movie-new"(f) {
    await api("/movies", { method: "POST", body: { tmdb_id: +f.tmdb_id.value, title: f.title.value, release_year: +f.release_year.value, poster_url: f.poster_url.value || null } });
    toast("Filme cadastrado"); route();
  },
  async "review-new"(f) {
    const rating = f.querySelector("[name=rating]:checked");
    if (!rating) throw new Error("Escolha uma nota de 1 a 5 estrelas");
    await api("/reviews", { method: "POST", body: { movie_id: +f.dataset.movie, rating: +rating.value, text: f.text.value, watched_date: f.watched_date.value || undefined } });
    toast("Avaliação salva"); route();
  },
  async "comment-new"(f) { await api(`/reviews/${f.dataset.review}/comments`, { method: "POST", body: { text: f.text.value } }); await loadComments(f.dataset.review); },
  async "list-new"(f) { await api("/lists", { method: "POST", body: { name: f.name.value, description: f.description.value } }); toast("Lista criada"); route(); },
  async "item-new"(f) { await api(`/lists/${f.dataset.list}/items`, { method: "POST", body: { movie_id: +f.movie_id.value } }); toast("Filme adicionado"); route(); },
  async "add-to-list"(f) { await api(`/lists/${f.list.value}/items`, { method: "POST", body: { movie_id: +f.dataset.movie } }); toast("Adicionado à lista"); },
};

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  try { await acts[b.dataset.act](b); } catch (err) { toast(err.message); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const err = f.querySelector(".err") || f.nextElementSibling, btn = f.querySelector("button");
  if (err) err.textContent = ""; btn.disabled = true;
  try { await forms[f.dataset.form](f); }
  catch (x) { if (err?.classList.contains("err")) err.textContent = x.message; else toast(x.message); }
  finally { btn.disabled = false; }
});
addEventListener("hashchange", route);
route();
