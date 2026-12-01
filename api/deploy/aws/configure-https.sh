#!/usr/bin/env bash
set -euo pipefail

if [[ $EUID -ne 0 || $# -ne 2 ]]; then
    echo 'Uso: sudo /usr/local/sbin/mobifix-https DOMINIO EMAIL_CERTIFICADO' >&2
    exit 1
fi
domain=$1
email=$2
if [[ ! "$domain" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ || "$domain" != *.* || "$domain" == *..* ]]; then
    echo 'Informe um dominio DNS valido, minusculo e sem protocolo ou caminho.' >&2
    exit 1
fi

config=/etc/nginx/conf.d/mobifix.conf
if [[ ! -e "/etc/letsencrypt/live/$domain/fullchain.pem" ]]; then
    cat >"$config" <<EOF
server {
    listen 80;
    server_name $domain;
    location /.well-known/acme-challenge/ { root /var/www/letsencrypt; }
    location / { return 404; }
}
EOF
    nginx -t
    systemctl reload nginx
fi

certbot certonly --webroot -w /var/www/letsencrypt --non-interactive --agree-tos --email "$email" -d "$domain"
sed "s/@@API_DOMAIN@@/$domain/g" /usr/local/share/mobifix/nginx.conf.template >"$config"
nginx -t
systemctl reload nginx
# O pacote RPM usa certbot-renew.timer; o pacote Ubuntu usa certbot.timer.
if systemctl cat certbot-renew.timer >/dev/null 2>&1; then
    systemctl enable --now certbot-renew.timer
else
    systemctl enable --now certbot.timer
fi
echo "HTTPS configurado para $domain."
