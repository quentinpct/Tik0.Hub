/* Stockage LOCAL (sur cet appareil uniquement) : localStorage pour notes/tâches, IndexedDB pour les fichiers */
function lire(cle, defaut) {
  try { const v = JSON.parse(localStorage.getItem(cle)); return v === null ? defaut : v; } catch (e) { return defaut; }
}
function ecrire(cle, valeur) { localStorage.setItem(cle, JSON.stringify(valeur)); }

/* ---- Notes ---- */
async function loadNote(cle) { const t = lire("tik0.note." + cle, ""); return typeof t === "string" ? t : ""; }
async function saveNote(cle, contenu) { ecrire("tik0.note." + cle, String(contenu).slice(0, 20000)); }

/* ---- To-do ---- */
async function listTodos() {
  const l = lire("tik0.todos", []);
  if (!Array.isArray(l)) return [];
  return l.filter(function (t) { return t && Number.isInteger(t.id) && typeof t.texte === "string"; })
          .map(function (t) { return { id: t.id, texte: t.texte.slice(0, 200), fait: t.fait === true }; });
}
async function addTodo(texte) {
  const l = await listTodos();
  const t = { id: Date.now() * 1000 + Math.floor(Math.random() * 1000), texte: texte, fait: false };
  l.push(t); ecrire("tik0.todos", l);
  return t;
}
async function setTodoDone(id, fait) {
  const l = await listTodos();
  l.forEach(function (t) { if (t.id === id) t.fait = fait === true; });
  ecrire("tik0.todos", l);
}
async function delTodo(id) {
  ecrire("tik0.todos", (await listTodos()).filter(function (t) { return t.id !== id; }));
}

/* ---- Fichiers (IndexedDB) ---- */
function ouvrirBase() {
  return new Promise(function (ok, ko) {
    const r = indexedDB.open("tik0docs", 1);
    r.onupgradeneeded = function () { r.result.createObjectStore("docs", { keyPath: "name" }); };
    r.onsuccess = function () { ok(r.result); };
    r.onerror = function () { ko(r.error); };
  });
}
function tx(mode, fn) {
  return ouvrirBase().then(function (db) {
    return new Promise(function (ok, ko) {
      const t = db.transaction("docs", mode);
      const req = fn(t.objectStore("docs"));
      t.oncomplete = function () { ok(req.result); };
      t.onerror = t.onabort = function () { ko(t.error); };
    });
  });
}
async function listDocs() {
  const l = await tx("readonly", function (s) { return s.getAll(); });
  return l.map(function (d) { return { name: d.name, size: d.size }; })
          .sort(function (a, b) { return a.name < b.name ? 1 : -1; });
}
async function uploadDoc(fichier, nom) {
  await tx("readwrite", function (s) { return s.add({ name: nom, type: fichier.type, size: fichier.size, blob: fichier }); });
}
async function downloadDoc(nom) {
  const d = await tx("readonly", function (s) { return s.get(nom); });
  if (!d) throw new Error("introuvable");
  return d.blob;
}
async function deleteDoc(nom) { await tx("readwrite", function (s) { return s.delete(nom); }); }
