#!/usr/bin/env bash
set -euo pipefail

if [[ $EUID -ne 0 || $# -ne 1 || ! "$1" =~ ^[0-9a-f]{40}$ ]]; then
    echo 'Uso: sudo /usr/local/sbin/mobifix-deploy SHA_COMPLETO_DO_COMMIT' >&2
    exit 1
fi

exec 9>/run/lock/mobifix-deploy.lock
flock -n 9 || { echo 'Outro deploy esta em andamento.' >&2; exit 1; }

revision=$1
source_jar="/var/lib/mobifix-deploy/api-$revision.jar"
release_jar="/opt/mobifix/releases/api-$revision.jar"
current_jar=/opt/mobifix/current.jar

if [[ ! -f "$source_jar" || -L "$source_jar" || ! -s "$source_jar" ]]; then
    echo 'JAR de entrada ausente, vazio ou simbolico.' >&2
    exit 1
fi

/usr/bin/jar tf "$source_jar" >/dev/null
if [[ -e "$release_jar" ]]; then
    cmp -s "$source_jar" "$release_jar" || { echo 'Esta revisao ja possui outro JAR.' >&2; exit 1; }
else
    install -o root -g mobifix -m 0640 "$source_jar" "$release_jar"
fi

# readlink -f pode retornar o proprio caminho quando o arquivo ainda nao existe.
# So ha rollback quando o link ja apontava para um JAR existente antes do deploy.
previous_jar=
if [[ -L "$current_jar" && -f "$current_jar" ]]; then
    previous_jar=$(readlink -f "$current_jar")
fi

activate() {
    ln -sfn "$1" /opt/mobifix/current.next || return 1
    mv -Tf /opt/mobifix/current.next "$current_jar" || return 1
    systemctl reset-failed mobifix-api.service || return 1
    systemctl restart mobifix-api.service
}

healthy() {
    for ((attempt = 0; attempt < 60; attempt++)); do
        if systemctl is-active --quiet mobifix-api.service &&
            curl --fail --silent --max-time 3 http://127.0.0.1:8080/api/v1/tipos-veiculo >/dev/null; then
            return 0
        fi
        sleep 2
    done
    return 1
}

if activate "$release_jar" && healthy; then
    echo "Deploy concluido: $revision"
    exit 0
fi

echo 'Nova versao nao ficou saudavel. Verifique journalctl -u mobifix-api.' >&2
if [[ -n "$previous_jar" && -f "$previous_jar" && "$previous_jar" != "$release_jar" ]]; then
    if activate "$previous_jar" && healthy; then
        echo 'Versao anterior restaurada. O banco nao foi revertido.' >&2
    else
        echo 'Falha ao restaurar a versao anterior; intervencao necessaria.' >&2
    fi
else
    systemctl stop mobifix-api.service
    echo 'Sem versao anterior diferente para restaurar.' >&2
fi
exit 1
