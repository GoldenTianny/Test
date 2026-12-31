#!/bin/sh
# 웹에 올리기(push) 전에 한 번 실행하세요: sh bump.sh
# 버전 숫자를 하나 올려요. 그러면 열려 있던 휴대폰 화면들이 새 버전을 알아채고 스스로 새로고침해요. (update.js)
cd "$(dirname "$0")" || exit 1
N=$(( $(cat version.txt) + 1 ))
perl -pi -e "s/\\?v=\\d+/?v=$N/g" index.html bible/index.html soldier_a/index.html && echo "$N" > version.txt && echo "버전 $N"
