#!/usr/bin/env bash
# Deploys the Go service to Heroku from CI (.github/workflows/ci.yml, job "deploy").
#
# It pushes the checked-out commit to the app's Heroku git remote, waits for the release phase
# (bin/migrate applies the database migrations) and checks /healthz. When no file the service is
# built from has changed since the live release, it does nothing: a deploy restarts the dyno, and
# a Basic dyno has no preboot, so docs-only commits should not cost a restart.
#
# Needs HEROKU_API_KEY, HEROKU_APP_NAME and API_URL, and a full clone (Heroku refuses pushes
# from a shallow one).
set -euo pipefail

: "${HEROKU_API_KEY:?is required}" "${HEROKU_APP_NAME:?is required}" "${API_URL:?is required}"

# Everything the Heroku build reads: go.mod's "+heroku install ./cmd/..." line builds cmd/,
# which imports internal/ and embeds migrations/*.sql and tracker/t.min.js.
service_paths=(go.mod go.sum cmd internal migrations tracker Procfile app.json)

head="$(git rev-parse HEAD)"
remote="https://heroku:${HEROKU_API_KEY}@git.heroku.com/${HEROKU_APP_NAME}.git"

# heroku_api PATH [CURL_ARGS...]: a call to the Heroku Platform API for this app.
heroku_api() {
  local path="$1"
  shift
  curl -fsS --retry 3 \
    -H "Authorization: Bearer ${HEROKU_API_KEY}" \
    -H "Accept: application/vnd.heroku+json; version=3" \
    "$@" "https://api.heroku.com/apps/${HEROKU_APP_NAME}/${path}"
}

# recent_releases N: the newest N releases, newest first, as a JSON array.
recent_releases() {
  heroku_api releases -H "Range: version ..; order=desc, max=$1"
}

# release_commit RELEASE_JSON: the git commit the release runs, or nothing when it has no slug
# (a new app's first releases, made by adding the database or setting config vars).
release_commit() {
  local slug
  slug="$(jq -r '.slug.id // empty' <<<"$1")"
  if [ -n "$slug" ]; then
    heroku_api "slugs/${slug}" | jq -r '.commit // empty'
  fi
}

live="$(recent_releases 20 | jq -c '[.[] | select(.current)][0] // empty')"
live_commit=""
if [ -n "$live" ]; then
  live_commit="$(release_commit "$live")"
fi

if [ -n "$live_commit" ] && git cat-file -e "${live_commit}^{commit}" 2>/dev/null &&
  git diff --quiet "$live_commit" "$head" -- "${service_paths[@]}"; then
  echo "The service is unchanged since ${live_commit:0:7}, which is live. Nothing to deploy."
  exit 0
fi

live_short="${live_commit:0:7}"
echo "Deploying ${head:0:7} (live now: ${live_short:-nothing deployed from git})."
# Not --force: if Heroku has a commit that main does not, stop and let a person look.
git push "$remote" "${head}:refs/heads/main"

# git push returns once the slug is built; the release phase may still be running.
release=""
status="pending"
for _ in $(seq 60); do
  release="$(recent_releases 1 | jq -c '.[0]')"
  status="$(jq -r '.status' <<<"$release")"
  [ "$status" != "pending" ] && break
  sleep 5
done
version="$(jq -r '.version' <<<"$release")"

if [ "$status" != "succeeded" ]; then
  # Show the release phase's output (the migration log) when Heroku still has it.
  output_url="$(jq -r '.output_stream_url // empty' <<<"$release")"
  if [ -n "$output_url" ]; then
    echo "Release phase output of v${version}:"
    curl -fsS --max-time 30 "$output_url" || true
  fi
  echo "::error::Heroku release v${version} did not succeed (status: ${status}). The previous release keeps serving." \
    "Fix the cause and push again, or retry the same commit with:" \
    "heroku releases:retry -a ${HEROKU_APP_NAME}"
  exit 1
fi

commit="$(release_commit "$release")"
if [ "$commit" != "$head" ]; then
  echo "::error::Heroku's newest release v${version} runs ${commit:-an unknown commit}, not ${head:0:7}."
  exit 1
fi
echo "Release v${version} (${head:0:7}) succeeded."

curl -fsS --retry 12 --retry-delay 5 --retry-all-errors --max-time 10 "${API_URL%/}/healthz"
echo
