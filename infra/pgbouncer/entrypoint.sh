#!/bin/sh
# Generate /tmp/userlist.txt at runtime from environment variables so zero
# credentials are ever hardcoded in infra/pgbouncer/pgbouncer.ini or git.
set -eu

: "${POSTGRES_USER:?POSTGRES_USER must be set}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set}"

# Escape any double quotes inside password for PgBouncer userlist format
ESCAPED_PASS=$(printf '%s' "$POSTGRES_PASSWORD" | sed 's/"/""/g')
printf '"%s" "%s"\n' "$POSTGRES_USER" "$ESCAPED_PASS" > /tmp/userlist.txt
chmod 600 /tmp/userlist.txt

exec pgbouncer /etc/pgbouncer/pgbouncer.ini
