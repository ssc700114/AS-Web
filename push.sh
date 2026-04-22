#!/bin/bash
# GitHub에 직접 푸시하는 스크립트
# 사용법:
#   GITHUB_PAT=ghp_xxx bash push.sh   (환경변수로 전달)
#   bash push.sh                       (대화형 입력)
# https://github.com/settings/tokens 에서 발급 (repo 권한 필요)

if [ -z "$GITHUB_PAT" ]; then
  echo "GitHub Personal Access Token을 입력하세요:"
  read -s GITHUB_PAT
fi

git -C "$(dirname "$0")" remote set-url origin "https://${GITHUB_PAT}@github.com/ssc700114/AS-Web.git"
git -C "$(dirname "$0")" push -u origin claude/security-maintenance-portal-XVYYN
echo "Push 완료!"
