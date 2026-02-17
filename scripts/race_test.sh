#!/usr/bin/env bash
# Race test: N concurrent PATCH /api/requests/:id/take; expect one 200 OK, rest 409 Conflict.
# Usage:
#   ./race_test.sh
#   ./race_test.sh --url http://localhost:3000 --request-id 1 --token <JWT>
#   ./race_test.sh --concurrent 5
set -e

# Defaults
BASE_URL="${BASE_URL:-http://localhost:3000}"
CONCURRENT="${CONCURRENT:-2}"
REQUEST_ID=""
TOKEN=""

# Parse optional args
while [[ $# -gt 0 ]]; do
  case $1 in
    --url)       BASE_URL="$2"; shift 2 ;;
    --request-id) REQUEST_ID="$2"; shift 2 ;;
    --token)     TOKEN="$2"; shift 2 ;;
    --concurrent) CONCURRENT="$2"; shift 2 ;;
    *)           echo "Unknown option: $1"; exit 1 ;;
  esac
done

# If token and request-id not provided, login and create+assign a request
if [ -z "$TOKEN" ] || [ -z "$REQUEST_ID" ]; then
  echo "Login as dispatcher..."
  DISPATCHER_TOKEN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"login":"dispatcher","password":"dispatcher123"}' | jq -r '.token')
  if [ -z "$DISPATCHER_TOKEN" ] || [ "$DISPATCHER_TOKEN" = "null" ]; then
    echo "Dispatcher login failed"
    exit 1
  fi

  echo "Login as master1..."
  TOKEN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"login":"master1","password":"master123"}' | jq -r '.token')
  if [ -z "$TOKEN" ] || [ "$TOKEN" = "null" ]; then
    echo "Master login failed"
    exit 1
  fi

  echo "Creating request..."
  REQ=$(curl -s -X POST "$BASE_URL/api/requests" \
    -H "Content-Type: application/json" \
    -d '{"clientName":"Race Client","phone":"+7 999 000-00-00","address":"Race St","problemText":"Race test"}')
  REQUEST_ID=$(echo "$REQ" | jq -r '.id')
  echo "Request ID: $REQUEST_ID"

  echo "Assigning to master..."
  curl -s -X PATCH "$BASE_URL/api/requests/$REQUEST_ID/assign" \
    -H "Authorization: Bearer $DISPATCHER_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"masterId\":2}" > /dev/null
fi

echo "Sending $CONCURRENT concurrent PATCH /take..."
TMPDIR=$(mktemp -d)
for i in $(seq 1 "$CONCURRENT"); do
  (
    curl -s -w "%{http_code}\n%{time_total}" -o "$TMPDIR/body_$i" \
      -X PATCH "$BASE_URL/api/requests/$REQUEST_ID/take" \
      -H "Authorization: Bearer $TOKEN"
  ) > "$TMPDIR/result_$i" &
done
wait

# Collect status codes and times
OK_COUNT=0
CONFLICT_COUNT=0
OTHER=""
for i in $(seq 1 "$CONCURRENT"); do
  CODE=$(head -n1 "$TMPDIR/result_$i")
  TIME=$(tail -n1 "$TMPDIR/result_$i" 2>/dev/null || echo "?")
  case $CODE in
    200) OK_COUNT=$((OK_COUNT + 1)); echo "  Request $i: $CODE OK (${TIME}s)" ;;
    409) CONFLICT_COUNT=$((CONFLICT_COUNT + 1)); echo "  Request $i: $CODE Conflict (${TIME}s)" ;;
    *)   OTHER="$OTHER $CODE"; echo "  Request $i: $CODE (${TIME}s)" ;;
  esac
done
rm -rf "$TMPDIR"

echo "---"
echo "Stats: 200 OK = $OK_COUNT, 409 Conflict = $CONFLICT_COUNT"
if [ -n "$OTHER" ]; then
  echo "Other statuses:$OTHER"
fi

# Success: exactly one 200 and the rest 409
if [ "$OK_COUNT" -eq 1 ] && [ "$CONFLICT_COUNT" -eq $((CONCURRENT - 1)) ] && [ -z "$OTHER" ]; then
  echo "OK: One 200, $((CONCURRENT - 1)) x 409 (race handled correctly)"
  exit 0
else
  echo "FAIL: Expected one 200 and $((CONCURRENT - 1)) x 409"
  exit 1
fi
