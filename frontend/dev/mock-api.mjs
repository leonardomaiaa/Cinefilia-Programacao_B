// API falsa em memória, com o mesmo contrato do backend (rotas, status, mensagens e formato de erro).
// Serve para desenvolver/testar o frontend sem Postgres. Uso: PORT=3000 node dev/mock-api.mjs
import http from "node:http";
import { computeStats } from "../../backend/src/users/stats.ts"; // o mesmo cálculo do backend real

const db = {
  users: [{ id: 1, name: "Leonardo", email: "leonardo@example.com", password: "admin1234", is_admin: true },
          { id: 2, name: "Amigo Teste", email: "amigo@example.com", password: "amigo1234", is_admin: false }],
  movies: [{ id: 1, tmdb_id: 27205, title: "A Origem", release_year: 2010, poster_url: "https://image.tmdb.org/t/p/w500/example1.jpg" },
           { id: 2, tmdb_id: 155, title: "Batman: O Cavaleiro das Trevas", release_year: 2008, poster_url: "https://image.tmdb.org/t/p/w500/example2.jpg" },
           { id: 3, tmdb_id: 496243, title: "Parasita", release_year: 2019, poster_url: null }],
  reviews: [{ id: 1, user_id: 1, movie_id: 1, rating: 5, text: "Um dos melhores filmes que já vi.", watched_date: "2026-08-01" },
            { id: 2, user_id: 1, movie_id: 2, rating: 4, text: "Ótimo, mas achei um pouco longo.", watched_date: "2026-08-10" },
            { id: 3, user_id: 2, movie_id: 3, rating: 5, text: "Roteiro impecável.", watched_date: "2026-08-15" }],
  comments: [{ id: 1, review_id: 1, user_id: 2, text: "Concordo! Aquele final me deixou pensando por dias." }],
  lists: [{ id: 1, user_id: 1, name: "Favoritos de todos os tempos", description: "Filmes que eu assistiria de novo." }],
  items: [{ id: 1, list_id: 1, user_id: 1, movie_id: 1, position: 1 }],
  seq: { user: 3, movie: 4, review: 4, comment: 2, list: 2, item: 2 },
};
class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }
const user = (id) => db.users.find((u) => u.id === id);
const movie = (id) => db.movies.find((m) => m.id === id);
const mReview = (r) => ({ ...r, comments_count: db.comments.filter((c) => c.review_id === r.id).length, user: { id: r.user_id, name: user(r.user_id).name },
  movie: { id: r.movie_id, title: movie(r.movie_id).title, poster_url: movie(r.movie_id).poster_url } });
