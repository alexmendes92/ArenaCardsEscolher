#!/usr/bin/env bash
set -euo pipefail
component=$1
action=$2
sha=$3
revision=$4
base=/var/workspaces/arenacards-escolher
unit=
case "$component" in
  site) live=$base/dist ;;
  prices) live=$base/dist-server; unit=arenacards-escolher-prices ;;
  accounts) base=/opt/arenacards-contas; live=$base/current; unit=arenacards-contas ;;
  commerce) base=/opt/arenacards-commerce; live=$base/current; unit=arenacards-commerce ;;
  *) exit 2 ;;
esac

probe() {
  curl --fail --silent --show-error --max-time 5 "$@"
}
health() {
  case "$component" in
    site)
      # O SNI do origin pode diferir do Host HTTP servido pelo proxy público.
      local domain=arenacards.com.br tls=arenacards.com.br origin cfg=/etc/nginx/sites-enabled/arenacards-escolher
      if [[ -r $cfg ]]; then
        origin=$(awk '$1=="ssl_certificate" {split($2,a,"/");print a[5];exit}' "$cfg")
        if [[ $origin =~ ^([0-9]{1,3}\.){4}sslip\.io$ ]]; then tls=$origin; fi
      fi
      for page in escolher admin/precos; do
        probe --resolve "$tls:443:127.0.0.1" -H "Host: $domain" "https://$tls/$page/" |
          cmp -s - "$live/$page/index.html" || return 1
      done ;;
    prices) probe http://127.0.0.1:3202/api/precos/health | grep -q '"ok":true' ;;
    accounts) probe -H 'X-Arena-Conta: 1' http://127.0.0.1:3203/api/conta/eu | grep -q '"profile":null' ;;
    commerce) probe http://127.0.0.1:3204/health | grep -q '"ok":true' ;;
  esac
}
restart() {
  if [[ -n $unit ]]; then sudo -n systemctl restart "$unit.service" || return 1; fi
  for i in {1..10}; do health && return 0; sleep 1; done
  return 1
}
report() {
  local active ref
  active=$(realpath -e "$live")
  echo "OK $component"
  if [[ $active == "$base/releases/$component."* && -f $active.revision ]]; then
    read -r ref < "$active.revision"
    [[ $ref =~ ^[0-9a-f]{40}$ ]] || return 1
    echo "GitHub main: $ref"
  fi
}
if [[ $action == health ]]; then health; report; exit; fi
cd "$base"
umask 022
mkdir -p releases
exec 9>"releases/.$component.lock"
flock -n 9
previous=$base/releases/.$component.previous
old=
if [[ -L $live ]]; then
  old=$(realpath -e "$live")
  [[ -d $old && $old == "$base/releases/$component."* ]] || exit 3
elif [[ -e $live ]]; then
  echo 'Preserve a versão inicial em releases antes da ativação.' >&2
  exit 3
fi
case "$action" in
  publish)
    [[ $revision =~ ^[0-9a-f]{40}$ && $sha =~ ^[0-9a-f]{64}$ ]] || exit 2
    next=$(mktemp -d "$base/releases/$component.XXXXXXXX")
    cat > "$next.tar"
    echo "$sha  $next.tar" | sha256sum -c -
    tar --no-same-owner --no-same-permissions -xf "$next.tar" -C "$next"
    unlink "$next.tar"
    printf '%s\n' "$revision" > "$next.revision"
    if [[ $component == site ]]; then
      # Guarde uma geração de chunks para abas já abertas, sem copiar dados ou mapas.
      find "$next/assets" -maxdepth 1 -type f -printf '%f\n' > "$next.assets"
      if [[ -n $old && -d $old/assets ]]; then
        while IFS= read -r asset; do
          [[ $asset =~ ^[a-zA-Z0-9_.-]+-[a-zA-Z0-9_-]{8}\.(js|css|webp)$ ]] || continue
          if [[ -f $old/assets/$asset && ! -L $old/assets/$asset && ! -e $next/assets/$asset ]]; then
            cp "$old/assets/$asset" "$next/assets/"
          fi
        done < <(if [[ -f $old.assets ]]; then cat "$old.assets"; else find "$old/assets" -maxdepth 1 -type f -printf '%f\n'; fi)
      fi
    fi
    chmod 755 "$next" ;;
  rollback)
    [[ -n $old && -L $previous ]]
    next=$(realpath -e "$previous")
    [[ -d $next && $next == "$base/releases/$component."* && $next != "$old" ]] ;;
  *) exit 2 ;;
esac
swap() {
  ln -s "$1" "$2.tmp.$$"
  mv -Tf "$2.tmp.$$" "$2"
}
restore() {
  trap - EXIT HUP INT TERM
  echo "Falha ao ativar $component. Revertendo." >&2
  if [[ -n $old ]]; then
    swap "$old" "$live"
    restart || echo "ALERTA: versão anterior indisponível" >&2
  else
    unlink "$live"
    if [[ -n $unit ]]; then sudo -n systemctl stop "$unit.service"; fi
  fi
  exit 1
}
swap "$next" "$live"
trap restore EXIT
trap 'exit 1' HUP INT TERM
restart
if [[ -n $old ]]; then swap "$old" "$previous"; fi
trap - EXIT HUP INT TERM
echo "Ativo: $next"
report
