#!/usr/bin/env bash
# Read-only health check for one verification run. Usage: doctor.sh RUN_DIR
set -uo pipefail
RUN_DIR="${1:?usage: doctor.sh RUN_DIR}"
set -a; source "$RUN_DIR/run.env"; set +a
fail=0
check() { if eval "$2" > /dev/null 2>&1; then echo "ok    $1"; else echo "FAIL  $1"; fail=1; fi; }

check "next process group $NEXT_PGID alive" "kill -0 $NEXT_PGID"
check "pgid $NEXT_PGID runs from $REPO" "[ \"\$(readlink /proc/$NEXT_PGID/cwd)\" = \"$REPO\" ]"
check "port $APP_PORT owned by our process group" \
  "ss -ltnpH 'sport = :$APP_PORT' | grep -oP 'pid=\K[0-9]+' | xargs -r ps -o pgid= -p | grep -qw $NEXT_PGID"
check "login page renders at $APP_URL" "curl -sf $APP_URL/login | grep -q 'Login to your account'"
check "database has seeded prompts" \
  "python3 -c \"import sqlite3,sys; c=sqlite3.connect('${DATABASE_URL#file:}'); sys.exit(c.execute('select count(*) from Prompt').fetchone()[0]==0)\""
check "ABS ($ABS_MODE) answers with our API key" "curl -sf -H 'Authorization: Bearer $ABS_API_KEY' $ABS_URL/api/libraries"
check "fake Ollama lists verify-model" "curl -sf $OLLAMA_URL/api/tags | grep -q verify-model"
[ "$ABS_MODE" = container ] && check "ABS container $ABS_CONTAINER running" \
  "[ \"\$(docker inspect -f '{{.State.Running}}' $ABS_CONTAINER)\" = true ]"
if [ -f "$DATA_DIR/config.json" ]; then echo "info  config.json present (Audiobookshelf configured in-app)"
else echo "info  no config.json yet (fresh: run the setup-abs journey first)"; fi
exit $fail
