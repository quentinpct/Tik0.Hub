# Déploiement en un clic de Tik0.Hub sur GitHub Pages (Windows)
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Set-Location -LiteralPath $PSScriptRoot

function Arret($message) {
  Write-Host ""
  Write-Host $message -ForegroundColor Red
  Read-Host "Appuie sur Entrée pour fermer"
  exit 1
}
function Verifier($message) { if ($LASTEXITCODE -ne 0) { Arret $message } }
function ActualiserPath {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}

Write-Host "=== Tik0.Hub : déploiement en un clic ===" -ForegroundColor Cyan

# 1) Outils : git et GitHub CLI (installés automatiquement si absents)
Write-Host "[1/6] Vérification des outils..."
if (-not (Get-Command winget -ErrorAction SilentlyContinue) -and -not ((Get-Command git -ErrorAction SilentlyContinue) -and (Get-Command gh -ErrorAction SilentlyContinue))) {
  Arret "Installe Git (git-scm.com) et GitHub CLI (cli.github.com), puis relance DEPLOYER.bat."
}
foreach ($o in @(@{ Cmd = "git"; Id = "Git.Git" }, @{ Cmd = "gh"; Id = "GitHub.cli" })) {
  if (-not (Get-Command $o.Cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Installation de $($o.Cmd)..."
    winget install --id $o.Id -e --silent --accept-package-agreements --accept-source-agreements
    ActualiserPath
    if (-not (Get-Command $o.Cmd -ErrorAction SilentlyContinue)) {
      Arret "$($o.Cmd) vient d'être installé : ferme cette fenêtre et relance DEPLOYER.bat."
    }
  }
}

# 2) Connexion à GitHub (une seule fois : un code s'affiche, il faut l'entrer dans le navigateur)
Write-Host "[2/6] Connexion à GitHub..."
$etat = (gh auth status 2>&1 | Out-String)
if ($LASTEXITCODE -ne 0) {
  gh auth login --web --git-protocol https --scopes "repo,workflow"
  Verifier "La connexion à GitHub a échoué."
} elseif ($etat -notmatch "workflow") {
  gh auth refresh --scopes "repo,workflow"
  Verifier "La mise à jour des droits GitHub a échoué."
}
gh auth setup-git
$owner = (gh api user --jq ".login" | Out-String).Trim()
if (-not $owner) { Arret "Impossible de lire ton compte GitHub." }

# 3) Questions
Write-Host "[3/6] Réglages..."
$repo = Read-Host "Nom du dépôt GitHub (Entrée = tik0hub)"
if (-not $repo) { $repo = "tik0hub" }
$repo = $repo -replace "[^A-Za-z0-9._-]", "-"
$full = "$owner/$repo"

$secure = Read-Host "Mot de passe du site (rien ne s'affiche quand tu tapes)" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$mdp = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
$mdp = $mdp.Trim()
if ($mdp.Length -lt 1) { Arret "Le mot de passe est vide." }
if ($mdp.Length -lt 16) {
  Write-Host "Attention : mot de passe court. Le coffre est public et ce mot de passe peut être deviné hors ligne : n'y mets rien de sensible." -ForegroundColor Yellow
}

$fichierMenu = if (Test-Path "menu.json") { "menu.json" } else { "menu.example.json" }
$menu = Get-Content -LiteralPath $fichierMenu -Raw -Encoding UTF8
$menu = [regex]::Replace($menu, '"url"\s*:\s*"[^"]*REMPLACE_[^"]*"', '"url": ""')
try { $null = $menu | ConvertFrom-Json } catch { Arret "Le fichier $fichierMenu n'est pas un JSON valide." }

# 4) Dépôt GitHub
Write-Host "[4/6] Préparation du dépôt $full..."
gh repo view $full *> $null
if ($LASTEXITCODE -eq 0) {
  $rep = Read-Host "Le dépôt $full existe déjà : son contenu sera REMPLACÉ par ce site. Continuer ? (o/n)"
  if ($rep -ne "o") { Arret "Annulé, rien n'a été modifié." }
} else {
  gh repo create $repo --public
  Verifier "La création du dépôt a échoué."
}

if (-not (Test-Path ".git")) { git init | Out-Null }
if (-not (git config user.name)) { git config user.name $owner }
if (-not (git config user.email)) { git config user.email "$owner@users.noreply.github.com" }
git add -A
git commit -m "Tik0.Hub" *> $null
git branch -M main
git remote remove origin *> $null
git remote add origin "https://github.com/$full.git"

# 5) Secrets + activation de Pages (avant l'envoi, pour que le premier déploiement soit le bon)
Write-Host "[5/6] Secrets et GitHub Pages..."
# Base64 en ASCII : le texte arrive intact chez GitHub, sans problème d'accents ni d'encodage PowerShell
$utf8 = New-Object System.Text.UTF8Encoding($false)
$mdpB64 = "b64:" + [Convert]::ToBase64String($utf8.GetBytes($mdp))
$menuB64 = "b64:" + [Convert]::ToBase64String($utf8.GetBytes($menu))
$mdpB64 | gh secret set SITE_PASSWORD --repo $full
Verifier "Impossible d'enregistrer le secret SITE_PASSWORD."
$menuB64 | gh secret set SITE_MENU --repo $full
Verifier "Impossible d'enregistrer le secret SITE_MENU."
$mdp = $null
gh api -X POST "repos/$full/pages" -f build_type=workflow *> $null
if ($LASTEXITCODE -ne 0) {
  gh api -X PUT "repos/$full/pages" -f build_type=workflow *> $null
  Verifier "Activation de Pages impossible : fais-la à la main (Settings > Pages > Source = GitHub Actions)."
}

# 6) Envoi et attente du déploiement
Write-Host "[6/6] Envoi du site et déploiement..."
git push -u origin main --force
Verifier "L'envoi vers GitHub a échoué."

$run = ""
for ($i = 0; $i -lt 8 -and -not $run; $i++) {
  Start-Sleep -Seconds 5
  $run = (gh run list --repo $full --workflow pages.yml --limit 1 --json databaseId --jq ".[0].databaseId" | Out-String).Trim()
}
if ($run) {
  gh run watch $run --repo $full --exit-status
  if ($LASTEXITCODE -ne 0) {
    gh run view $run --repo $full --log-failed
    Arret "Le déploiement a échoué : copie le message ci-dessus et envoie-le moi."
  }
}

$url = "https://$($owner.ToLower()).github.io/$repo/login.html"
Write-Host ""
Write-Host "Terminé ! Ton site : $url" -ForegroundColor Green
Start-Process $url
Read-Host "Appuie sur Entrée pour fermer"
