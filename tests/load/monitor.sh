#!/usr/bin/env bash
# Samples CPU/RAM per container and Postgres connections every N seconds into a CSV while a load test runs.
#   tests/load/monitor.sh <pg-container> <db-name> <container>... > tests/load/results/monitor.csv
# Stop with Ctrl-C. OOM kills show up as a container restart / "OOMKilled" in `docker inspect`.
set -euo pipefail
pg="${1:?pg container}"; db="${2:?database}"; shift 2
interval="${MONITOR_INTERVAL:-5}"
echo "time,container,cpu_pct,mem_used,mem_pct,pg_connections,pg_active,pg_waiting_locks"
while true; do
  now="$(date +%H:%M:%S)"
  conns="$(docker exec "$pg" psql -U "${PGUSER:-interdispo}" -d "$db" -Atc \
    "select count(*), count(*) filter (where state='active'), count(*) filter (where wait_event_type='Lock') from pg_stat_activity where datname='$db'" | tr '|' ',')"
  docker stats --no-stream --format '{{.Name}},{{.CPUPerc}},{{.MemUsage}},{{.MemPerc}}' "$@" |
    while IFS=, read -r name cpu mem memp; do
      echo "$now,$name,${cpu%\%},${mem%% /*},${memp%\%},$conns"
    done
  sleep "$interval"
done
