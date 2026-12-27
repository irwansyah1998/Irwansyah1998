#!/usr/bin/env bash
# Production VPS installer for Indra Gunawan Ardiansyah's Three.js Web Portfolio
# Target domain: vps.irwansyah-saja.id (Ubuntu / Debian with Nginx + Certbot)
#
# Usage (Git mode):
#   sudo bash install-vps.sh
#
# Usage (Local uploaded bundle mode, e.g. via deploy-from-local.ps1):
#   sudo bash install-vps.sh --local-source /tmp/portfolio-bundle
#
# Optional environment overrides:
#   DOMAIN=vps.irwansyah-saja.id
#   REPO_URL=https://github.com/irwansyah1998/Irwansyah1998.git
#   BRANCH=main
#   CERTBOT_EMAIL=nigun1998@gmail.com
#   ENABLE_SSL=true            # set false to skip Let's Encrypt
#   CONFIGURE_UFW=true         # set false to leave firewall untouched

set -euo pipefail

DOMAIN="${DOMAIN:-vps.irwansyah-saja.id}"
REPO_URL="${REPO_URL:-https://github.com/irwansyah1998/Irwansyah1998.git}"
BRANCH="${BRANCH:-main}"
SOURCE_DIR="${SOURCE_DIR:-/opt/irwansyah-portfolio}"
WEB_ROOT="${WEB_ROOT:-/var/www/${DOMAIN}/public}"
NGINX_SITE="/etc/nginx/sites-available/${DOMAIN}"
NGINX_LINK="/etc/nginx/sites-enabled/${DOMAIN}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:-nigun1998@gmail.com}"
ENABLE_SSL="${ENABLE_SSL:-true}"
CONFIGURE_UFW="${CONFIGURE_UFW:-true}"
LOCAL_SOURCE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --local-source)
      LOCAL_SOURCE="${2:-}"
      shift 2
      ;;
    --no-ssl)
      ENABLE_SSL="false"
      shift
      ;;
    --no-ufw)
      CONFIGURE_UFW="false"
      shift
      ;;
    -h|--help)
      sed -n '2,18p' "$0"
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERROR: Please run this script with sudo or as root." >&2
  exit 1
fi

if ! command -v apt-get >/dev/null 2>&1; then
  echo "ERROR: This automated installer targets Debian/Ubuntu (apt-get)." >&2
  echo "For RHEL/AlmaLinux/Rocky, copy site/ to ${WEB_ROOT} and use deploy/vps/nginx-${DOMAIN}.conf manually." >&2
  exit 1
fi

echo "==> [1/7] Installing Nginx, Git, Rsync, Python 3, Curl, and Certbot..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx git rsync python3 curl ca-certificates certbot python3-certbot-nginx

echo "==> [2/7] Preparing portfolio source files..."
if [[ -n "${LOCAL_SOURCE}" ]]; then
  if [[ ! -d "${LOCAL_SOURCE}/site" ]]; then
    echo "ERROR: --local-source directory must contain a site/ folder: ${LOCAL_SOURCE}" >&2
    exit 1
  fi
  mkdir -p "${SOURCE_DIR}"
  rsync -a --delete --exclude '.git' "${LOCAL_SOURCE}/" "${SOURCE_DIR}/"
else
  if [[ -d "${SOURCE_DIR}/.git" ]]; then
    git -C "${SOURCE_DIR}" fetch origin "${BRANCH}"
    git -C "${SOURCE_DIR}" checkout "${BRANCH}"
    git -C "${SOURCE_DIR}" pull --ff-only origin "${BRANCH}"
  else
    rm -rf "${SOURCE_DIR}"
    git clone --branch "${BRANCH}" --depth 1 "${REPO_URL}" "${SOURCE_DIR}"
  fi
fi

if [[ -f "${SOURCE_DIR}/scripts/validate_site.py" ]]; then
  echo "==> [3/7] Running portfolio static & contrast validator..."
  python3 "${SOURCE_DIR}/scripts/validate_site.py"
else
  echo "==> [3/7] Checking required site entry point..."
  test -f "${SOURCE_DIR}/site/index.html"
  test -f "${SOURCE_DIR}/site/vendor/three.module.min.js"
  test -f "${SOURCE_DIR}/site/vendor/three.core.min.js"
