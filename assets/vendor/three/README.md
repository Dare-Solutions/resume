# three.js (r188), bundle local

`three.custom.min.js` est un bundle ESM minifié de [three.js](https://threejs.org) 0.188.0 (licence MIT, voir `LICENSE`),
réduit aux classes listées dans `entry.js`. Il est servi par le site lui-même : la CSP (`nginx.conf`) n'autorise
que `'self'`, et aucun CDN n'est nécessaire.

Régénérer après une modification de `entry.js` :

```bash
npm i --no-save three@0.188.0 esbuild
npx esbuild assets/vendor/three/entry.js --bundle --format=esm --minify --legal-comments=none --outfile=assets/vendor/three/three.custom.min.js
```
