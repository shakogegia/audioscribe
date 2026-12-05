#!/usr/bin/env bash
# Tear down what launch.sh started for RUN_DIR. Keeps RUN_DIR/evidence. Usage: cleanup.sh RUN_DIR
set -uo pipefail
RUN_DIR="${1:?usage: cleanup.sh RUN_DIR}"
ENV_FILE="$RUN_DIR/run.env"
[ -f "$ENV_FILE" ] || { echo "no $ENV_FILE; nothing to clean"; exit 0; }
set -a; source "$ENV_FILE"; set +a
mkdir -p "$RUN_DIR/evidence"

# Keep the server-side logs with the proof before the instance goes away.
cp "$RUN_DIR/next.log" "$RUN_DIR/db-init.log" "$RUN_DIR/evidence/" 2>/dev/null
# next dev logs server-action arguments, which include the ABS API key.
[ -n "${ABS_API_KEY:-}" ] && sed -i "s|$ABS_API_KEY|<redacted>|g" "$RUN_DIR/evidence/next.log" 2>/dev/null
# The Playwright trace records the typed API key; drop it when the key is a real one.
[ "${ABS_MODE:-}" = real ] && rm -f "$RUN_DIR/evidence/trace.zip"
[ -f "${DATA_DIR:-/nonexistent}/config.json" ] && python3 - "$DATA_DIR/config.json" "$RUN_DIR/evidence/config.redacted.json" <<'EOF'
import json, sys
c = json.load(open(sys.argv[1]))
if c.get("audiobookshelf", {}).get("apiKey"):
    c["audiobookshelf"]["apiKey"] = "<redacted>"
json.dump(c, open(sys.argv[2], "w"), indent=2)
EOF

# Kill only the process group we started, and only if it still runs from this repo.
if [ -n "${NEXT_PGID:-}" ] && kill -0 "$NEXT_PGID" 2>/dev/null &&
   [ "$(readlink "/proc/$NEXT_PGID/cwd")" = "$REPO" ]; then
  kill -TERM -- "-$NEXT_PGID"
  for _ in $(seq 10); do kill -0 "$NEXT_PGID" 2>/dev/null || break; sleep 1; done
  kill -KILL -- "-$NEXT_PGID" 2>/dev/null
fi
if [ -n "${OLLAMA_PGID:-}" ] && grep -q fake-ollama "/proc/$OLLAMA_PGID/cmdline" 2>/dev/null; then
  kill -TERM -- "-$OLLAMA_PGID"
fi
[ -n "${ABS_CONTAINER:-}" ] && docker rm -f "$ABS_CONTAINER" > /dev/null 2>&1

# next dev writes AGENTS.md into the repo; remove it only if this run created it and git doesn't track it.
[ "${CREATED_AGENTS_MD:-0}" = 1 ] && ! git -C "$REPO" ls-files --error-unmatch AGENTS.md > /dev/null 2>&1 &&
  rm -f "$REPO/AGENTS.md"

grep -vE '^(ABS_API_KEY|SESSION_SECRET)=' "$ENV_FILE" > "$RUN_DIR/evidence/run.env.redacted"
rm -rf "$RUN_DIR/data" "$RUN_DIR/library" "$RUN_DIR/next.log" "$RUN_DIR/db-init.log" "$RUN_DIR/fake-ollama.log" "$ENV_FILE"
echo "cleaned; evidence kept in $RUN_DIR/evidence"
ls "$RUN_DIR/evidence"
