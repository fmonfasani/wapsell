#!/bin/sh
set -eu

# Development/bootstrap certificates belong to the writable container layer,
# never to an image layer. Existing Let's Encrypt certificates are preserved.
for domain in api.wapsell.com wapsell.com admin.wapsell.com; do
  certificate_dir="/etc/letsencrypt/live/$domain"
  certificate="$certificate_dir/fullchain.pem"
  private_key="$certificate_dir/privkey.pem"
  chain="$certificate_dir/chain.pem"

  mkdir -p "$certificate_dir"

  if [ ! -s "$certificate" ] && [ ! -s "$private_key" ]; then
    temporary_dir="$(mktemp -d)"
    openssl req -x509 -nodes -days 1 -newkey rsa:2048 \
      -keyout "$temporary_dir/privkey.pem" \
      -out "$temporary_dir/fullchain.pem" \
      -subj "/CN=$domain" 2>/dev/null
    install -m 600 "$temporary_dir/privkey.pem" "$private_key"
    install -m 644 "$temporary_dir/fullchain.pem" "$certificate"
    rm -rf "$temporary_dir"
  elif [ ! -s "$certificate" ] || [ ! -s "$private_key" ]; then
    echo "Incomplete TLS certificate pair for $domain; refusing to overwrite existing material." >&2
    exit 1
  fi

  if [ ! -s "$chain" ]; then
    install -m 644 "$certificate" "$chain"
  fi
done
