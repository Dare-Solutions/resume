#!/usr/bin/env bash
# Mise en place du site osee.dev sur le cluster k3s (master mail.osee-dev.cm), étapes idempotentes.
# À lancer sur le master, depuis un clone de ce dépôt (ex. /root/projects/osee-site), APRÈS un
# premier passage du pipeline sur main (l'image ghcr.io/dare-solutions/osee-site:main doit exister) :
#
#   CLOUDFLARE_API_TOKEN=<jeton Cloudflare, Zone.DNS:Edit sur osee.dev> GH_TOKEN=<PAT du dépôt, Secrets: write> \
#     scripts/master-bootstrap.sh [all|check|issuer|secrets|deploy|cert|cicd]
#
#   check    DNS de osee.dev et www.osee.dev, Ingress existant sur osee.dev, secret ghcr-pull de ktoon
#   issuer   ClusterIssuer letsencrypt-cloudflare (validation DNS-01 par l'API Cloudflare) et son jeton
#   secrets  namespace osee-site, secret ghcr-pull copié de ktoon, attaché au ServiceAccount default
#   deploy   manifestes copiés dans platform-k3s/apps (sans écraser une version modifiée), apply, rollout
#   cert     attente du certificat osee-dev-tls, contrôle HTTPS de / et /privacy/
#   cicd     RBAC github-deployer, kubeconfig restreint vérifié, secret GitHub KUBECONFIG_B64
# Aucun secret n'est affiché.
set -euo pipefail

REPO="Dare-Solutions/resume"
NS="osee-site"
HOSTS=(osee.dev www.osee.dev)
PLATFORM="${PLATFORM:-/root/projects/platform-k3s}"
APPS="$PLATFORM/apps"
API_SERVER="${API_SERVER:-https://167.86.124.136:6443}"
CA_FILE="${CA_FILE:-/var/lib/rancher/k3s/server/tls/server-ca.crt}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
STEP="${1:-all}"

say() { printf '\n== %s\n' "$*"; }
need() { command -v "$1" >/dev/null || { echo "commande absente : $1"; exit 1; }; }
need kubectl; need curl

step_check() {
  say "check : DNS et prérequis"
  for h in "${HOSTS[@]}"; do
    # Proxy Cloudflare actif : le nom résout vers Cloudflare, pas vers le master. On vérifie qu'il résout.
    ip="$(getent ahostsv4 "$h" | awk 'NR==1{print $1}')"
    printf '   %-14s -> %s\n' "$h" "${ip:-(introuvable)}"
    [ -n "$ip" ] || { echo "   $h ne résout pas"; exit 1; }
  done
  if kubectl get ingress -A -o jsonpath='{range .items[*]}{.metadata.namespace}/{.metadata.name} {.spec.rules[*].host}{"\n"}{end}' \
      | awk '{for(i=2;i<=NF;i++) if($i=="osee.dev"||$i=="www.osee.dev") print $1}' | grep -v '^osee-site/' ; then
    echo "   un autre Ingress sert déjà osee.dev (ci-dessus) : le retirer ou l'adapter avant l'étape deploy"; exit 1
  fi
  kubectl -n ktoon get secret ghcr-pull >/dev/null || { echo "   secret ghcr-pull absent du namespace ktoon"; exit 1; }
  echo "   ok"
}

step_issuer() {
  say "issuer : ClusterIssuer letsencrypt-cloudflare (DNS-01)"
  [ -n "${CLOUDFLARE_API_TOKEN:-}" ] || { echo "   CLOUDFLARE_API_TOKEN manquant (jeton API Cloudflare : Zone > DNS > Edit, zone osee.dev)"; exit 1; }
  # Même adresse de compte ACME que l'émetteur existant ; rien n'est affiché.
  local email; email="$(kubectl get clusterissuer letsencrypt-prod -o jsonpath='{.spec.acme.email}')"
  [ -n "$email" ] || { echo "   e-mail ACME introuvable sur letsencrypt-prod"; exit 1; }
  kubectl -n cert-manager create secret generic cloudflare-api-token \
    --from-file=api-token=<(printf %s "$CLOUDFLARE_API_TOKEN") --dry-run=client -o yaml | kubectl apply -f - >/dev/null
  mkdir -p "$PLATFORM/tls"
  sed "s|__ACME_EMAIL__|$email|" "$HERE/deploy/k3s/letsencrypt-cloudflare.yaml" > "$PLATFORM/tls/letsencrypt-cloudflare.yaml"
  kubectl apply --dry-run=server -f "$PLATFORM/tls/letsencrypt-cloudflare.yaml" >/dev/null
  kubectl apply -f "$PLATFORM/tls/letsencrypt-cloudflare.yaml"
  kubectl wait clusterissuer letsencrypt-cloudflare --for=condition=Ready --timeout=120s
}

