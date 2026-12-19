(async function () {
  await requireLogin();
  document.getElementById("logout").addEventListener("click", logout);
  const liste = document.getElementById("todoList");
  const champ = document.getElementById("todoInput");
  const statut = document.getElementById("statut");
  let todos = [];

  async function action(fn) {
    try { statut.textContent = ""; await fn(); }
    catch (e) { statut.textContent = "Action impossible (connexion ?)."; }
    afficher();
  }

  function afficher() {
    liste.replaceChildren();
    todos.forEach(function (t) {
      const li = el("li");
      if (t.fait) li.classList.add("done");
      const cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = t.fait;
      cb.addEventListener("change", function () {
        action(async function () { await setTodoDone(t.id, cb.checked); t.fait = cb.checked; });
      });
      const sup = el("button", "supprimer", "del");
      sup.addEventListener("click", function () {
        action(async function () { await delTodo(t.id); todos = todos.filter(function (x) { return x.id !== t.id; }); });
      });
      li.append(cb, el("label", t.texte), sup);
      liste.append(li);
    });
  }

  document.getElementById("ajouter").addEventListener("click", function () {
    const texte = champ.value.trim().slice(0, 200);
    if (!texte || todos.length >= 200) return;
    action(async function () { todos.push(await addTodo(texte)); champ.value = ""; });
  });

  try { todos = await listTodos(); } catch (e) { statut.textContent = "Chargement impossible."; }
  afficher();
})();
