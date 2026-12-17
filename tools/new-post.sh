#!/usr/bin/env bash
set -euo pipefail

TITLE="${1:-}"
TAGS_RAW="${2:-}"

if [ -z "$TITLE" ]; then
  echo "用法: $0 \"文章标题\" [\"标签1,标签2\"]" >&2
  exit 1
fi

DATE="$(date +%Y-%m-%d)"
# 生成干净文件名：保留中文、字母、数字与连字符
SLUG="$(printf '%s' "$TITLE" | tr ' /' '--' | tr -cd '[:alnum:]\200-\377_-')"
if [ -z "$SLUG" ]; then
  SLUG="post-${DATE}"
fi

FILE="posts/${SLUG}.md"
if [ -e "$FILE" ]; then
  FILE="posts/${DATE}-${SLUG}.md"
fi

TAGS_YAML="[]"
if [ -n "$TAGS_RAW" ]; then
  IFS=',' read -ra ARR <<< "$TAGS_RAW"
  ITEMS=()
  for t in "${ARR[@]}"; do
    t="$(printf '%s' "$t" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    [ -n "$t" ] && ITEMS+=("\"$t\"")
  done
  if [ "${#ITEMS[@]}" -gt 0 ]; then
    TAGS_YAML="[$(IFS=', '; echo "${ITEMS[*]}")]"
  fi
fi

cat > "$FILE" <<EOF
---
title: "$TITLE"
date: $DATE
tags: $TAGS_YAML
summary: ""
# cover: "img/hero.jpg"
# pin: false
# draft: false
---

# $TITLE

正文从这里开始……
EOF

echo "已创建文章：$FILE"