fi

echo "==> [4/7] Publishing static site/ to ${WEB_ROOT}..."
mkdir -p "${WEB_ROOT}"
rsync -a --delete "${SOURCE_DIR}/site/" "${WEB_ROOT}/"

# Generate clean domain-specific robots.txt & sitemap.xml in published web root
cat > "${WEB_ROOT}/robots.txt" <<EOF
User-agent: *
Allow: /

Sitemap: https://${DOMAIN}/sitemap.xml
EOF

TODAY="$(date -u +%Y-%m-%d)"
cat > "${WEB_ROOT}/sitemap.xml" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://${DOMAIN}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
EOF

chown -R www-data:www-data "/var/www/${DOMAIN}"
find "/var/www/${DOMAIN}" -type d -exec chmod 755 {} +
find "/var/www/${DOMAIN}" -type f -exec chmod 644 {} +

echo "==> [5/7] Configuring Nginx server block for ${DOMAIN}..."
TEMPLATE_CONF="${SOURCE_DIR}/deploy/vps/nginx-vps.irwansyah-saja.id.conf"
if [[ -f "${TEMPLATE_CONF}" ]]; then
  sed "s/vps\.irwansyah-saja\.id/${DOMAIN}/g" "${TEMPLATE_CONF}" > "${NGINX_SITE}"
else
  echo "ERROR: Missing Nginx config template: ${TEMPLATE_CONF}" >&2
  exit 1
fi

ln -sfn "${NGINX_SITE}" "${NGINX_LINK}"
if [[ -L /etc/nginx/sites-enabled/default ]]; then
  rm -f /etc/nginx/sites-enabled/default
fi

nginx -t
systemctl enable nginx >/dev/null 2>&1 || true
systemctl reload nginx

if [[ "${CONFIGURE_UFW}" == "true" ]] && command -v ufw >/dev/null 2>&1; then
  echo "==> [6/7] Configuring UFW firewall (preserving SSH access first)..."
  ufw allow OpenSSH >/dev/null
  ufw allow 'Nginx Full' >/dev/null
  if ufw status | grep -qi "inactive"; then
    ufw --force enable >/dev/null
  fi
else
  echo "==> [6/7] Skipping UFW configuration."
fi

if [[ "${ENABLE_SSL}" == "true" ]]; then
  echo "==> [7/7] Checking DNS and provisioning HTTPS via Let's Encrypt..."
  if getent hosts "${DOMAIN}" >/dev/null 2>&1; then
    if certbot --nginx \
      -d "${DOMAIN}" \
      --non-interactive \
      --agree-tos \
      --email "${CERTBOT_EMAIL}" \
      --redirect \
      --hsts; then
      systemctl enable certbot.timer >/dev/null 2>&1 || true
      echo "PASS: HTTPS certificate active for https://${DOMAIN}"
    else
      echo "WARN: Certbot failed (verify DNS A record points to this VPS IP and port 80 is reachable)."
      echo "      Retry later with: sudo certbot --nginx -d ${DOMAIN} --redirect --hsts"
    fi
  else
    echo "WARN: DNS for ${DOMAIN} does not resolve yet; skipping Certbot for now."
    echo "      Once DNS A record points to this VPS, run: sudo certbot --nginx -d ${DOMAIN} --redirect --hsts"
  fi
else
  echo "==> [7/7] Skipping SSL setup (--no-ssl / ENABLE_SSL=false)."
fi

echo "==> Running local HTTP smoke test on VPS..."
curl -fsSI -H "Host: ${DOMAIN}" http://127.0.0.1/ | head -n 5
curl -fsSI -H "Host: ${DOMAIN}" http://127.0.0.1/vendor/three.module.min.js | head -n 5

echo ""
echo "=================================================================="
echo "Deployment complete for ${DOMAIN}"
echo "Published static root : ${WEB_ROOT}"
echo "Source directory      : ${SOURCE_DIR}"
echo "Nginx config          : ${NGINX_SITE}"
echo "Update later with     : sudo bash ${SOURCE_DIR}/deploy/vps/update-vps.sh"
echo "=================================================================="
