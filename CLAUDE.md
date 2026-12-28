# CLAUDE.md — CV et site web.osee.dev

Site statique (HTML, CSS, JavaScript natif) : CV, section « Société », politique de confidentialité des outils de
la société (`privacy/`). Servi sur https://web.osee.dev par le cluster k3s (voir `README.md`), et sur GitHub Pages.

- La CSP de `nginx.conf` n'autorise que le site, les polices Google et les scripts/styles en ligne. Toute nouvelle
  ressource externe (script, image, iframe, API) doit y être ajoutée, sinon elle est bloquée en production.
- `privacy/index.html` est un document à portée juridique déclaré à Meta, TikTok et X : une modification de fond
  met à jour la date des deux versions (FR et EN), les garde alignées, conserve les ancres `#suppression` et
  `#data-deletion` (vérifiée par la CI) ; recommander une relecture juridique.
- Une nouvelle marque ou un nouveau prestataire (IA, hébergeur, e-mail) se reporte dans « Ce que fait l'outil » et
  « Avec qui les données sont partagées », et dans la section Société de `index.html`.
- Déploiement par merge sur `main` ; manifeste de référence `platform-k3s/apps/osee-site.yaml` sur le master.
  Ne jamais afficher un secret, ne pas toucher aux autres namespaces.
