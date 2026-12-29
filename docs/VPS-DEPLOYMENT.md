# Panduan Instalasi & Deployment VPS (`vps.irwansyah-saja.id`)

Panduan ini menyiapkan portofolio web Three.js statis di **`site/`** pada server Linux VPS **`vps.irwansyah-saja.id`** tanpa Node.js/bundler, dengan pemisahan direktori source (`/opt/irwansyah-portfolio`) dan document root publik (`/var/www/vps.irwansyah-saja.id/public`).

> **Catatan keamanan:** Hanya isi folder `site/` (termasuk `vendor/` dan `assets/`) yang dipublikasikan ke web root. File `.git/`, `scripts/`, `docs/`, `README.md`, dan aset root lain **tidak pernah** diekspos ke publik.

---

## 1. Prasyarat Sebelum Instalasi

1. **DNS Record:** Pastikan `A` record (dan `AAAA` jika memakai IPv6) untuk **`vps.irwansyah-saja.id`** sudah mengarah ke IP publik VPS Anda.
   ```powershell
   nslookup vps.irwansyah-saja.id
   ```
2. **Akses SSH:** Anda memiliki akun user dengan hak `sudo` (atau `root` untuk bootstrap awal) di VPS (Ubuntu 22.04/24.04 atau Debian 11/12 untuk installer otomatis).
   > **Hardening SSH (Wajib di Produksi):** Gunakan autentikasi SSH key (`id_ed25519`), nonaktifkan login password (`PasswordAuthentication no`), dan batasi login root (`PermitRootLogin prohibit-password` atau non-root user `sudo`) di `/etc/ssh/sshd_config`.
3. **Firewall / Cloud Security Group:** Port `22` (SSH), `80` (HTTP + ACME Certbot), dan `443` (HTTPS) terbuka di panel provider VPS Anda.

---

## 2. Opsi A — Deploy Langsung dari Windows PC Ini (Paling Cepat)

Cocok jika perubahan portofolio lokal di `D:\Portofolio\Irwansyah1998` **belum di-push ke GitHub** atau ingin langsung diunggah lewat SSH/SCP.

Dari PowerShell di folder `D:\Portofolio\Irwansyah1998`:

```powershell
.\deploy\vps\deploy-from-local.ps1 -SshUser root
```

Jika menggunakan user selain `root`, port SSH khusus, atau SSH private key:

```powershell
.\deploy\vps\deploy-from-local.ps1 -SshUser ubuntu -SshPort 22 -IdentityFile "$HOME\.ssh\id_ed25519"
```

Apa yang dilakukan skrip ini secara otomatis:
1. Menjalankan `python scripts/validate_site.py` di lokal (gagal deploy bila ada error struktur/kontras).
2. Mengemas `site/`, `scripts/validate_site.py`, dan `deploy/vps/` ke arsip `.tar.gz`.
3. Mengunggah via `scp` ke `vps.irwansyah-saja.id`, lalu menjalankan `deploy/vps/install-vps.sh --local-source ...` di VPS (Nginx + UFW SSH-safe + Certbot HTTPS + smoke test).

Tambahkan `-SkipSsl` jika DNS belum selesai propagasi, atau `-SkipUfw` jika Anda mengelola firewall sendiri.

---

## 3. Opsi B — Instalasi Langsung di VPS via GitHub (Ubuntu / Debian)

Setelah perubahan terbaru di-commit dan di-push ke branch `main` GitHub (`irwansyah1998/Irwansyah1998`):

1. Login SSH ke VPS:
   ```bash
   ssh root@vps.irwansyah-saja.id
   ```
2. Clone repositori dan jalankan installer otomatis:
   ```bash
   git clone --depth 1 https://github.com/irwansyah1998/Irwansyah1998.git /opt/irwansyah-portfolio
   sudo bash /opt/irwansyah-portfolio/deploy/vps/install-vps.sh
   ```
3. **Update cepat (zero-downtime) di masa depan** setiap kali ada pembaruan di GitHub:
   ```bash
   sudo bash /opt/irwansyah-portfolio/deploy/vps/update-vps.sh
   ```

