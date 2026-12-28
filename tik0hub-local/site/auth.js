/* Accès : le mot de passe déchiffre le coffre (vault.json). Rien n'est vérifié par un serveur. */
if (window.top !== window.self) { document.documentElement.hidden = true; } // anti-clickjacking (iframe)

const MENU_KEY = "tik0menu";

function lireMenu() {
  try {
    const m = JSON.parse(sessionStorage.getItem(MENU_KEY));
    return Array.isArray(m) ? m : null;
  } catch (e) { return null; }
}

async function requireLogin() {
  if (!lireMenu()) { window.location.replace("login.html"); throw new Error("non connecté"); }
}

function logout() {
  sessionStorage.removeItem(MENU_KEY);
  window.location.replace("login.html");
}

// Déchiffre le coffre avec le mot de passe (PBKDF2 + AES-GCM) ; échoue si le mot de passe est faux
async function ouvrirCoffre(motDePasse) {
  const r = await fetch("vault.json", { cache: "no-store" });
  if (!r.ok) throw new Error("coffre introuvable");
  const v = await r.json();
  const b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(motDePasse.trim()), "PBKDF2", false, ["deriveKey"]);
  const cle = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64(v.salt), iterations: v.iter, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(v.iv) }, cle, b64(v.data));
  const menu = JSON.parse(new TextDecoder().decode(clair));
  if (!Array.isArray(menu)) throw new Error("format");
  sessionStorage.setItem(MENU_KEY, JSON.stringify(menu));
}

// Crée un élément avec du texte (jamais de HTML interprété)
function el(tag, texte, classe) {
  const e = document.createElement(tag);
  if (texte !== undefined) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
}

// Thème clair/sombre (sombre par défaut)
(function () {
  let t = "dark";
  try { t = localStorage.getItem("tik0theme") === "light" ? "light" : "dark"; } catch (e) {}
  document.documentElement.dataset.theme = t;
})();
function basculerTheme() {
  const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("tik0theme", t); } catch (e) {}
}
