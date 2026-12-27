#!/usr/bin/env bash
set -euo pipefail
exec "$(cd "$(dirname "$0")/../rust-signer" && pwd)/build_wasm.sh"
