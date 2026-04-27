#!/usr/bin/env bash
# Install local git hooks (gitleaks pre-commit, etc.).
#
# Run once after `git clone`:
#   bash scripts/install-git-hooks.sh
#
# Re-run any time the hook scripts in scripts/git-hooks/ change.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$HERE/.." && pwd)"
HOOK_SRC="$HERE/git-hooks"
HOOK_DST="$REPO_ROOT/.git/hooks"

if [ ! -d "$REPO_ROOT/.git" ]; then
  echo "error: not inside a git work tree" >&2
  exit 1
fi

mkdir -p "$HOOK_DST"
for hook in "$HOOK_SRC"/*; do
  [ -f "$hook" ] || continue
  name="$(basename "$hook")"
  cp "$hook" "$HOOK_DST/$name"
  chmod +x "$HOOK_DST/$name"
  echo "installed: $name"
done

echo
echo "Pre-commit hooks installed."
echo "If gitleaks is missing, install it:"
echo "  Linux:  https://github.com/gitleaks/gitleaks/releases"
echo "  brew:   brew install gitleaks"
echo "  go:     go install github.com/gitleaks/gitleaks/v8@latest"
