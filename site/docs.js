/* Porte-documents : fichiers stockés dans un bucket privé, accessibles seulement avec ta session */
(async function () {
  await requireLogin();
  document.getElementById("logout").addEventListener("click", logout);
  const TAILLE_MAX = 5 * 1024 * 1024;
  const SIGNATURES = { pdf: [0x25, 0x50, 0x44, 0x46], png: [0x89, 0x50, 0x4e, 0x47], jpg: [0xff, 0xd8, 0xff], jpeg: [0xff, 0xd8, 0xff] };
  const liste = document.getElementById("docList");
  const entree = document.getElementById("fileInput");
  const statut = document.getElementById("statut");

  function nomAffiche(nom) { return nom.replace(/^\d+-/, ""); }

  async function afficher() {
    let fichiers = [];
    try { fichiers = await listDocs(); } catch (e) { statut.textContent = "Chargement impossible."; }
    liste.replaceChildren();
    fichiers.forEach(function (f) {
      const li = el("li");
      const ouvrir = el("button", nomAffiche(f.name), "lien");
      ouvrir.addEventListener("click", async function () {
        try {
          const url = URL.createObjectURL(await downloadDoc(f.name));
          const a = document.createElement("a");
          a.href = url; a.download = nomAffiche(f.name);
          document.body.append(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
        } catch (e) { statut.textContent = "Téléchargement impossible."; }
      });
      const sup = el("button", "supprimer", "del");
      sup.addEventListener("click", async function () {
        try { await deleteDoc(f.name); } catch (e) { statut.textContent = "Suppression impossible."; }
        afficher();
      });
      li.append(ouvrir, sup);
      liste.append(li);
    });
  }

  entree.addEventListener("change", async function () {
    statut.textContent = "";
    const f = entree.files[0];
    entree.value = "";
    if (!f) return;
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(SIGNATURES, ext)) { statut.textContent = "Type refusé (PDF, PNG, JPG)."; return; }
    if (f.size > TAILLE_MAX || f.size === 0) { statut.textContent = "Fichier vide ou trop gros (5 Mo max)."; return; }
    const debut = new Uint8Array(await f.slice(0, 8).arrayBuffer());
    if (!SIGNATURES[ext].every(function (o, k) { return debut[k] === o; })) { statut.textContent = "Contenu non conforme à l'extension."; return; }
    const nom = Date.now() + "-" + f.name.replace(/[^\w.\-]/g, "_").slice(0, 80);
    try { await uploadDoc(f, nom); statut.textContent = "Envoyé."; }
    catch (e) { statut.textContent = "Envoi impossible."; }
    afficher();
  });

  afficher();
})();
