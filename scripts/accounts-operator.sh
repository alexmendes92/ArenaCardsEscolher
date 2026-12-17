#!/bin/bash
set -euo pipefail
if (( $# > 1 )); then
  echo 'Uso: accounts-operator.sh [check|snapshot|operator]' >&2
  exit 64
fi
case "${1-operator}" in
  check|snapshot) args=(cli.mjs "$1") ;;
  operator) args=(index.mjs operator) ;;
  *) exit 64 ;;
esac
cd /opt/arenacards-contas/current
set -a
source /etc/arenacards-contas/service.env
set +a
exec /usr/bin/setpriv --reuid=accontas --regid=accontas --init-groups --no-new-privs /usr/local/bin/node "${args[@]}"
