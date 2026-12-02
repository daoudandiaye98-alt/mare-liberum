#!/usr/bin/env bash
# Mare Liberum · the self-check of the order of 2 Dec 2026 (since 3.112). Green is the only acceptance that counts:
#   bash scripts/selfcheck.sh --strict && echo "KASSE STEHT"
# Sandbox by default (a node in this process, stubbed web and facilitator, no money); --live [base] checks a live node without paying.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node tools/selfcheck.mjs "$@"
