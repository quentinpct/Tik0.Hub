/* =========================================================
   GESTION DE LA CONNEXION
   ========================================================= */

// Change ce mot de passe pour le tien
const SITE_PASSWORD = "Sp4ceTik0";

// Vérifie si l'utilisateur est déjà connecté (pour la session en cours du navigateur)
function isLoggedIn() {
  return sessionStorage.getItem("loggedIn") === "true";
}

// A appeler tout en haut de chaque page à protéger.
// Si pas connecté, on renvoie directement vers login.html
function requireLogin() {
  if (!isLoggedIn()) {
    window.location.href = "login.html";
  }
}

// Déconnexion : on efface l'accès et on repart sur la page de connexion
function logout() {
  sessionStorage.removeItem("loggedIn");
  window.location.href = "login.html";
}

// Neutralise le HTML dans un texte saisi avant de l'afficher
function esc(texte) {
  const entites = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(texte).replace(/[&<>"']/g, function (c) { return entites[c]; });
}

// Thème sombre par défaut, choix mémorisé
try { document.documentElement.dataset.theme = localStorage.getItem("theme") || "dark"; } catch (e) {}

function toggleTheme() {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch (e) {}
}
