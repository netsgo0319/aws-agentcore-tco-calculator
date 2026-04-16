#!/bin/bash
set -euo pipefail

STACKS="${@:-TcoVpcStack TcoEcrStack TcoEcsStack}"

echo "==> Deploying CDK stacks: $STACKS"
cd "$(dirname "$0")/../infra"

npx cdk deploy $STACKS \
  --require-approval never \
  --outputs-file ../deploy-outputs.json

echo "==> Deployment complete. Outputs saved to deploy-outputs.json"
cat ../deploy-outputs.json