step_secrets() {
  say "secrets : namespace $NS et ghcr-pull"
  kubectl create namespace "$NS" --dry-run=client -o yaml | kubectl apply -f - >/dev/null
  # Copie sans afficher le contenu : même PAT classique read:packages que ktoon et pawapay-router.
  kubectl -n "$NS" create secret generic ghcr-pull --type=kubernetes.io/dockerconfigjson \
    --from-file=.dockerconfigjson=<(kubectl -n ktoon get secret ghcr-pull -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d) \
    --dry-run=client -o yaml | kubectl apply -f - >/dev/null
  kubectl -n "$NS" patch serviceaccount default -p '{"imagePullSecrets":[{"name":"ghcr-pull"}]}' >/dev/null
  echo "   ghcr-pull copié et attaché au ServiceAccount default"
}

install_manifest() {
  local src="$HERE/deploy/k3s/$1" dst="$APPS/$1"
  mkdir -p "$APPS"
  if [ -f "$dst" ] && ! cmp -s "$src" "$dst"; then
    echo "   $dst diffère de deploy/k3s/$1 : le fichier du master fait foi, il est conservé"
    diff -u "$dst" "$src" | head -40 || true
  else
    cp "$src" "$dst"
  fi
}

step_deploy() {
  say "deploy : manifestes et rollout"
  install_manifest osee-site.yaml
  install_manifest osee-site-cicd.yaml
  kubectl apply --dry-run=server -f "$APPS/osee-site.yaml" >/dev/null
  kubectl apply -f "$APPS/osee-site.yaml"
  kubectl -n "$NS" rollout status deploy/site --timeout=180s
  kubectl -n "$NS" get pods -o wide
}

step_cert() {
  say "cert : certificat osee-dev-tls"
  kubectl -n "$NS" wait certificate osee-dev-tls --for=condition=Ready --timeout=300s \
    || { echo "   certificat pas prêt : kubectl -n $NS describe certificate osee-dev-tls"; exit 1; }
  for u in https://osee.dev/ https://osee.dev/privacy/ https://www.osee.dev/; do
    printf '   %-28s -> %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 15 "$u" || true)"
  done
}

step_cicd() {
  say "cicd : compte github-deployer et KUBECONFIG_B64"
  kubectl apply --dry-run=server -f "$APPS/osee-site-cicd.yaml" >/dev/null
  kubectl apply -f "$APPS/osee-site-cicd.yaml"
  local token="" kc
  for _ in $(seq 1 10); do
    token="$(kubectl -n "$NS" get secret github-deployer-token -o jsonpath='{.data.token}' 2>/dev/null | base64 -d || true)"
    [ -n "$token" ] && break; sleep 1
  done
  [ -n "$token" ] || { echo "   jeton du ServiceAccount non émis"; exit 1; }
  kc="$(mktemp)"; chmod 600 "$kc"; trap 'rm -f "$kc"' RETURN
  cat > "$kc" <<KC
apiVersion: v1
kind: Config
clusters:
  - name: k3s-lab
    cluster: {server: $API_SERVER, certificate-authority-data: $(base64 -w0 "$CA_FILE")}
users:
  - name: github-deployer
    user: {token: $token}
contexts:
  - name: $NS
    context: {cluster: k3s-lab, user: github-deployer, namespace: $NS}
current-context: $NS
KC
  check() { local want="$1"; shift; local got; got="$(KUBECONFIG="$kc" kubectl auth can-i "$@" 2>/dev/null || true)"
    printf '   can-i %-28s -> %s\n' "$*" "$got"; [ "$got" = "$want" ] || { echo "   droits inattendus"; exit 1; }; }
  check yes patch deployments
  check yes get pods
  check no  get secrets
  check no  delete deployments
  check no  get pods -n ktoon
  check no  get pods -n platform
  if [ -n "${GH_TOKEN:-}" ]; then
    need gh; export GH_TOKEN
    base64 -w0 "$kc" | gh secret set KUBECONFIG_B64 --repo "$REPO"
    echo "   secret GitHub KUBECONFIG_B64 posé"
  else
    echo "   GH_TOKEN absent : KUBECONFIG_B64 non posé"
  fi
  trap - RETURN; rm -f "$kc"
}

case "$STEP" in
  all) step_check; step_issuer; step_secrets; step_deploy; step_cert; step_cicd ;;
  check|issuer|secrets|deploy|cert|cicd) "step_$STEP" ;;
  *) echo "étape inconnue : $STEP"; exit 1 ;;
esac
echo
echo "Terminé. https://osee.dev  ·  https://osee.dev/privacy/"
