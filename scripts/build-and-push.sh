#!/bin/bash
set -euo pipefail

REGION="${AWS_DEFAULT_REGION:-ap-northeast-2}"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REPO_URI="${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/tco-test-agent"

echo "==> Building Docker image..."
docker build -t tco-test-agent:latest ./agent

echo "==> Logging into ECR..."
aws ecr get-login-password --region "$REGION" | \
  docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

echo "==> Tagging and pushing..."
docker tag tco-test-agent:latest "${REPO_URI}:latest"
docker push "${REPO_URI}:latest"

echo "==> Done! Image pushed to ${REPO_URI}:latest"
