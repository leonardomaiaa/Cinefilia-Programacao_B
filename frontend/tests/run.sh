#!/usr/bin/env bash
# Sobe a API mock + o frontend, roda o teste E2E e encerra tudo.
cd "$(dirname "$0")/.."
node dev/mock-api.mjs >/tmp/mock.log 2>&1 & A=$!
PORT=5173 node server.mjs >/tmp/fe.log 2>&1 & F=$!
sleep 1.5
python3 tests/e2e.py; S=$?
kill $A $F 2>/dev/null; exit $S
