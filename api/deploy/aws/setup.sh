#!/usr/bin/env bash
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
    echo 'Execute como administrador: sudo bash api/deploy/aws/setup.sh' >&2
    exit 1
fi
# shellcheck source=/dev/null
source /etc/os-release
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ "$(uname -m)" != x86_64 ]]; then
    echo 'Este instalador requer arquitetura x86_64.' >&2
    exit 1
fi

case "$ID:$VERSION_ID" in
    ubuntu:24.04)
        apt-get update
        apt-get install -y ca-certificates curl gnupg python3 postgresql nginx certbot unzip
        curl --fail --silent --show-error https://apt.corretto.aws/corretto.key |
            gpg --dearmor --batch --yes -o /usr/share/keyrings/corretto-keyring.gpg
        echo 'deb [signed-by=/usr/share/keyrings/corretto-keyring.gpg] https://apt.corretto.aws stable main' >/etc/apt/sources.list.d/corretto.list
        apt-get update
        apt-get install -y java-25-amazon-corretto-jdk
        ;;
    amzn:2023)
        # O curl-minimal ja fornece o executavel curl no Amazon Linux.
        dnf install -y --releasever=latest ca-certificates curl-minimal python3 \
            postgresql16 postgresql16-server nginx certbot java-25-amazon-corretto-devel unzip

        # Inicialize apenas um banco novo. Nunca recrie ou reconfigure dados existentes.
        if [[ ! -f /var/lib/pgsql/data/PG_VERSION ]]; then
            postgresql-setup --initdb
            cat >/var/lib/pgsql/data/pg_hba.conf <<'EOF'
# Administracao local por identidade do sistema; conexoes TCP locais com senha.
local   all   all                         peer
host    all   all   127.0.0.1/32           scram-sha-256
host    all   all   ::1/128                scram-sha-256
EOF
        fi
        ;;
    *)
        echo 'Sistemas suportados: Amazon Linux 2023 ou Ubuntu 24.04 LTS, em EC2 dedicada.' >&2
        exit 1
        ;;
esac
/usr/bin/java -version

if ! id mobifix >/dev/null 2>&1; then
    useradd --system --user-group --home-dir /opt/mobifix --shell /usr/sbin/nologin mobifix
fi
if ! id mobifix-deploy >/dev/null 2>&1; then
    useradd --create-home --user-group --shell /bin/bash mobifix-deploy
fi
install -d -o root -g root -m 0755 /opt/mobifix /opt/mobifix/releases /usr/local/lib/mobifix /usr/local/share/mobifix
install -d -o root -g mobifix -m 0750 /etc/mobifix
install -d -o mobifix-deploy -g mobifix-deploy -m 0700 /var/lib/mobifix-deploy /home/mobifix-deploy/.ssh
install -d -o root -g root -m 0755 /var/www/letsencrypt /etc/letsencrypt/renewal-hooks/deploy

if [[ ! -e /etc/mobifix/api.env ]]; then
    install -o root -g root -m 0600 "$script_dir/api.env.example" /etc/mobifix/api.env
fi
install -o root -g root -m 0755 "$script_dir/check-config.sh" /usr/local/lib/mobifix/check-config.sh
install -o root -g root -m 0755 "$script_dir/deploy.sh" /usr/local/sbin/mobifix-deploy
install -o root -g root -m 0755 "$script_dir/configure-https.sh" /usr/local/sbin/mobifix-https
install -o root -g root -m 0644 "$script_dir/nginx.conf.template" /usr/local/share/mobifix/nginx.conf.template
install -o root -g root -m 0644 "$script_dir/mobifix-api.service" /etc/systemd/system/mobifix-api.service
echo 'mobifix-deploy ALL=(root) NOPASSWD: /usr/local/sbin/mobifix-deploy *' >/etc/sudoers.d/mobifix-deploy
chmod 0440 /etc/sudoers.d/mobifix-deploy
visudo -cf /etc/sudoers.d/mobifix-deploy

cat >/etc/letsencrypt/renewal-hooks/deploy/mobifix-nginx <<'EOF'
#!/bin/sh
systemctl reload nginx
EOF
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/mobifix-nginx
# Preserve o SELinux; habilite somente o encaminhamento de rede do Nginx se exigido.
if command -v getenforce >/dev/null 2>&1 && [[ "$(getenforce)" == Enforcing ]]; then
    setsebool -P httpd_can_network_connect on
    restorecon -R /var/www/letsencrypt
fi
systemctl daemon-reload
systemctl enable mobifix-api.service
systemctl enable --now postgresql.service nginx.service
echo 'Base instalada. Configure banco, api.env, JSON Firebase, chave SSH e HTTPS conforme docs/deploy-aws.md.'
echo 'A API somente sera iniciada apos instalar o primeiro JAR.'
