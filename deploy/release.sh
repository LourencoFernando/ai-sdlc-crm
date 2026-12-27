#!/usr/bin/env bash
# Runs on the droplet, sent there by scripts/deploy.mjs:
#   install <name>   unpacks /tmp/accountable-<name>.tgz as a new release and switches to it
#   back             returns to the release before
#   tidy             keeps the last three releases
set -euo pipefail

base=/opt/accountable
export PATH="$base/node/bin:$PATH"

switch_to() {
  ln -sfn "$1" "$base/current.new"
  mv -T "$base/current.new" "$base/current" # in one step, so `current` always points somewhere
  systemctl restart accountable
}

install_release() {
  local archive="/tmp/accountable-$1.tgz" dir="$base/releases/$1"
  mkdir "$dir"
  # A release that can't be installed is removed again, and the running one isn't touched.
  trap 'rm -rf "$dir" "$archive"' ERR
  tar -xzf "$archive" -C "$dir"
  rm "$archive"
  # Packages install as the app's own user, never as root, because some run scripts.
  mkdir -p "$base/npm-cache"
  chown -R accountable:accountable "$dir" "$base/npm-cache"
  (cd "$dir" && sudo -u accountable env PATH="$PATH" HOME="$base/npm-cache" npm_config_cache="$base/npm-cache" \
    npm ci --omit=dev --workspace backend --include-workspace-root --no-audit --no-fund </dev/null)
  # From here on the app can read its files but not change them.
  chown -R root:accountable "$dir"
  # Set in full, because the archive carries the packing folder's mode, which lets only its owner in.
  chmod -R u=rwX,g=rX,o= "$dir"
  trap - ERR

  if [ -L "$base/current" ]; then ln -sfn "$(readlink -f "$base/current")" "$base/previous"; fi
  switch_to "$dir"
}

go_back() {
  if [ ! -L "$base/previous" ]; then
    echo "There is no earlier release to go back to." >&2
    exit 1
  fi
  local failed
  failed=$(readlink -f "$base/current")
  switch_to "$(readlink -f "$base/previous")"
  rm "$base/previous"
  # Its messages stay in the journal.
  rm -rf "$failed"
}

tidy() {
  # Names start with the time, so the newest sort last. The current release is one of the three.
  find "$base/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -3 | while read -r dir; do
    rm -rf "$dir"
  done
}

case "${1:-}" in
  install) install_release "$2" ;;
  back) go_back ;;
  tidy) tidy ;;
  *) echo "Usage: release.sh install <name> | back | tidy" >&2; exit 2 ;;
esac
