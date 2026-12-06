#!/bin/sh
# GitHub Pages 배포.
# 로컬 설정(.env.local 등)이나 커밋하지 않은 파일이 섞이지 않도록,
# 커밋된 코드만 임시 폴더에 새로 받아 빌드한 뒤 gh-pages 브랜치에 올립니다.
set -eu
unset VITE_KID_NAME || true

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"
if [ -n "$(git status --porcelain)" ]; then
  echo "커밋하지 않은 변경이 있어요. 먼저 커밋한 뒤 다시 실행하세요." >&2
  exit 1
fi

ORIGIN=$(git remote get-url origin)
NAME=$(git config user.name)
EMAIL=$(git config user.email)
REV=$(git rev-parse --short HEAD)

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
git clone -q "$ROOT" "$TMP/app"
cd "$TMP/app"
npm ci --silent
npm run build
touch dist/.nojekyll

cd dist
git init -q -b gh-pages
git config user.name "$NAME"
git config user.email "$EMAIL"
git add -A
git commit -q -m "Deploy $REV"
git push -q -f "$ORIGIN" gh-pages
echo "배포 완료: $REV"
