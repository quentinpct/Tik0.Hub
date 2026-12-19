(function () {
  if (lireMenu()) { window.location.replace("index.html"); return; }
  const form = document.getElementById("form");
  const erreur = document.getElementById("error");
  let echecs = 0;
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
      erreur.textContent = "Mot de passe incorrect.";
    }
  });
})();
