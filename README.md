# Tik0.Hub (version sans base de données)

Aucun serveur, aucun compte externe : tout tourne dans le navigateur.
- Le **menu** (liens) est chiffré dans `site/vault.json` ; le **mot de passe** le déchiffre.
- Notes, tâches et fichiers sont gardés **sur l'appareil** (localStorage / IndexedDB), sans synchronisation.

## Mise en route en un clic (Windows)
Double-clique sur `DEPLOYER.bat` : il installe Git et GitHub CLI si besoin, te connecte à GitHub, crée le dépôt, enregistre les secrets, active Pages, envoie le site et ouvre la page de connexion.

## Mise en route à la main (une seule fois)
1. Crée un dépôt GitHub, mets-y tout le contenu de ce dossier.
2. Settings > Secrets and variables > Actions > New repository secret :
   - `SITE_PASSWORD` : ton mot de passe (16 caractères ou plus recommandé ; en dessous, le build affiche un avertissement).
   - `SITE_MENU` : le contenu complet de ton fichier de menu (copie `menu.example.json`, remplace les liens, colle tout).
3. Settings > Pages > Source = « GitHub Actions ».
4. `git add . && git commit -m "site" && git push` : chaque push chiffre le menu et publie le site.
5. Adresse : https://TON-PSEUDO.github.io/NOM-DU-DEPOT/login.html

Changer le mot de passe ou un lien : modifier le secret, puis relancer l'Action (onglet Actions > Run workflow).

## Test en local
    $env:SITE_PASSWORD="une phrase de passe d'au moins 16 caracteres"   # PowerShell
    $env:SITE_MENU = Get-Content menu.example.json -Raw
    node scripts/build-vault.mjs
    cd site ; python -m http.server 8000     # puis http://localhost:8000/login.html

## Limites à connaître
- Le coffre est public : on peut le télécharger et deviner le mot de passe hors ligne, sans limite d'essais. La sécurité dépend donc entièrement de la longueur du mot de passe : avec un mot de passe court, considère que le menu est lisible par tous et n'y mets rien de sensible.
- Il protège la liste de liens, pas le code du site. Notes et tâches ne quittent jamais l'appareil.
- Pas de synchronisation entre appareils, pas de double authentification, fichiers limités à ce navigateur (vider les données du site les efface).
