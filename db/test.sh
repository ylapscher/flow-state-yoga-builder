#!/usr/bin/env bash
# Runs the migration and access checks on a throwaway local Postgres.
set -euo pipefail
cd "$(dirname "$0")"
bin="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)"
[ -n "$bin" ] && export PATH="$bin:$PATH"
work="$(mktemp -d)"
as=()
# Postgres refuses to run as root.
if [ "$(id -u)" = 0 ]; then chown postgres "$work"; as=(runuser -u postgres --); fi
stop() { "${as[@]}" "$(command -v pg_ctl)" -D "$work/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$work"; }
trap stop EXIT
"${as[@]}" "$(command -v initdb)" -D "$work/data" -A trust -U postgres >/dev/null
"${as[@]}" "$(command -v pg_ctl)" -D "$work/data" -w -l "$work/log" -o "-k $work -c listen_addresses=''" start >/dev/null
run() { psql -h "$work" -U postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
run < test/neon-shim.sql
for file in migrations/*.sql; do run < "$file"; done
run -o /dev/null < test/access.sql 2>&1 | sed 's/^.*NOTICE:  //'
echo "Database checks passed."
