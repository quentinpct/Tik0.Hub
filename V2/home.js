const main = document.querySelector("main");

main.innerHTML = SECTIONS.map(function (s) {
  const cartes = s.cartes.map(function (c) {
    const url = c.url ? new URL(c.url, location.href) : null;
    const externe = url && url.origin !== location.origin;
    const host = !c.url ? "Lien à ajouter" : externe ? url.hostname : c.url;
    const attrs = !url ? "" : ' href="' + esc(c.url) + '"' + (externe ? ' target="_blank" rel="noopener"' : "");
    return '<a class="card"' + attrs + '><span class="thumb"><b aria-hidden="true">' + esc(c.nom[0]) + "</b><span>" + esc(host) +
      '</span></span><span class="body"><span class="row"><strong>' + esc(c.nom) + '</strong><span class="status"></span></span>' +
      '<span class="desc">' + esc(c.desc) + '</span><span class="row foot"><span class="host">' + esc(host) +
      '</span><span class="badge">' + esc(c.badge) + "</span></span></span></a>";
  }).join("");
  return '<section class="group"><h2>' + esc(s.titre) + " <small>" + s.cartes.length + '</small></h2><div class="grid">' + cartes + "</div></section>";
}).join("");

// Temps de réponse réel de chaque lien, actualisé toutes les minutes
async function ping(card) {
  const status = card.querySelector(".status");
  const url = new URL(card.href);
  const local = url.origin === location.origin;
  const start = performance.now();
  try {
    const res = await fetch(url, {
      method: local ? "HEAD" : "GET",
      mode: local ? "same-origin" : "no-cors",
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    if (local && !res.ok) throw new Error(res.status);
    status.textContent = Math.round(performance.now() - start) + " ms";
    status.className = "status up";
  } catch (e) {
    status.textContent = "Hors ligne";
    status.className = "status down";
  }
}

function pingAll() {
  if (location.protocol === "file:" || document.hidden) return;
  document.querySelectorAll(".card[href]").forEach(ping);
}
pingAll();
setInterval(pingAll, 60000);
