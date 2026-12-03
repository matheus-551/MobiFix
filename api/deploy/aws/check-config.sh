#!/usr/bin/env bash
set -euo pipefail

for name in DB_URL DB_USERNAME DB_PASSWORD FIREBASE_PROJECT_ID GOOGLE_APPLICATION_CREDENTIALS CORS_ALLOWED_ORIGINS SMTP_HOST SMTP_USERNAME SMTP_PASSWORD SMTP_FROM VERIFICATION_CODE_SECRET; do
    if [[ -z "${!name:-}" || "${!name}" == *SUBSTITUA* ]]; then
        printf 'Configure a variavel %s em /etc/mobifix/api.env.\n' "$name" >&2
        exit 1
    fi
done

if (( ${#VERIFICATION_CODE_SECRET} < 32 )); then
    echo 'Configure VERIFICATION_CODE_SECRET com pelo menos 32 caracteres.' >&2
    exit 1
fi

if [[ "${SPRING_PROFILES_ACTIVE:-}" != prod || -n "${FIREBASE_AUTH_EMULATOR_HOST:-}" ]]; then
    echo 'Use somente o perfil prod e o Firebase real neste servidor.' >&2
    exit 1
fi

python3 - <<'PY'
import json
import os
import sys

try:
    with open(os.environ['GOOGLE_APPLICATION_CREDENTIALS'], encoding='utf-8') as arquivo:
        credencial = json.load(arquivo)
    valido = (
        credencial.get('type') == 'service_account'
        and credencial.get('project_id') == os.environ['FIREBASE_PROJECT_ID']
        and bool(credencial.get('client_email'))
        and bool(credencial.get('private_key'))
    )
except (OSError, ValueError, AttributeError):
    valido = False

if not valido:
    sys.exit('JSON Firebase ausente, ilegivel, invalido ou de outro projeto.')
PY
