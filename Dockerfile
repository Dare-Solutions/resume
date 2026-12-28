# Site web.osee.dev (CV + section Société + politique de confidentialité) : nginx non root (uid 101), port 8080.
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html 404.html /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY file/ /usr/share/nginx/html/file/
COPY privacy/ /usr/share/nginx/html/privacy/
EXPOSE 8080
