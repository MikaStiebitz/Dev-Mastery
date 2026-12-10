#!/usr/bin/env bash
# Works out which parts of the monorepo a push or pull request touches, so CI only runs the jobs
# that can be affected. Prints `name=true|false` lines (write them to $GITHUB_OUTPUT).
#
# Input (env): EVENT_NAME, REPO, PR_NUMBER, BEFORE_SHA, SHA, GH_TOKEN. For local testing, set
# CHANGED_FILES to a newline-separated list instead and nothing is fetched.
#
# Fail-safe by design: anything that cannot be mapped to a known area (a new app, a new top-level
# folder), a failed API call, a new branch, a manual run or 300+ changed files runs everything.
# Add a new app: one line in the AREAS block below plus its CI job in ci.yml.
set -uo pipefail

all=false
files=""

if [ -n "${CHANGED_FILES:-}" ]; then
    files="$CHANGED_FILES"
elif [ "${EVENT_NAME:-}" = "pull_request" ]; then
    files=$(gh api --paginate "repos/$REPO/pulls/$PR_NUMBER/files?per_page=100" --jq '.[].filename') || all=true
elif [ "${EVENT_NAME:-}" = "push" ] && [ -n "${BEFORE_SHA:-}" ] && [ "$BEFORE_SHA" != "0000000000000000000000000000000000000000" ]; then
    files=$(gh api --paginate "repos/$REPO/compare/$BEFORE_SHA...$SHA?per_page=100" --jq '.files[].filename') || all=true
else
    all=true
fi

if [ "$all" = false ]; then
    [ -z "$files" ] && all=true
    [ "$(printf '%s\n' "$files" | wc -l)" -ge 300 ] && all=true
fi

# Files that no CI job reads: documentation, deploy config (the deploy workflows build the sites
# themselves), editor and design notes. A pull request with only these starts no job at all.
IGNORED='^(.*\.md|docs/|LICENSE|CNAME|vercel\.json|test-results\.txt|\.claude/|\.impeccable/|\.github/workflows/deploy.*\.yml|\.github/(CODEOWNERS|dependabot\.yml))'

# --- AREAS: one regex per part of the repo -------------------------------------------------------
# SHARED touches every area: root dependencies, the TypeScript base and CI itself.
SHARED='^(package\.json|package-lock\.json|tsconfig\.base\.json|\.github/workflows/ci\.yml|\.github/scripts/)'
# git: the app, the packages it imports, and worker/ (its tests read the Worker's catalog and rules).
GIT='^(apps/git-mastery/|packages/(account|app|i18n|supporter|ui)/|worker/)'
# sql: the app, the packages it imports (sql-engine is only SQL's), and worker/ (achievement parity test).
SQL='^(apps/sql-mastery/|packages/(account|app|i18n|sql-engine|supporter|ui)/|worker/)'
# frontend: the app, the packages it imports (the CSS and Tailwind engines live in the app), and worker/ (catalog parity test).
FRONTEND='^(apps/frontend-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# python: the app, the packages it imports (python-engine is only Python's), and worker/ (catalog parity test).
PYTHON='^(apps/python-mastery/|packages/(account|app|i18n|python-engine|supporter|ui)/|worker/)'
# agentic: the app, the packages it imports, and worker/ (catalog parity test).
AGENTIC='^(apps/agentic-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# terminal: the app, the packages it imports, and worker/ (catalog parity test).
TERMINAL='^(apps/terminal-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# rust: the app, the packages it imports, and worker/ (catalog parity test).
RUST='^(apps/rust-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# math: the app, the packages it imports, and worker/ (catalog parity test).
MATH='^(apps/math-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# api: the app, the packages it imports, and worker/ (catalog parity test).
API='^(apps/api-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# robotics: the app, the packages it imports, and worker/ (catalog parity test).
ROBOTICS='^(apps/robotics-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# network: the app, the packages it imports, and worker/ (catalog parity test).
NETWORK='^(apps/network-mastery/|packages/(account|app|i18n|pwa|ui)/|worker/)'
# packages: the shared packages test and typecheck on their own.
PACKAGES='^packages/'
# worker: the account Worker has its own lockfile and tests.
WORKER='^worker/'
# hub: the Dev Mastery hub (devmastery.org) and the packages it imports.
HUB='^(apps/hub/|packages/(account|app|i18n|ui)/)'
# --------------------------------------------------------------------------------------------------

match() { printf '%s\n' "$files" | grep -Eq "$1"; }

git=false sql=false frontend=false python=false agentic=false api=false rust=false math=false terminal=false robotics=false network=false packages=false worker=false hub=false
if [ "$all" = true ] || match "$SHARED"; then
    git=true sql=true frontend=true python=true agentic=true api=true rust=true math=true terminal=true robotics=true network=true packages=true worker=true hub=true
else
    match "$GIT" && git=true
    match "$SQL" && sql=true
    match "$FRONTEND" && frontend=true
    match "$PYTHON" && python=true
    match "$AGENTIC" && agentic=true
    match "$API" && api=true
    match "$TERMINAL" && terminal=true
    match "$RUST" && rust=true
    match "$MATH" && math=true
    match "$ROBOTICS" && robotics=true
    match "$NETWORK" && network=true
    match "$PACKAGES" && packages=true
    match "$WORKER" && worker=true
    match "$HUB" && hub=true
    # A file that is neither ignored nor in a known area (a new app, say) runs everything.
    unknown=$(printf '%s\n' "$files" | grep -Ev "$IGNORED" | grep -Ev "$GIT|$SQL|$FRONTEND|$PYTHON|$AGENTIC|$API|$RUST|$MATH|$TERMINAL|$ROBOTICS|$NETWORK|$PACKAGES|$WORKER|$HUB" || true)
    if [ -n "$unknown" ]; then
        git=true sql=true frontend=true python=true agentic=true api=true rust=true math=true terminal=true robotics=true network=true packages=true worker=true hub=true
    fi
fi

echo "git=$git"
echo "sql=$sql"
echo "frontend=$frontend"
echo "python=$python"
echo "agentic=$agentic"
echo "api=$api"
echo "terminal=$terminal"
echo "rust=$rust"
echo "math=$math"
echo "robotics=$robotics"
echo "network=$network"
echo "packages=$packages"
echo "worker=$worker"
echo "hub=$hub"
