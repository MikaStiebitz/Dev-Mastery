#!/usr/bin/env bash
# Vercel "Ignored Build Step" (vercel.json: ignoreCommand). Exit 0 = skip this preview build,
# exit 1 = build. Vercel only builds the Git Mastery site, so a push that leaves it untouched
# (SQL Mastery, the account Worker, docs, CI files) needs no preview.
#
# It compares with the last commit Vercel deployed on this branch (VERCEL_GIT_PREVIOUS_SHA), and when
# that is unknown or not in the shallow clone, it builds. The path list is the same one deploy.yml uses.
set -uo pipefail

prev="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$prev" ] || ! git cat-file -e "$prev^{commit}" 2>/dev/null; then
    echo "No known previous deploy for this branch: building."
    exit 1
fi

if git diff --quiet "$prev" HEAD -- \
    apps/git-mastery packages/account packages/app packages/i18n packages/supporter packages/ui \
    package.json package-lock.json tsconfig.base.json vercel.json; then
    echo "Nothing the Git Mastery site reads changed since $prev: skipping the build."
    exit 0
fi
echo "Git Mastery files changed since $prev: building."
exit 1