Opsi tambahan pada `install-vps.sh`:
- `CERTBOT_EMAIL=nigun1998@gmail.com` — email notifikasi pembaruan SSL Let's Encrypt.
- `--no-ssl` atau `ENABLE_SSL=false` — lewati pemasangan Certbot sementara.
- `--no-ufw` atau `CONFIGURE_UFW=false` — jangan ubah konfigurasi UFW.

---

## 4. Opsi C — Instalasi Manual (Nginx atau Apache)

### Nginx
```bash
sudo apt update && sudo apt install -y nginx rsync certbot python3-certbot-nginx
sudo mkdir -p /var/www/vps.irwansyah-saja.id/public
sudo rsync -a --delete /opt/irwansyah-portfolio/site/ /var/www/vps.irwansyah-saja.id/public/
sudo chown -R www-data:www-data /var/www/vps.irwansyah-saja.id

sudo cp /opt/irwansyah-portfolio/deploy/vps/nginx-vps.irwansyah-saja.id.conf /etc/nginx/sites-available/vps.irwansyah-saja.id
sudo ln -sfn /etc/nginx/sites-available/vps.irwansyah-saja.id /etc/nginx/sites-enabled/vps.irwansyah-saja.id
sudo rm -f /etc/nginx/sites-enabled/default

sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d vps.irwansyah-saja.id --email nigun1998@gmail.com --agree-tos --redirect --hsts
```

### Apache 2.4 (Alternatif bila VPS sudah memakai Apache)
```bash
sudo a2enmod headers expires deflate rewrite ssl
sudo mkdir -p /var/www/vps.irwansyah-saja.id/public
sudo rsync -a --delete /opt/irwansyah-portfolio/site/ /var/www/vps.irwansyah-saja.id/public/
sudo chown -R www-data:www-data /var/www/vps.irwansyah-saja.id

sudo cp /opt/irwansyah-portfolio/deploy/vps/apache-vps.irwansyah-saja.id.conf /etc/apache2/sites-available/vps.irwansyah-saja.id.conf
sudo a2ensite vps.irwansyah-saja.id.conf
sudo apache2ctl configtest && sudo systemctl reload apache2
sudo certbot --apache -d vps.irwansyah-saja.id --email nigun1998@gmail.com --agree-tos --redirect --hsts
```

---

## 5. Verifikasi Pasca-Instalasi

Jalankan pemeriksaan berikut setelah instalasi selesai di VPS:

```bash
# 1. Pastikan HTTPS & header keamanan aktif
curl -fsSI https://vps.irwansyah-saja.id/

# 2. Pastikan Three.js ES module dilayani sebagai JavaScript (bukan text/plain) dan terkompresi gzip
curl -fsSI -H "Accept-Encoding: gzip" https://vps.irwansyah-saja.id/vendor/three.module.min.js

# 3. Pastikan auto-renewal sertifikat SSL berjalan normal
sudo certbot renew --dry-run
```

Buka **`https://vps.irwansyah-saja.id/`** di browser lalu cek:
- Tidak ada error di DevTools Console (khususnya tidak ada blokir CSP atau MIME type).
- Ketiga canvas Three.js (`#bg-canvas`, `#hero-canvas`, `#arch-canvas`) tampil mulus di mode Dark & Light.
- Setelah situs dipastikan live, Anda dapat menambahkan `<link rel="canonical" href="https://vps.irwansyah-saja.id/">` dan `og:url` di `site/index.html` bila diperlukan.

---

## Ringkasan File Deployment

| File | Fungsi |
|---|---|
| `deploy/vps/nginx-vps.irwansyah-saja.id.conf` | Konfigurasi Nginx produksi (gzip, cache Three.js, CSP, security headers, blokir dotfiles) |
| `deploy/vps/apache-vps.irwansyah-saja.id.conf` | Alternatif konfigurasi VirtualHost Apache 2.4 |
| `deploy/vps/install-vps.sh` | Installer otomatis idempoten di VPS Ubuntu/Debian (Nginx + validasi + UFW + Certbot + smoke test) |
| `deploy/vps/update-vps.sh` | Skrip pembaruan cepat dari GitHub dengan validasi sebelum sinkronisasi |
| `deploy/vps/deploy-from-local.ps1` | Skrip PowerShell untuk validasi & deploy langsung dari Windows via SSH/SCP |
