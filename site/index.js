// Le menu vient du coffre déchiffré. On n'accepte que des liens https:// ou des pages du site.
const LIEN_OK = /^(https:\/\/[^\s"'<>]+|[a-z]+\.html(\?k=[a-z]+)?)$/;

function etiquette(url) {
  if (!url) return "Lien à ajouter";
  if (url.startsWith("https://")) return new URL(url).hostname;
  return url.split("?")[0];
}

function carte(it) {
  const url = typeof it.url === "string" && LIEN_OK.test(it.url) ? it.url : "";
  const c = el(url ? "a" : "div", undefined, "carte" + (url ? "" : " vide"));
  if (url) {
    c.href = url;
    if (url.startsWith("https://")) { c.target = "_blank"; c.rel = "noopener noreferrer"; }
  }
  const titre = String(it.titre || "?");
  const visuel = el("div", undefined, "visuel");
  visuel.append(el("span", titre[0], "lettre"), el("small", etiquette(url)));
  const bas = el("div", undefined, "corps");
  const pied = el("div", undefined, "pied");
  pied.append(el("span", etiquette(url)), el("span", String(it.acces || ""), "badge"));
  bas.append(el("strong", titre), el("p", String(it.desc || "")), pied);
  c.append(visuel, bas);
  return c;
}

requireLogin().then(function () {
  document.getElementById("logout").addEventListener("click", logout);
  document.getElementById("theme").addEventListener("click", basculerTheme);
  const zone = document.getElementById("groupes");
  lireMenu().forEach(function (g) {
    const items = Array.isArray(g.items) ? g.items : [];
    const sec = el("section");
    sec.append(el("h2", String(g.nom || "") + "  " + items.length));
    const grille = el("div", undefined, "grille");
    items.forEach(function (it) { grille.append(carte(it)); });
    sec.append(grille);
    zone.append(sec);
  });
});
