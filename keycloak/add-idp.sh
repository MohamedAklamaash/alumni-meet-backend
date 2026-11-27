#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 3 ]; then
  echo "usage: $0 <providerId> <clientId> <clientSecret> [alias]"
  echo "providerId examples: google, github, microsoft, facebook, linkedin-openid-connect"
  exit 1
fi

provider="$1"; client_id="$2"; client_secret="$3"; alias="${4:-$provider}"
kc=(docker compose exec -T keycloak /opt/keycloak/bin/kcadm.sh)

"${kc[@]}" config credentials --server http://localhost:8080 --realm master \
  --user "${KEYCLOAK_ADMIN:-admin}" --password "${KEYCLOAK_ADMIN_PASSWORD:-admin}" >/dev/null

"${kc[@]}" create identity-provider/instances -r alumni \
  -s "alias=$alias" -s "providerId=$provider" -s enabled=true -s trustEmail=true \
  -s "config.clientId=$client_id" -s "config.clientSecret=$client_secret" \
  -s "config.defaultScope=openid email profile"

echo "Added '$alias'. The redirect URI to register with the provider is:"
echo "  \${KC_PUBLIC_URL}/realms/alumni/broker/$alias/endpoint"
