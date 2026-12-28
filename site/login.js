(function () {
  if (lireMenu()) { window.location.replace("index.html"); return; }
  const form = document.getElementById("form");
  const erreur = document.getElementById("error");
  let echecs = 0;

  function message(err) {
    if (!window.isSecureContext || !window.crypto || !crypto.subtle) return "Ouvre le site en https:// (ou sur localhost), pas depuis un fichier.";
    if (err && err.message === "coffre introuvable") return "Fichier vault.json introuvable : vérifie que l'onglet Actions du dépôt est vert.";
    if (err && err.name === "OperationError") return "Mot de passe incorrect.";
    return "Erreur : " + ((err && (err.message || err.name)) || "inconnue");
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    erreur.textContent = "";
    try {
      await ouvrirCoffre(form.pwd.value);
      window.location.replace("index.html");
    } catch (err) {
      form.pwd.value = "";
      echecs++;
      await new Promise(function (ok) { setTimeout(ok, Math.min(1000 * echecs, 8000)); });
      erreur.textContent = message(err);
    }
  });
})();
