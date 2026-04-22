#!/bin/bash
# GitHub에 직접 푸시하는 스크립트
# GitHub Personal Access Token(PAT)이 필요합니다
# https://github.com/settings/tokens 에서 발급 (repo 권한 필요)

echo "GitHub Personal Access Token을 입력하세요:"
read -s TOKEN

git remote set-url origin "https://${TOKEN}@github.com/ssc700114/AS-Web.git"
git push -u origin claude/security-maintenance-portal-XVYYN
echo "Push 완료!"
