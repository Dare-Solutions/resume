# CV en ligne — Osée Eboua Epane

Site statique (HTML, CSS, JavaScript natif, sans dépendance) publié avec GitHub Pages.

## Structure

- `index.html` : tout le contenu du CV (profil, parcours, compétences, contact)
- `assets/css/style.css` : styles, thème clair/sombre, impression
- `assets/js/main.js` : liste des projets, filtres, galerie, thème
- `assets/js/scenes.js` : scènes 3D three.js (objets du héros, vitrine des projets), matériaux PBR ; repli sans 3D si WebGL est absent, mouvement réduit respecté
- `assets/vendor/three/` : bundle three.js local (pas de CDN, la CSP n'autorise que le site) et sa procédure de régénération
- `assets/img/` : photo et captures des projets (WebP)
- `file/CV-EBOUA_IT_DEVELOPER.pdf` : CV téléchargeable

## Ajouter un projet

1. Déposer les captures dans `assets/img/projects/<id>/1.webp`, `2.webp`, …
2. Ajouter une entrée dans le tableau `PROJECTS` en haut de `assets/js/main.js`.
   Le projet apparaît aussi dans la vitrine 3D (capture `cover`, ou couverture typographique avec `colors`).

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Site web.osee.dev et page de confidentialité

Le site est servi sur **https://web.osee.dev** par le cluster k3s (comme les applications de la société), et reste
publié en parallèle sur GitHub Pages (`dare-solutions.github.io/resume/`). osee.dev est aussi le domaine de la
société qui édite mes applications : section « Société » de `index.html`, et **`privacy/index.html`**, la politique
de confidentialité des outils de la société (FR + EN), déclarée à Meta, TikTok et X pour leurs applications
développeur. Ses ancres `#suppression` et `#data-deletion` sont les URL de suppression des données demandées par
les plateformes : ne pas les renommer.

- Champs à compléter (raison sociale, RCCM, NIU, adresse, hébergeur, applications) : classe `todo`, surlignée en
  jaune ; retirer la classe une fois rempli, puis la règle `.todo` de `style.css` quand il n'en reste plus.
- Toute modification de fond de la politique (données, prestataires, durées) met à jour la date des deux versions
  et mérite une relecture juridique.

## Déploiement sur le cluster

| Fichier | Rôle |
|---|---|
| `Dockerfile`, `nginx.conf`, `404.html` | nginx non root (port 8080), système de fichiers en lecture seule, en-têtes de sécurité (CSP adaptée : polices Google, script de thème en ligne), `/healthz` |
| `deploy/k3s/osee-site.yaml` | Namespace `osee-site`, Deployment, Service, Ingress `web.osee.dev` (copie de `platform-k3s/apps/osee-site.yaml`) |
| `deploy/k3s/osee-site-cicd.yaml` | compte `github-deployer` limité au namespace |
| `deploy/k3s/letsencrypt-cloudflare.yaml` | émetteur Let's Encrypt par DNS-01 via l'API Cloudflare (à installer dans `platform-k3s/tls/`) |
| `.github/workflows/cicd.yml` | contrôle des pages, test du conteneur, image `ghcr.io/dare-solutions/osee-site`, déploiement, smoke test HTTPS |
| `scripts/master-bootstrap.sh` | mise en place sur le master |

Merge sur `main` : l'image est construite, publiée et déployée.

**DNS (Cloudflare)** : `web.osee.dev` est couvert par `*.osee.dev` (proxy actif), rien à ajouter ; la racine
`osee.dev` reste à l'Ingress du cluster. Le certificat
est obtenu par **validation DNS-01** (API Cloudflare), indépendante du proxy ; régler le mode SSL de Cloudflare
sur **Full (strict)** une fois le certificat émis.

**Première mise en place** :
1. Jeton d'API Cloudflare : *My Profile → API Tokens → Create Token*, modèle « Edit zone DNS », zone `osee.dev`.
2. Premier passage du pipeline sur `main` (l'image `:main` est publiée ; le job deploy s'arrête proprement tant
   que `KUBECONFIG_B64` manque).
3. Sur le master, depuis un clone (`/root/projects/osee-site`) :
   ```bash
   CLOUDFLARE_API_TOKEN=<jeton> GH_TOKEN=<PAT du dépôt, Secrets: write> scripts/master-bootstrap.sh all
   ```
   (étapes : `check`, `issuer`, `secrets`, `deploy`, `cert`, `cicd`). Le secret de pull `ghcr-pull` est copié de
   `ktoon` (PAT classique `read:packages` ; il doit avoir accès aux paquets de l'organisation Dare-Solutions,
   sinon rendre le paquet `osee-site` public, le site l'étant déjà).
4. Vérifier `https://web.osee.dev/privacy/`.

```bash
kubectl -n osee-site get pods,certificate
kubectl -n osee-site rollout undo deploy/site
```
