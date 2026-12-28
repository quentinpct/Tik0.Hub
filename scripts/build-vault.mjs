// Chiffre le menu avec le mot de passe -> site/vault.json (AES-256-GCM, clé dérivée par PBKDF2 600 000 tours).
// Le mot de passe et le menu viennent des secrets GitHub (ou, en local, de variables d'environnement / private/menu.json).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const c = globalThis.crypto;

// Un secret peut arriver avec un BOM / des espaces invisibles, ou encodé en base64 (préfixe "b64:", utilisé par DEPLOYER.bat).
function lireSecret(v) {
  v = (v || "").replace(/^\uFEFF/, "").trim();
  if (v.startsWith("b64:")) v = Buffer.from(v.slice(4).replace(/\s/g, ""), "base64").toString("utf8");
  return v.replace(/^\uFEFF/, "").trim();
}

const motDePasse = lireSecret(process.env.SITE_PASSWORD);
if (motDePasse.length < 1) {
  console.error("SITE_PASSWORD manquant (secret GitHub).");
  process.exit(1);
}
if (motDePasse.length < 16) {
  console.warn("::warning::Mot de passe de moins de 16 caractères : le coffre est public et ce mot de passe peut être deviné hors ligne en quelques minutes. Ne mets rien de sensible dans le menu.");
}

const brut = lireSecret(process.env.SITE_MENU) || (existsSync("private/menu.json") ? readFileSync("private/menu.json", "utf8").replace(/^\uFEFF/, "") : "");
let menu = null;
let detail = "";
try { menu = JSON.parse(brut); } catch (e) { const m = /position (\d+)/.exec(e.message); detail = "erreur de syntaxe JSON" + (m ? " à la position " + m[1] : ""); } // pas de morceau du secret dans les journaux publics
if (!Array.isArray(menu)) {
  console.error("SITE_MENU manquant ou invalide (voir menu.example.json). Diagnostic : longueur " + brut.length +
    ", premier caractère code " + (brut.length ? brut.charCodeAt(0) : "aucun") + ", " + (detail || "ce n'est pas une liste JSON") + ".");
  process.exit(1);
}
const OK = /^(https:\/\/[^\s"'<>]+|[a-z]+\.html(\?k=[a-z]+)?)$/;
for (const g of menu) for (const it of (g.items || [])) {
  if (it.url && !OK.test(it.url)) { console.error("Lien refusé : " + it.url); process.exit(1); }
}

const enc = new TextEncoder();
const iter = 600000;
const salt = c.getRandomValues(new Uint8Array(16));
const iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", enc.encode(motDePasse), "PBKDF2", false, ["deriveKey"]);
const cle = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const data = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, cle, enc.encode(JSON.stringify(menu))));
const b64 = (u) => Buffer.from(u).toString("base64");
writeFileSync("site/vault.json", JSON.stringify({ v: 1, iter, salt: b64(salt), iv: b64(iv), data: b64(data) }));
console.log("site/vault.json créé (" + menu.length + " groupes).");
