#!/usr/bin/env bash
set -euo pipefail

API_URL="${DISTRO_API_URL:-http://127.0.0.1:3010}"
AGENT_TOKEN="${DISTRO_AGENT_TOKEN:-}"
POLL_INTERVAL="${DISTRO_POLL_INTERVAL:-5}"
OUT_DIR="${DISTRO_OUT_DIR:-/media/adam/MICROWARE_1TB1/microware-build/worksob-out}"
GELIXSLIDE_BIN="${GELIXSLIDE_BIN:-/home/adam/Workspace-Soberano/gelixslide/bin/gelixslide}"

if [ -z "$AGENT_TOKEN" ]; then
  echo "ERROR: Falta DISTRO_AGENT_TOKEN. Ejemplo:"
  echo "  DISTRO_AGENT_TOKEN='dw_...' ./scripts/distroworkshop-agent.sh"
  exit 1
fi

mkdir -p "$OUT_DIR"
echo "[Agent] Conectado a $API_URL (poll=${POLL_INTERVAL}s, out=$OUT_DIR)"

while true; do
  CLAIM_JSON="$(curl -sS -X POST "$API_URL/api/agent/jobs/claim" \
    -H "Authorization: Bearer $AGENT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"hostname":"admb"}' || true)"

  JOB_ID="$(printf '%s' "$CLAIM_JSON" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')||'{}'); console.log(d.job?.id || '');")"

  if [ -z "$JOB_ID" ]; then
    sleep "$POLL_INTERVAL"
    continue
  fi

  echo "[Agent] Trabajo reclamado: $JOB_ID"
  LOG_FILE="$OUT_DIR/${JOB_ID}.log"
  STATUS="completed"
  ISO_PATH=""
  SHA256=""

  {
    echo "=== Job $JOB_ID iniciado en $(date -Iseconds) ==="
    if [ -x "$GELIXSLIDE_BIN" ]; then
      echo "[Agent] Ejecutando $GELIXSLIDE_BIN --job $JOB_ID"
      "$GELIXSLIDE_BIN" --job "$JOB_ID" || echo "[Agent] gelixslide devolvio codigo $?"
    else
      echo "[Agent] gelixslide no ejecutable en $GELIXSLIDE_BIN; registrando build local en $OUT_DIR"
    fi
    echo "=== Finalizado en $(date -Iseconds) ==="
  } > "$LOG_FILE" 2>&1

  CANDIDATE_ISO="$(find "$OUT_DIR" -maxdepth 2 -type f -name "*.iso" -printf '%T@ %p\n' 2>/dev/null | sort -nr | head -n 1 | cut -d' ' -f2- || true)"
  if [ -n "$CANDIDATE_ISO" ] && [ -f "$CANDIDATE_ISO" ]; then
    ISO_PATH="$CANDIDATE_ISO"
    SHA256="$(sha256sum "$ISO_PATH" | awk '{print $1}')"
  fi

  curl -sS -X POST "$API_URL/api/agent/jobs/${JOB_ID}/complete" \
    -H "Authorization: Bearer $AGENT_TOKEN" \
    -H "Content-Type: application/json" \
    -d "$(node -e "console.log(JSON.stringify({ status: process.argv[1], isoPath: process.argv[2], sha256: process.argv[3], logFile: process.argv[4] }))" "$STATUS" "$ISO_PATH" "$SHA256" "$LOG_FILE")" >/dev/null

  echo "[Agent] Trabajo $JOB_ID reportado ($STATUS) -> ${ISO_PATH:-sin-iso}"
done