const mComment = (c) => ({ ...c, user: { id: c.user_id, name: user(c.user_id).name } });
const mItem = (i) => ({ ...i, movie: { id: i.movie_id, title: movie(i.movie_id).title, release_year: movie(i.movie_id).release_year, poster_url: movie(i.movie_id).poster_url } });
const mList = (l) => ({ ...l, items_count: db.items.filter((i) => i.list_id === l.id).length });
const withItems = (l) => ({ ...mList(l), items: db.items.filter((i) => i.list_id === l.id).sort((a, b) => a.position - b.position).map(mItem) });
const id = (v, label) => { const n = Number(v); if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${label} inválido. Deve ser um número inteiro positivo`); return n; };
const req = (v, f) => { if (typeof v !== "string" || !v.trim()) throw new HttpError(400, `O campo '${f}' é obrigatório`); return v.trim(); };
const rating = (v) => { if (!Number.isInteger(v) || v < 1 || v > 5) throw new HttpError(400, "A nota (rating) deve ser um número inteiro de 1 a 5"); return v; };

function auth(r) {
  const t = r.headers.authorization?.startsWith("Bearer ") ? r.headers.authorization.slice(7) : null;
  if (!t) throw Object.assign(new HttpError(401, "Token não informado"), { flat: true });
  const u = user(Number(Buffer.from(t, "base64").toString().split(":")[1]));
  if (!u) throw Object.assign(new HttpError(401, "Token inválido ou expirado"), { flat: true });
  return u;
}
const admin = (u) => { if (!u.is_admin) throw new HttpError(403, "Acesso restrito a administradores"); };
const ownList = (u, lid) => { const l = db.lists.find((x) => x.id === lid); if (!l || l.user_id !== u.id) throw new HttpError(404, "Lista não encontrada"); return l; };
const findReview = (rid) => db.reviews.find((r) => r.id === rid) ?? (() => { throw new HttpError(404, "Avaliação não encontrada"); })();

const imageMime = (b) => (b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x89 && b[1] === 0x50 ? "image/png" : b.subarray(0, 4).toString() === "RIFF" ? "image/webp" : null);
function uploadedFile(raw, ctype) { // extrai o arquivo do campo "poster" de um multipart/form-data
  const bd = /boundary=(.+)$/.exec(ctype ?? "")?.[1]; if (!bd) return null;
  const s = raw.indexOf("--" + bd), h = raw.indexOf("\r\n\r\n", s), e = raw.indexOf("\r\n--" + bd, h);
  if (s < 0 || h < 0 || e < 0 || !raw.subarray(s, h).toString().includes('name="poster"')) return null;
  return raw.subarray(h + 4, e);
}
const routes = [];
const on = (m, p, fn) => routes.push([m, new RegExp("^" + p.replace(/:\w+/g, "(\\d+|[^/]+)") + "$"), fn]);

on("POST", "/api/auth/register", ({ body }) => {
  if (!body.name || !body.email || !body.password) throw new HttpError(400, "Preencha todos os campos");
  const email = req(body.email, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "E-mail inválido");
  if (body.password.length < 8) throw new HttpError(400, "A senha deve ter pelo menos 8 caracteres");
  if (db.users.some((u) => u.email === email)) throw new HttpError(409, "E-mail já cadastrado");
  const u = { id: db.seq.user++, name: req(body.name, "name"), email, password: body.password, is_admin: false };
  db.users.push(u);
  return [201, { message: "Usuário cadastrado com sucesso!", user: u.name }];
});
on("POST", "/api/auth/login", ({ body }) => {
  if (!body.email || !body.password) throw new HttpError(400, "Informe e-mail e senha");
  const u = db.users.find((x) => x.email === body.email.trim().toLowerCase());
  if (!u || u.password !== body.password) throw new HttpError(401, "E-mail ou senha incorretos");
  return [200, { message: "Login realizado com sucesso!", user: { id: u.id, name: u.name, email: u.email, is_admin: u.is_admin }, token: Buffer.from("u:" + u.id).toString("base64") }];
});
on("GET", "/api/movies", () => [200, db.movies]);
on("GET", "/api/movies/:id", ({ p }) => [200, movie(id(p[0], "ID do filme")) ?? (() => { throw new HttpError(404, "ID do filme não existente no banco de dados"); })()]);
on("POST", "/api/movies", ({ r, body }) => {
  admin(auth(r));
  if (!body.tmdb_id || !body.title || !body.release_year) throw new HttpError(400, "Campos obrigatórios ausentes");
  if (db.movies.some((m) => m.tmdb_id === Number(body.tmdb_id))) throw new HttpError(409, "Filme já existe dentro do banco de dados");
  const m = { id: db.seq.movie++, tmdb_id: Number(body.tmdb_id), title: body.title, release_year: Number(body.release_year), poster_url: body.poster_url ?? null };
  db.movies.push(m); return [201, { message: "Registro do filme criado com sucesso!", movie: m }];
});
on("PUT", "/api/movies/:id/poster", ({ r, p, raw }) => {
  admin(auth(r)); const m = movie(id(p[0], "ID do filme")); if (!m) throw new HttpError(404, "ID do filme não existente no banco de dados");
  const f = uploadedFile(raw, r.headers["content-type"]); if (!f) throw new HttpError(400, "Envie a imagem no campo 'poster' (multipart/form-data)");
  if (f.length > 5 * 1024 * 1024) throw new HttpError(413, "A imagem deve ter no máximo 5 MB");
  const mime = imageMime(f); if (!mime) throw new HttpError(400, "Formato de imagem inválido. Envie um arquivo JPEG, PNG ou WebP");
  m.poster_url = `data:${mime};base64,${f.toString("base64")}`; // o mock guarda a imagem na própria URL
  return [200, { message: "Pôster do filme atualizado com sucesso", movie: m }];
});
on("DELETE", "/api/movies/:id/poster", ({ r, p }) => {
  admin(auth(r)); const m = movie(id(p[0], "ID do filme")); if (!m) throw new HttpError(404, "ID do filme não existente no banco de dados");
  m.poster_url = null; return [200, { message: "Pôster do filme removido com sucesso", movie: m }];
});
on("GET", "/api/users/:id/stats", ({ r, p }) => {
  const u = auth(r), uid = id(p[0], "ID do usuário");
  if (!u.is_admin && u.id !== uid) throw new HttpError(403, "Você só pode acessar a sua própria conta");
  if (!user(uid)) throw new HttpError(404, "Usuário não encontrado");
  return [200, computeStats(db.reviews.filter((x) => x.user_id === uid).map((x) => ({ movie_id: x.movie_id, movie_title: movie(x.movie_id).title, rating: x.rating, watched_date: x.watched_date })))];
});
on("DELETE", "/api/movies/:id", ({ r, p }) => {
  admin(auth(r)); const m = movie(id(p[0], "ID")); if (!m) throw new HttpError(404, "ID do filme não existente no banco de dados");
  db.movies = db.movies.filter((x) => x !== m); db.reviews = db.reviews.filter((x) => x.movie_id !== m.id); db.items = db.items.filter((x) => x.movie_id !== m.id);
  return [200, { message: "Filme removido do banco de dados com sucesso", tmdb_id: m.tmdb_id }];
});
on("GET", "/api/reviews", ({ q }) => {
  let rs = db.reviews.filter((r) => (!q.get("movie_id") || r.movie_id === id(q.get("movie_id"), "Parâmetro 'movie_id'")) && (!q.get("user_id") || r.user_id === id(q.get("user_id"), "Parâmetro 'user_id'")));
  rs = rs.sort((a, b) => (b.watched_date ?? "").localeCompare(a.watched_date ?? "") || b.id - a.id);
  return [200, rs.slice(Number(q.get("offset") ?? 0), Number(q.get("offset") ?? 0) + Number(q.get("limit") ?? 50)).map(mReview)];
});
on("POST", "/api/reviews", ({ r, body }) => {
  const u = auth(r); const mid = id(body.movie_id, "movie_id"); const rt = rating(body.rating);
  if (body.watched_date != null && !/^\d{4}-\d{2}-\d{2}$/.test(body.watched_date)) throw new HttpError(400, "O campo 'watched_date' deve estar no formato YYYY-MM-DD");
  if (!movie(mid)) throw new HttpError(404, "Filme não encontrado");
  const rv = { id: db.seq.review++, user_id: u.id, movie_id: mid, rating: rt, text: body.text?.trim() || null, watched_date: body.watched_date ?? new Date().toISOString().slice(0, 10) };
  db.reviews.push(rv); return [201, { message: "Avaliação criada com sucesso", review: mReview(rv) }];
});
on("DELETE", "/api/reviews/:id", ({ r, p }) => {
  const u = auth(r); const rv = findReview(id(p[0], "ID da avaliação"));
  if (rv.user_id !== u.id && !u.is_admin) throw new HttpError(403, "Você só pode remover as suas próprias avaliações");
  db.reviews = db.reviews.filter((x) => x !== rv); db.comments = db.comments.filter((c) => c.review_id !== rv.id);
  return [200, { message: "Avaliação removida com sucesso" }];
});
on("GET", "/api/reviews/:id/comments", ({ p }) => { findReview(id(p[0], "ID da avaliação")); return [200, db.comments.filter((c) => c.review_id === +p[0]).map(mComment)]; });
on("POST", "/api/reviews/:id/comments", ({ r, p, body }) => {
  const u = auth(r); const text = req(body.text, "text"); findReview(id(p[0], "ID da avaliação"));
  const c = { id: db.seq.comment++, review_id: +p[0], user_id: u.id, text }; db.comments.push(c);
  return [201, { message: "Comentário criado com sucesso", comment: mComment(c) }];
});
on("DELETE", "/api/comments/:id", ({ r, p }) => {
  const u = auth(r); const c = db.comments.find((x) => x.id === +p[0]); if (!c) throw new HttpError(404, "Comentário não encontrado");
  if (c.user_id !== u.id && !u.is_admin) throw new HttpError(403, "Você só pode remover os seus próprios comentários");
  db.comments = db.comments.filter((x) => x !== c); return [200, { message: "Comentário removido com sucesso" }];
});
on("GET", "/api/lists", ({ r }) => { const u = auth(r); return [200, db.lists.filter((l) => l.user_id === u.id).map(mList)]; });
on("POST", "/api/lists", ({ r, body }) => {
  const u = auth(r); const l = { id: db.seq.list++, user_id: u.id, name: req(body.name, "name"), description: body.description?.trim() || null };
  db.lists.push(l); return [201, { message: "Lista criada com sucesso", list: withItems(l) }];
});
on("GET", "/api/lists/:id", ({ r, p }) => [200, withItems(ownList(auth(r), id(p[0], "ID da lista")))]);
on("DELETE", "/api/lists/:id", ({ r, p }) => {
  const l = ownList(auth(r), id(p[0], "ID da lista")); db.lists = db.lists.filter((x) => x !== l); db.items = db.items.filter((i) => i.list_id !== l.id);
  return [200, { message: "Lista removida com sucesso" }];
});
on("POST", "/api/lists/:id/items", ({ r, p, body }) => {
  const u = auth(r); const l = ownList(u, id(p[0], "ID da lista")); const mid = id(body.movie_id, "movie_id");
  if (!movie(mid)) throw new HttpError(404, "Filme não encontrado");
  if (db.items.some((i) => i.list_id === l.id && i.movie_id === mid)) throw new HttpError(409, "Este filme já está na lista");
  const it = { id: db.seq.item++, list_id: l.id, user_id: u.id, movie_id: mid, position: db.items.filter((i) => i.list_id === l.id).length + 1 };
  db.items.push(it); return [201, { message: "Filme adicionado à lista com sucesso", item: mItem(it) }];
});
on("DELETE", "/api/lists/:id/items/:itemId", ({ r, p }) => {
  const l = ownList(auth(r), id(p[0], "ID da lista")); const it = db.items.find((i) => i.id === +p[1] && i.list_id === l.id);
  if (!it) throw new HttpError(404, "Item não encontrado nesta lista");
  db.items = db.items.filter((x) => x !== it);
  db.items.filter((i) => i.list_id === l.id).sort((a, b) => a.position - b.position).forEach((i, n) => (i.position = n + 1)); // posições 1..n sem buracos
  return [200, { message: "Filme removido da lista com sucesso" }];
});

http.createServer((rq, res) => {
  const chunks = []; rq.on("data", (c) => chunks.push(c));
  rq.on("end", () => {
    const url = new URL(rq.url, "http://x"); let out;
    try {
      const hit = routes.find(([m, re]) => m === rq.method && re.test(url.pathname));
      if (!hit) throw new HttpError(404, "Rota não encontrada");
      let body = {}; try { body = JSON.parse(Buffer.concat(chunks).toString() || "{}"); } catch {}
      out = hit[2]({ raw: Buffer.concat(chunks), r: rq, p: hit[1].exec(url.pathname).slice(1), q: url.searchParams, body });
    } catch (e) {
      const s = e.status ?? 500; if (s === 500) console.error(e);
      out = [s, e.flat ? { message: e.message } : { error: { message: s === 500 ? "Erro interno do servidor" : e.message } }];
    }
    res.writeHead(out[0], { "Content-Type": "application/json" }); res.end(JSON.stringify(out[1]));
  });
}).listen(Number(process.env.PORT ?? 3000), () => console.log("Mock da API em http://localhost:" + (process.env.PORT ?? 3000)));
