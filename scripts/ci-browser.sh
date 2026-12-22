#!/usr/bin/env bash
# Installs the test browser on a CI runner (.github/workflows/check.yml).
#
# `playwright install --with-deps` runs apt. On 12-10 it failed 8 times on fresh runners (exit 100: apt had no Ubuntu archive to read, "Unable to locate package
# fonts-unifont ...") and a rerun is only possible after the whole run ends, so a lost shard cost its PR an hour. Up to 3 tries, 15 s apart: every try is
# the same command, so nothing is weakened, and a failure that survives all 3 still fails the step (and the shard).
set -eo pipefail
for attempt in 1 2 3; do
  if bunx playwright install --with-deps chromium; then
    exit 0
  fi
  echo "::warning title=Test browser install::attempt $attempt of 3 failed"
  echo "--- apt sources on this runner (for the log) ---"
  ls -la /etc/apt/sources.list.d/ /etc/apt/apt-mirrors.txt || true
  if [ "$attempt" -lt 3 ]; then
    sleep 15
  fi
done
echo "::error title=Test browser install::all 3 attempts failed"
exit 1
