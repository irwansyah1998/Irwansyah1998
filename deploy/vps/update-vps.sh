#!/usr/bin/env bash
# Zero-downtime update script for vps.irwansyah-saja.id
# Pulls latest main branch, validates site structure/contrast, and syncs site/ to Nginx root.

set -euo pipefail

DOMAIN="${DOMAIN:-vps.irwansyah-saja.id}"
BRANCH="${BRANCH:-main}"
SOURCE_DIR="${SOURCE_DIR:-/opt/irwansyah-portfolio}"
WEB_ROOT="${WEB_ROOT:-/var/www/${DOMAIN}/public}"

if [[ "${EUID}" -ne 0 ]]; then
  echo "ERROR: Run with sudo: sudo bash $0" >&2
  exit 1
fi

if [[ ! -d "${SOURCE_DIR}/.git" ]]; then
  echo "ERROR: Git repository not found at ${SOURCE_DIR}. Run install-vps.sh first." >&2
  exit 1
fi

echo "==> Pulling latest commits from origin/${BRANCH}..."
git -C "${SOURCE_DIR}" fetch origin "${BRANCH}"
git -C "${SOURCE_DIR}" checkout "${BRANCH}"
git -C "${SOURCE_DIR}" pull --ff-only origin "${BRANCH}"

echo "==> Validating portfolio site before publishing..."
python3 "${SOURCE_DIR}/scripts/validate_site.py"

echo "==> Syncing site/ to ${WEB_ROOT}..."
rsync -a --delete \
  --exclude 'robots.txt' \
  --exclude 'sitemap.xml' \
  "${SOURCE_DIR}/site/" "${WEB_ROOT}/"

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

echo "==> Verifying Nginx response..."
nginx -t
systemctl reload nginx
curl -fsSI -H "Host: ${DOMAIN}" http://127.0.0.1/ | head -n 3
echo "PASS: https://${DOMAIN} updated successfully."
