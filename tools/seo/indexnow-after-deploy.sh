#!/bin/sh
# Tell Bing which pages changed (IndexNow), AFTER a push to main is verified (owner 11-16; after every push since 12-22, A2697).
# indexnow-pages.mjs picks the changed pages and leaves out pages held by a test; indexnow-deploy.mjs (kit) sends at most 50, never the
# same page twice in 14 days, and logs to ../shared/seo-logs/index-pushes.jsonl. The state is kept in the shared git folder, so any
# worktree continues from the last run. The Google Indexing API push (push-index.py) was stopped by the owner 12-19: do not run it.
# Usage: sh tools/seo/indexnow-after-deploy.sh --dry-run    read the list first
#        sh tools/seo/indexnow-after-deploy.sh              send
set -e
case "$#:$1" in 0:|1:--dry-run) ;; *) echo "indexnow: only --dry-run or nothing is accepted; nothing sent" >&2; exit 2 ;; esac
cd "$(dirname "$0")/../.."
STATE="$(git rev-parse --path-format=absolute --git-common-dir)/indexnow"
LIST="$(mktemp)"; trap 'rm -f "$LIST"' EXIT
git fetch -q origin main
node tools/seo/indexnow-pages.mjs "--state=$STATE" "--out=$LIST"
node tools/seo/indexnow-deploy.mjs --production --site https://childrendoenglish.com --key-dir public \
  --urls-file "$LIST" --log "$HOME/projects/shared/seo-logs/index-pushes.jsonl" "$@"
[ "$1" = "--dry-run" ] || node tools/seo/indexnow-pages.mjs "--state=$STATE" --done
