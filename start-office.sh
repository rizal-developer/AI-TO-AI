#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
exec ./live-ai-office/start.sh "$@"
