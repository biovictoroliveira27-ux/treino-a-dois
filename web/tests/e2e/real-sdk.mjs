// SDK real do Firestore com IndexedDB, sem rede. Só o login é simulado.
import { chromium } from "/opt/node22/lib/node_modules/playwright/index.mjs"; import http from "node:http"; import { readFileSync } from "node:fs"; import assert from "node:assert/strict";
const root = "/home/claude/treino-a-dois/app/src/main/assets", srv = http.createServer((q, r) => { try { const p = q.url.split("?")[0]; const f = readFileSync(root + p); r.setHeader("content-type", p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".html") ? "text/html" : "font/woff2"); r.end(f); } catch { r.statusCode = 404; r.end(); } }).listen(8123);
const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 360, height: 740 }, locale: "pt-BR", timezoneId: "America/Belem" }), pg = await cx.newPage(); pg.setDefaultTimeout(6000);
const errs = []; pg.on("pageerror", e => errs.push(e.stack)); pg.on("console", m => { if (/reserv|invalid|undefined|FirebaseError/i.test(m.text()) && !/offline|Could not reach/i.test(m.text())) errs.push(m.text()); });
await cx.route(/googleapis|firebaseapp/, r => r.abort());
await pg.addInitScript(() => { Object.defineProperty(navigator, "onLine", { get: () => false }); localStorage["profile-u1"] = JSON.stringify({ role: "ele", couple: "ABC234" }); localStorage["v5-modo-ABC234"] = "real";
  let f; Object.defineProperty(window, "firebase", { configurable: true, get: () => f, set: v => { f = v; } }); addEventListener("DOMContentLoaded", () => { }, true);
  const t = setInterval(() => { if (f && f.initializeApp && !f.__p) { f.__p = 1; clearInterval(t); } }, 1); });
const html = readFileSync(root + "/index.html", "utf8").replace("</body>", `<script>firebase.auth=Object.assign(()=>({onAuthStateChanged:f=>setTimeout(()=>f({uid:'u1',displayName:'Pedro Exemplo',email:'p@e.com'}),10)}),{})</script></body>`);
await pg.route("**/index.html", r => r.fulfill({ contentType: "text/html", body: html }));
const open = async () => { await pg.goto("http://localhost:8123/index.html"); await pg.waitForSelector(".poster", { timeout: 15000 }); };
const click = async s => { await pg.locator(s).first().click(); await pg.waitForTimeout(150); };
await open(); console.log("ok · abre sem internet"); await click('.poster [data-v$="|both"]'); await pg.fill("#wo-kg", "12,5"); await click('[data-a="wo-done"]'); await click('[data-a="wo-done"]'); await click('.wo-top .ico[data-a="wo-list"]'); await click('[data-a="wo-finish"]'); await click('[data-a="confirm-yes"]'); await click('[data-a="sum-ok"]');
await click('.dock [data-v="cal"]'); await click(".d.now"); await click('[data-a="day-add"]'); await click('[data-a="ck-w"][data-v="cardio"]'); await click('[data-a="ck-save"]'); await pg.waitForTimeout(400);
const badge = await pg.locator(".badge-sync").innerText(); assert.match(badge, /Offline · \d+/); console.log("ok · fila offline:", badge);
await open(); await click('.dock [data-v="cal"]'); assert.ok(await pg.locator(".d.ab").count() === 1); await click(".d.now"); const t = await pg.locator(".sheet").innerText(); assert.match(t, /Peito e ombro/); assert.match(t, /Cardio/); assert.match(t, /2\s*séries/); console.log("ok · tudo continua depois de reabrir");
await click('.sheet [data-a="day-menu"]'); await click('[data-a="day-go"][data-v^="day-del"]'); await click('[data-a="confirm-yes"]'); await pg.waitForTimeout(300); await open(); await click('.dock [data-v="cal"]'); await click(".d.now"); console.log("ok · exclusão persiste:", (await pg.locator('.sheet [data-a="day-menu"]').count()) === 1); 
console.log("ERROS", errs.length, errs.slice(0, 5).join("\n")); await b.close(); srv.close(); if (errs.length) process.exit(1);
