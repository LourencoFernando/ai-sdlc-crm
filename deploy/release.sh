#!/usr/bin/env bash
# Installs a release on the droplet, and goes back to the one before if it doesn't answer.
#   accountable-release <time>-<commit>     with the archive from scripts/pack.mjs as its input
# It lives in /usr/local/sbin/accountable-release, and GitHub's deploy key can run it and nothing else.
# A release doesn't update it, so after changing it, copy it to the droplet again.
set -euo pipefail

base=/opt/accountable
app=http://127.0.0.1:3100
export PATH="$base/node/bin:$PATH"
cd "$base"

as_app() {
  sudo -u accountable env PATH="$PATH" HOME="$base/npm-cache" npm_config_cache="$base/npm-cache" "$@"
}

unpack() {
  mkdir "$release"
  # A release that can't be installed is removed again, and the running one isn't touched.
  trap 'rm -rf "$release"' EXIT
  mkdir -p "$base/npm-cache"
  chown accountable:accountable "$release" "$base/npm-cache"
  # Unpacked and installed as the app's own user, never as root, because some packages run scripts.
  as_app tar -xzf - -C "$release"
  (cd "$release" && as_app npm ci --omit=dev --workspace backend --include-workspace-root --no-audit --no-fund </dev/null)
  # From here on the app can read its files but not change them.
  chown -R root:accountable "$release"
  # Set in full, because the archive carries the packing folder's mode, which lets only its owner in.
  chmod -R u=rwX,g=rX,o= "$release"
  trap - EXIT
}

switch_to() {
  ln -sfn "$1" "$base/current.new"
  mv -T "$base/current.new" "$base/current" # in one step, so `current` always points somewhere
  systemctl restart accountable
}

# The page loads, and the API is up and refuses anyone signed out.
answers() {
  local page status
  page=$(curl -fs -m 5 "$app/") || return 1
  status=$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$app/api/meta") || return 1
  [[ $page == *'<title>Accountable</title>'* && $status == 401 ]]
}

# Gives the app a minute to apply its migrations and start.
answers_soon() {
  for _ in {1..20}; do
    if answers; then return 0; fi
    sleep 3
  done
  return 1
}

# The failed release's messages stay in the journal.
go_back() {
  local failed=$1 previous=$2
  if [ -z "$previous" ]; then
    systemctl stop accountable
    rm -rf "$base/current" "$failed"
    echo "It didn't answer, and there is no earlier release, so Accountable is stopped." >&2
    return
  fi
  switch_to "$previous"
  rm -rf "$failed"
  if answers_soon; then
    echo "It didn't answer, so the release before is running again." >&2
  else
    echo "It didn't answer, and neither does the release before." >&2
  fi
}

# Keeps the last three releases. Names start with the time, so the newest sort last.
tidy() {
  find "$base/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -3 | while read -r dir; do
    rm -rf "$dir"
  done
}

name=${1:-}
if [[ ! $name =~ ^[0-9]{8}T[0-9]{6}-[0-9a-f]{7,40}$ ]]; then
  echo "Usage: accountable-release <time>-<commit>, such as 20261227T120000-b212692" >&2
  exit 2
fi

release="$base/releases/$name"
previous=
if [ -L "$base/current" ]; then previous=$(readlink -f "$base/current"); fi

unpack
switch_to "$release"
if ! answers_soon; then
  go_back "$release" "$previous"
  echo "See: journalctl -u accountable" >&2
  exit 1
fi
tidy
echo "Release $name is running."
