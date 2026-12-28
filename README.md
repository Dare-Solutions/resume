# CV en ligne — Osée Eboua Epane

Site statique (HTML, CSS, JavaScript natif, sans dépendance) publié avec GitHub Pages.

## Structure

- `index.html` : tout le contenu du CV (profil, parcours, compétences, contact)
- `assets/css/style.css` : styles, thème clair/sombre, impression
- `assets/js/main.js` : liste des projets, filtres, galerie, thème
- `assets/img/` : photo et captures des projets (WebP)
- `file/CV-EBOUA_IT_DEVELOPER.pdf` : CV téléchargeable

## Ajouter un projet

1. Déposer les captures dans `assets/img/projects/<id>/1.webp`, `2.webp`, …
2. Ajouter une entrée dans le tableau `PROJECTS` en haut de `assets/js/main.js`.

## Tester en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

## Domaine osee.dev et page de confidentialité

Le site est servi sur **https://osee.dev** (fichier `CNAME`, GitHub Pages). osee.dev est aussi le domaine de la
société qui édite mes applications : section « Société » de `index.html`, et **`privacy/index.html`**, la politique
de confidentialité des outils de la société (FR + EN), déclarée à Meta, TikTok et X pour leurs applications
développeur. Ses ancres `#suppression` et `#data-deletion` sont les URL de suppression des données demandées par
les plateformes : ne pas les renommer.

- Champs à compléter (raison sociale, RCCM, NIU, adresse, hébergeur, applications) : classe `todo`, surlignée en
  jaune ; retirer la classe une fois rempli, puis la règle `.todo` de `style.css` quand il n'en reste plus.
- Toute modification de fond de la politique (données, prestataires, durées) met à jour la date des deux versions
  et mérite une relecture juridique.

DNS chez le registraire de osee.dev (GitHub Pages) : `A` vers `185.199.108.153`, `185.199.109.153`,
`185.199.110.153`, `185.199.111.153` (et `AAAA` `2606:50c0:8000::153` à `2606:50c0:8003::153`), `CNAME www` vers
`dare-solutions.github.io`. `n8n.osee.dev` et les autres sous-domaines d'outils pointent, eux, vers le cluster.
