// Service de renseignement sur les bonnes affaires — API de statistiques + tableau de bord privé.
// Aucune dépendance externe. Données stockées dans data/events.json (éphémère sur Render gratuit :
// perdues au redéploiement/redémarrage ; exporter en CSV depuis le tableau de bord).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "juste";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "events.json");
const MAX_EVENTS = 20000;

let events = [];
try { events = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); if (!Array.isArray(events)) events = []; } catch (e) { events = []; }
function save() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DATA_FILE, JSON.stringify(events)); } catch (e) {}
}

const MIME = { ".html": "text/html; charset=utf-8", ".json": "application/json; charset=utf-8", ".md": "text/plain; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (fwd) return String(fwd).split(",")[0].trim();
  return req.socket.remoteAddress || "";
}
function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "https://bonnes-affaires.onrender.com");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
function sendJson(res, code, obj) { cors(res); res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)); }

function checkAuth(req, res) {
  if (!ADMIN_PASSWORD) { res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Tableau de bord non configuré : définissez ADMIN_PASSWORD dans les variables d'environnement Render."); return false; }
  const h = req.headers.authorization || "";
  const [scheme, encoded] = h.split(" ");
  if (scheme === "Basic" && encoded) {
    const [user, pass] = Buffer.from(encoded, "base64").toString().split(/:(.*)/s).filter((_, i) => i < 2);
    const okUser = crypto.timingSafeEqual(Buffer.from(user || ""), Buffer.from(ADMIN_USER.padEnd((user || "").length, " ")).subarray(0, (user || "").length)) && user === ADMIN_USER;
    const okPass = pass === ADMIN_PASSWORD;
    if (okUser && okPass) return true;
  }
  res.writeHead(401, { "WWW-Authenticate": 'Basic realm="Tableau de bord prive"', "Content-Type": "text/plain; charset=utf-8" });
  res.end("Accès réservé au créateur du site.");
  return false;
}


const sessions=new Set();
function sessionOk(req){const c=req.headers.cookie||"";const m=c.match(/ba-admin=([a-f0-9]+)/);return m&&sessions.has(m[1]);}
const LOGIN=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connexion — Tableau de bord</title><style>body{font-family:system-ui,sans-serif;background:#171512;color:#f2ecdf;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}form{background:#221f1a;border:1px solid #3a352c;border-radius:16px;padding:28px;width:min(340px,90vw)}h1{font-size:20px}label{display:block;margin:14px 0 6px;font-size:14px}input{width:100%;padding:11px;border-radius:10px;border:1px solid #3a352c;background:#171512;color:#f2ecdf;box-sizing:border-box}button{width:100%;margin-top:20px;background:#f07d2a;color:#fff;border:0;padding:12px;border-radius:10px;font-weight:700;cursor:pointer}.err{color:#ff9c9c;font-size:14px}</style></head><body><form method="POST" action="/admin/login"><h1>Tableau de bord privé</h1><p>Accès réservé au créateur du site.</p>__ERR__<label for="username">Identifiant</label><input id="username" name="username" type="text" autocomplete="username" required><label for="password">Mot de passe</label><input id="password" name="password" type="password" autocomplete="current-password" required><button type="submit">Se connecter</button></form></body></html>`;

function stats() {
  const byType = {}, clicksOffers = {}, clicksCerts = {}, ips = {}, langs = {}, days = {};
  for (const e of events) {
    byType[e.type] = (byType[e.type] || 0) + 1;
    if (e.ip) ips[e.ip] = (ips[e.ip] || 0) + 1;
    if (e.lang) langs[e.lang] = (langs[e.lang] || 0) + 1;
    const day = (e.at || "").slice(0, 10); if (day) days[day] = (days[day] || 0) + 1;
    if (e.type === "click_offer") { const k = e.title || e.id; clicksOffers[k] = clicksOffers[k] || { count: 0, url: e.url || "" }; clicksOffers[k].count++; }
    if (e.type === "click_cert") { const k = e.title || e.id; clicksCerts[k] = clicksCerts[k] || { count: 0, url: e.url || "" }; clicksCerts[k].count++; }
  }
  const sortObj = o => Object.entries(o).sort((a, b) => (b[1].count || b[1]) - (a[1].count || a[1]));
  return {
    totalEvents: events.length,
    pageviews: byType.pageview || 0,
    consents: byType.consent || 0,
    uniqueIps: Object.keys(ips).length,
    clicksOffers: sortObj(clicksOffers),
    clicksCerts: sortObj(clicksCerts),
    ips: sortObj(ips).slice(0, 100),
    langs, days,
    recent: events.slice(-200).reverse()
  };
}

const DASHBOARD = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tableau de bord — Bonnes affaires</title><style>
body{font-family:system-ui,sans-serif;background:#171512;color:#f2ecdf;margin:0;padding:20px}h1{font-size:22px}h2{font-size:17px;margin-top:28px}
.cards{display:flex;gap:12px;flex-wrap:wrap}.card{background:#221f1a;border:1px solid #3a352c;border-radius:14px;padding:16px;min-width:150px}
.big{font-size:30px;font-weight:800;color:#f07d2a}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #3a352c;padding:6px 8px;text-align:left;word-break:break-all}
.bar{height:10px;background:#f07d2a;border-radius:5px;min-width:2px}a{color:#f07d2a}button{background:#f07d2a;color:#fff;border:0;padding:10px 16px;border-radius:10px;font-weight:700;cursor:pointer}
.muted{color:#b3ab99;font-size:13px}</style></head><body>
<h1>Tableau de bord privé — Service de renseignement sur les bonnes affaires</h1>
<p class="muted">Accessible uniquement au créateur (mot de passe). Données recueillies après consentement des visiteurs : visites, clics sur les liens d'offres et de certificats, adresses IP, langue, navigateur et cookies du site. Sur l'hébergement gratuit, les données sont conservées jusqu'au prochain redéploiement : exportez-les en CSV régulièrement.</p>
<button onclick="location.href='/api/export.csv'">Exporter en CSV</button>
<div id="app">Chargement…</div>
<script>
fetch('/api/stats').then(r=>r.json()).then(s=>{
 const rows=(arr)=>arr.length?arr.map(([k,v])=>'<tr><td>'+k+'</td><td>'+(v.count||v)+'</td><td style="width:35%"><div class="bar" style="width:'+Math.min(100,(v.count||v)*10)+'%"></div></td><td>'+(v.url?'<a href="'+v.url+'" target="_blank" rel="noopener">lien</a>':'')+'</td></tr>').join(''):'<tr><td colspan="4">Aucune donnée pour le moment</td></tr>';
 document.getElementById('app').innerHTML=
 '<div class="cards"><div class="card"><div class="big">'+s.pageviews+'</div>Visites</div><div class="card"><div class="big">'+s.uniqueIps+'</div>Adresses IP uniques</div><div class="card"><div class="big">'+s.consents+'</div>Consentements</div><div class="card"><div class="big">'+s.totalEvents+'</div>Événements</div></div>'+
 '<h2>Clics sur les bonnes affaires</h2><table><tr><th>Offre</th><th>Clics</th><th></th><th></th></tr>'+rows(s.clicksOffers)+'</table>'+
 '<h2>Clics sur les certificats</h2><table><tr><th>Certificat</th><th>Clics</th><th></th><th></th></tr>'+rows(s.clicksCerts)+'</table>'+
 '<h2>Adresses IP recueillies</h2><table><tr><th>IP</th><th>Événements</th><th></th><th></th></tr>'+rows(s.ips)+'</table>'+
 '<h2>Événements récents (visites, consentements, clics, cookies du site)</h2><table><tr><th>Date (UTC)</th><th>Type</th><th>Détail</th><th>IP</th><th>Langue</th><th>Cookies du site</th><th>Navigateur</th></tr>'+
 s.recent.map(e=>'<tr><td>'+e.at+'</td><td>'+e.type+'</td><td>'+(e.title||e.id||'')+'</td><td>'+(e.ip||'')+'</td><td>'+(e.lang||'')+'</td><td>'+(e.cookies||'')+'</td><td>'+(e.ua||'')+'</td></tr>').join('')+'</table>';
}).catch(()=>{document.getElementById('app').textContent='Impossible de charger les statistiques.'});
</script></body></html>`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "OPTIONS") { cors(res); res.writeHead(204); return res.end(); }

  if (url.pathname === "/api/track" && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on("end", () => {
      try {
        const d = JSON.parse(body || "{}");
        const allowed = ["pageview", "consent", "click_offer", "click_cert"];
        if (!allowed.includes(d.type)) return sendJson(res, 400, { ok: false });
        events.push({
          at: new Date().toISOString(), type: d.type,
          id: String(d.id || "").slice(0, 120), title: String(d.title || "").slice(0, 200),
          url: String(d.url || "").slice(0, 500), lang: String(d.lang || "").slice(0, 10),
          cookies: String(d.cookies || "").slice(0, 500),
          ip: clientIp(req), ua: String(req.headers["user-agent"] || "").slice(0, 300)
        });
        if (events.length > MAX_EVENTS) events = events.slice(-MAX_EVENTS);
        save();
        return sendJson(res, 200, { ok: true });
      } catch (e) { return sendJson(res, 400, { ok: false }); }
    });
    return;
  }

  if (url.pathname === "/admin/login" && req.method === "POST") {
    let body="";req.on("data",c=>{body+=c;if(body.length>5000)req.destroy();});
    req.on("end",()=>{const p=new URLSearchParams(body);
      if(ADMIN_PASSWORD&&p.get("username")===ADMIN_USER&&p.get("password")===ADMIN_PASSWORD){const t=crypto.randomBytes(24).toString("hex");sessions.add(t);res.writeHead(302,{Location:"/admin","Set-Cookie":"ba-admin="+t+"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800"});return res.end();}
      res.writeHead(401,{"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex, nofollow"});return res.end(LOGIN.replace("__ERR__",'<p class="err">Identifiant ou mot de passe incorrect.</p>'));});
    return;
  }
  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    if (!sessionOk(req)) { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" }); return res.end(LOGIN.replace("__ERR__","")); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" });
    return res.end(DASHBOARD);
  }
  if (url.pathname === "/api/stats") { if (!sessionOk(req) && !checkAuth(req, res)) return; return sendJson(res, 200, stats()); }
  if (url.pathname === "/api/export.csv") {
    if (!sessionOk(req) && !checkAuth(req, res)) return;
    const esc = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const csv = ["date,type,id,titre,url,ip,langue,cookies,navigateur"].concat(events.map(e => [e.at, e.type, e.id, e.title, e.url, e.ip, e.lang, e.cookies, e.ua].map(esc).join(","))).join("\n");
    res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=statistiques-bonnes-affaires.csv" });
    return res.end(csv);
  }
  if (url.pathname === "/healthz") return sendJson(res, 200, { ok: true });

  // Fichiers statiques du site (le tableau de bord n'est lié depuis aucune page publique)
  let file = url.pathname === "/" ? "/index.html" : url.pathname;
  file = path.normalize(path.join(ROOT, file));
  if (!file.startsWith(ROOT) || file.includes(path.sep + "data" + path.sep) || file.endsWith("server.js")) { res.writeHead(404); return res.end("Introuvable"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Introuvable"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
});
server.listen(PORT, () => console.log("Bonnes affaires API + tableau de bord sur le port " + PORT));
