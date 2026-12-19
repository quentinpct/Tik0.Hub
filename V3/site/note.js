(async function () {
  await requireLogin();
  document.getElementById("logout").addEventListener("click", logout);
  const TITRES = { notes: "Bloc-notes", entreprise: "Emploi du temps entreprise" };
  const demande = new URLSearchParams(window.location.search).get("k");
  const cle = Object.prototype.hasOwnProperty.call(TITRES, demande) ? demande : "notes"; // liste blanche
  document.getElementById("titre").textContent = TITRES[cle];
  document.title = TITRES[cle] + " Tik0.Hub";
  const zone = document.getElementById("zone");
  const statut = document.getElementById("statut");
  let minuteur = null;

  async function charger() {
    try { zone.value = await loadNote(cle); statut.textContent = ""; }
    catch (e) { statut.textContent = "Chargement impossible."; }
  }
  await charger();

  zone.addEventListener("input", function () {
    clearTimeout(minuteur);
    statut.textContent = "…";
    minuteur = setTimeout(async function () {
      minuteur = null;
      try { await saveNote(cle, zone.value.slice(0, 20000)); statut.textContent = "Enregistré"; }
      catch (e) { statut.textContent = "Sauvegarde impossible."; }
    }, 700);
  });

  // Quand tu reviens sur cet appareil, on récupère la dernière version écrite ailleurs
  window.addEventListener("focus", function () { if (minuteur === null) charger(); });
})();
