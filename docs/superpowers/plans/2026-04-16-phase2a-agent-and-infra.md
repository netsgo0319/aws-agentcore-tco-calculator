# Phase 2A: Test Agent & Infrastructure Stacks

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a common test agent (Bedrock Claude) and CDK infrastructure stacks to deploy it on AgentCore, EKS, ECS, and EC2 — identical agent code, different platforms.

**Architecture:** A Python-based agent using Bedrock Claude Sonnet as the LLM, packaged as a Docker container. Four CDK stacks define infrastructure for each platform. A shared ECR repo holds the container image. The agent exposes a simple HTTP API (`POST /invoke`) that takes a prompt and returns a response, making it easy to benchmark.

**Tech Stack:** AWS CDK (TypeScript), Python 3.12, Bedrock Runtime SDK, Docker, ECR, EKS (managed node group), ECS Fargate, EC2 (ASG + ALB), Bedrock Agent Runtime (AgentCore)

---

## File Map

```
compare-eks-agentruntime/
├── agent/                              # Test agent (Python)
│   ├── app.py                          # FastAPI app with /invoke endpoint
│   ├── agent_logic.py                  # Bedrock Claude agent with tools
│   ├── requirements.txt
│   └── Dockerfile
├── infra/                              # CDK infrastructure
│   ├── bin/
│   │   └── app.ts                      # CDK app entry point
│   ├── lib/
│   │   ├── shared/
│   │   │   ├── ecr-stack.ts            # Shared ECR repo
│   │   │   └── vpc-stack.ts            # Shared VPC
│   │   ├── agentcore-stack.ts          # AgentCore deployment
│   │   ├── ecs-stack.ts                # ECS Fargate deployment
│   │   ├── eks-stack.ts                # EKS deployment
│   │   └── ec2-stack.ts                # EC2 ASG + ALB deployment
│   ├── cdk.json
│   ├── tsconfig.json
│   └── package.json
└── scripts/
    ├── build-and-push.sh               # Build Docker image, push to ECR
    └── deploy.sh                       # Deploy selected stacks
```

---

### Task 1: Test Agent — Python App

**Files:**
- Create: `agent/app.py`, `agent/agent_logic.py`, `agent/requirements.txt`

- [ ] **Step 1: Create requirements.txt**

Create `agent/requirements.txt`:

```
fastapi==0.115.12
uvicorn[standard]==0.34.3
boto3==1.39.3
mangum==0.19.0
```

- [ ] **Step 2: Create the agent logic module**

Create `agent/agent_logic.py`:

```python
import json
import time
import boto3

bedrock = boto3.client("bedrock-runtime", region_name="ap-northeast-2")

MODEL_ID = "anthropic.claude-sonnet-4-6"

TOOLS = [
    {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "input_schema": {
            "type": "object",
            "properties": {
                "city": {"type": "string", "description": "City name"}
            },
            "required": ["city"],
        },
    },
    {
        "name": "search_knowledge",
        "description": "Search internal knowledge base",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Search query"}
            },
            "required": ["query"],
        },
    },
    {
        "name": "calculate",
        "description": "Perform a math calculation",
        "input_schema": {
            "type": "object",
            "properties": {
                "expression": {"type": "string", "description": "Math expression"}
            },
            "required": ["expression"],
        },
    },
]


def handle_tool_call(name: str, input_data: dict) -> str:
    """Simulate tool execution with realistic latency."""
    time.sleep(0.1)  # Simulate I/O
    if name == "get_weather":
        return json.dumps({"city": input_data["city"], "temp": 22, "condition": "sunny"})
    elif name == "search_knowledge":
        return json.dumps({"results": [{"title": "Doc 1", "snippet": f"Info about {input_data['query']}"}]})
    elif name == "calculate":
        try:
            result = eval(input_data["expression"], {"__builtins__": {}})
            return json.dumps({"result": result})
        except Exception:
            return json.dumps({"error": "Invalid expression"})
    return json.dumps({"error": "Unknown tool"})


def invoke_agent(prompt: str, session_id: str = "default") -> dict:
    """Run a multi-turn agent loop with tool use."""
    start = time.time()
    messages = [{"role": "user", "content": [{"text": prompt}]}]
    tool_calls = 0
    turns = 0

    system = [{"text": "You are a helpful assistant. Use tools when needed to answer questions accurately."}]

    while True:
        turns += 1
        response = bedrock.converse(
            modelId=MODEL_ID,
            system=system,
            messages=messages,
            toolConfig={"tools": [{"toolSpec": t} for t in TOOLS]},
        )

        output = response["output"]["message"]
        messages.append(output)
        stop = response["stopReason"]

        if stop == "tool_use":
            tool_results = []
            for block in output["content"]:
                if "toolUse" in block:
                    tool_calls += 1
                    result = handle_tool_call(
                        block["toolUse"]["name"],
                        block["toolUse"]["input"],
                    )
                    tool_results.append(
                        {
                            "toolResult": {
                                "toolUseId": block["toolUse"]["toolUseId"],
                                "content": [{"text": result}],
                            }
                        }
                    )
            messages.append({"role": "user", "content": tool_results})
        else:
            # end_turn or max_tokens
            break

        if turns > 5:
            break

    final_text = ""
    for block in output["content"]:
        if "text" in block:
            final_text += block["text"]

    elapsed = time.time() - start

    return {
        "response": final_text,
        "session_id": session_id,
        "metrics": {
            "latency_ms": round(elapsed * 1000),
            "turns": turns,
            "tool_calls": tool_calls,
        },
    }
```

- [ ] **Step 3: Create the FastAPI app**

Create `agent/app.py`:

```python
from fastapi import FastAPI
from pydantic import BaseModel
from agent_logic import invoke_agent

app = FastAPI(title="TCO Test Agent")


class InvokeRequest(BaseModel):
    prompt: str
    session_id: str = "default"


class HealthResponse(BaseModel):
    status: str
    platform: str


@app.get("/health")
def health() -> HealthResponse:
    import os
    return HealthResponse(status="ok", platform=os.environ.get("PLATFORM", "unknown"))


@app.post("/invoke")
def invoke(req: InvokeRequest) -> dict:
    return invoke_agent(req.prompt, req.session_id)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
```

- [ ] **Step 4: Test locally (optional)**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/agent
pip install -r requirements.txt
python -c "from agent_logic import invoke_agent; print(invoke_agent('What is 2+2?'))"
```

Expected: JSON with response, metrics.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add agent/
git commit -m "feat: test agent with Bedrock Claude, FastAPI, tool use"
```

---

### Task 2: Dockerfile

**Files:**
- Create: `agent/Dockerfile`

- [ ] **Step 1: Create Dockerfile**

Create `agent/Dockerfile`:

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV PLATFORM=unknown
EXPOSE 8080

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
```

- [ ] **Step 2: Test Docker build**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/agent
docker build -t tco-test-agent:latest .
```

Expected: Image builds successfully.

- [ ] **Step 3: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add agent/Dockerfile
git commit -m "feat: Dockerfile for test agent"
```

---

### Task 3: CDK Project Setup

**Files:**
- Create: `infra/package.json`, `infra/tsconfig.json`, `infra/cdk.json`, `infra/bin/app.ts`

- [ ] **Step 1: Initialize CDK project**

```bash
mkdir -p /home/ec2-user/workspace/compare-eks-agentruntime/infra
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npx cdk init app --language typescript --generate-only
```

- [ ] **Step 2: Install CDK dependencies**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npm install aws-cdk-lib constructs @aws-cdk/aws-lambda-python-alpha aws-cdk-lib/aws-ecs aws-cdk-lib/aws-eks
```

- [ ] **Step 3: Create CDK app entry point**

Replace `infra/bin/app.ts`:

```typescript
#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { VpcStack } from "../lib/shared/vpc-stack";
import { EcrStack } from "../lib/shared/ecr-stack";
import { EcsStack } from "../lib/ecs-stack";
import { EksStack } from "../lib/eks-stack";
import { Ec2Stack } from "../lib/ec2-stack";

const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || "ap-northeast-2",
};

const vpc = new VpcStack(app, "TcoVpcStack", { env });
const ecr = new EcrStack(app, "TcoEcrStack", { env });

new EcsStack(app, "TcoEcsStack", {
  env,
  vpc: vpc.vpc,
  repository: ecr.repository,
});

new EksStack(app, "TcoEksStack", {
  env,
  vpc: vpc.vpc,
  repository: ecr.repository,
});

new Ec2Stack(app, "TcoEc2Stack", {
  env,
  vpc: vpc.vpc,
  repository: ecr.repository,
});
```

- [ ] **Step 4: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add infra/
git commit -m "feat: CDK project setup with app entry point"
```

---

### Task 4: Shared VPC & ECR Stacks

**Files:**
- Create: `infra/lib/shared/vpc-stack.ts`, `infra/lib/shared/ecr-stack.ts`

- [ ] **Step 1: Create VPC stack**

Create `infra/lib/shared/vpc-stack.ts`:

```typescript
import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";

export class VpcStack extends cdk.Stack {
  public readonly vpc: ec2.Vpc;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    this.vpc = new ec2.Vpc(this, "TcoVpc", {
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          name: "Public",
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: "Private",
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
          cidrMask: 24,
        },
      ],
    });

    new cdk.CfnOutput(this, "VpcId", { value: this.vpc.vpcId });
  }
}
```

- [ ] **Step 2: Create ECR stack**

Create `infra/lib/shared/ecr-stack.ts`:

```typescript
import * as cdk from "aws-cdk-lib";
import * as ecr from "aws-cdk-lib/aws-ecr";
import { Construct } from "constructs";

export class EcrStack extends cdk.Stack {
  public readonly repository: ecr.Repository;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    this.repository = new ecr.Repository(this, "TcoAgentRepo", {
      repositoryName: "tco-test-agent",
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      emptyOnDelete: true,
      lifecycleRules: [
        {
          maxImageCount: 5,
          description: "Keep only 5 images",
        },
      ],
    });

    new cdk.CfnOutput(this, "RepoUri", {
      value: this.repository.repositoryUri,
    });
  }
}
```

- [ ] **Step 3: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add infra/lib/shared/
git commit -m "feat: shared VPC and ECR stacks"
```

---

### Task 5: ECS Fargate Stack

**Files:**
- Create: `infra/lib/ecs-stack.ts`

- [ ] **Step 1: Create ECS Fargate stack**

Create `infra/lib/ecs-stack.ts`:

```typescript
import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

interface EcsStackProps extends cdk.StackProps {
  vpc: ec2.Vpc;
  repository: ecr.Repository;
}

export class EcsStack extends cdk.Stack {
  public readonly serviceUrl: string;

  constructor(scope: Construct, id: string, props: EcsStackProps) {
    super(scope, id, props);

    const cluster = new ecs.Cluster(this, "TcoEcsCluster", {
      vpc: props.vpc,
      clusterName: "tco-agent-ecs",
    });

    const taskDef = new ecs.FargateTaskDefinition(this, "TcoAgentTask", {
      memoryLimitMiB: 2048,
      cpu: 1024,
    });

    // Allow Bedrock access
    taskDef.taskRole.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonBedrockFullAccess")
    );

    taskDef.addContainer("agent", {
      image: ecs.ContainerImage.fromEcrRepository(props.repository, "latest"),
      portMappings: [{ containerPort: 8080 }],
      environment: {
        PLATFORM: "ecs-fargate",
        AWS_DEFAULT_REGION: this.region,
      },
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: "tco-agent-ecs",
      }),
      healthCheck: {
        command: ["CMD-SHELL", "curl -f http://localhost:8080/health || exit 1"],
        interval: cdk.Duration.seconds(30),
        timeout: cdk.Duration.seconds(5),
        retries: 3,
      },
    });

    const service = new ecs.FargateService(this, "TcoAgentService", {
      cluster,
      taskDefinition: taskDef,
      desiredCount: 2,
      assignPublicIp: false,
    });

    const alb = new elbv2.ApplicationLoadBalancer(this, "TcoEcsAlb", {
      vpc: props.vpc,
      internetFacing: true,
    });

    const listener = alb.addListener("Http", { port: 80 });
    listener.addTargets("EcsTarget", {
      port: 8080,
      targets: [service],
      healthCheck: {
        path: "/health",
        interval: cdk.Duration.seconds(30),
      },
    });

    this.serviceUrl = `http://${alb.loadBalancerDnsName}`;

    new cdk.CfnOutput(this, "EcsServiceUrl", {
      value: this.serviceUrl,
    });
  }
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add infra/lib/ecs-stack.ts
git commit -m "feat: ECS Fargate stack with ALB"
```

---

### Task 6: EKS Stack

**Files:**
- Create: `infra/lib/eks-stack.ts`

- [ ] **Step 1: Create EKS stack**

Create `infra/lib/eks-stack.ts`:

```typescript
import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as eks from "aws-cdk-lib/aws-eks";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

interface EksStackProps extends cdk.StackProps {
  vpc: ec2.Vpc;
  repository: ecr.Repository;
}

export class EksStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EksStackProps) {
    super(scope, id, props);

    const cluster = new eks.Cluster(this, "TcoEksCluster", {
      vpc: props.vpc,
      clusterName: "tco-agent-eks",
      version: eks.KubernetesVersion.V1_31,
      defaultCapacity: 2,
      defaultCapacityInstance: ec2.InstanceType.of(
        ec2.InstanceClass.M5,
        ec2.InstanceSize.XLARGE
      ),
    });

    // Allow Bedrock access from pods
    const sa = cluster.addServiceAccount("AgentSa", {
      name: "tco-agent-sa",
      namespace: "default",
    });
    sa.role.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonBedrockFullAccess")
    );

    // Deploy agent as K8s workload
    const appLabel = { app: "tco-agent" };

    cluster.addManifest("AgentDeployment", {
      apiVersion: "apps/v1",
      kind: "Deployment",
      metadata: { name: "tco-agent", namespace: "default" },
      spec: {
        replicas: 2,
        selector: { matchLabels: appLabel },
        template: {
          metadata: { labels: appLabel },
          spec: {
            serviceAccountName: "tco-agent-sa",
            containers: [
              {
                name: "agent",
                image: props.repository.repositoryUri + ":latest",
                ports: [{ containerPort: 8080 }],
                env: [
                  { name: "PLATFORM", value: "eks" },
                  { name: "AWS_DEFAULT_REGION", value: this.region },
                ],
                resources: {
                  requests: { cpu: "500m", memory: "1Gi" },
                  limits: { cpu: "1000m", memory: "2Gi" },
                },
                livenessProbe: {
                  httpGet: { path: "/health", port: 8080 },
                  initialDelaySeconds: 10,
                  periodSeconds: 30,
                },
              },
            ],
          },
        },
      },
    });

    cluster.addManifest("AgentService", {
      apiVersion: "v1",
      kind: "Service",
      metadata: { name: "tco-agent-svc", namespace: "default" },
      spec: {
        type: "LoadBalancer",
        selector: appLabel,
        ports: [{ port: 80, targetPort: 8080 }],
      },
    });

    new cdk.CfnOutput(this, "EksClusterName", {
      value: cluster.clusterName,
    });
  }
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add infra/lib/eks-stack.ts
git commit -m "feat: EKS stack with managed node group and K8s manifests"
```

---

### Task 7: EC2 Stack

**Files:**
- Create: `infra/lib/ec2-stack.ts`

- [ ] **Step 1: Create EC2 stack**

Create `infra/lib/ec2-stack.ts`:

```typescript
import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as autoscaling from "aws-cdk-lib/aws-autoscaling";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as iam from "aws-cdk-lib/aws-iam";
import { Construct } from "constructs";

interface Ec2StackProps extends cdk.StackProps {
  vpc: ec2.Vpc;
  repository: ecr.Repository;
}

export class Ec2Stack extends cdk.Stack {
  public readonly serviceUrl: string;

  constructor(scope: Construct, id: string, props: Ec2StackProps) {
    super(scope, id, props);

    const role = new iam.Role(this, "Ec2Role", {
      assumedBy: new iam.ServicePrincipal("ec2.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonBedrockFullAccess"),
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          "AmazonEC2ContainerRegistryReadOnly"
        ),
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          "AmazonSSMManagedInstanceCore"
        ),
      ],
    });

    const userData = ec2.UserData.forLinux();
    userData.addCommands(
      "yum update -y",
      "yum install -y docker",
      "systemctl start docker",
      "systemctl enable docker",
      `aws ecr get-login-password --region ${this.region} | docker login --username AWS --password-stdin ${props.repository.repositoryUri.split("/")[0]}`,
      `docker pull ${props.repository.repositoryUri}:latest`,
      `docker run -d -p 8080:8080 -e PLATFORM=ec2 -e AWS_DEFAULT_REGION=${this.region} ${props.repository.repositoryUri}:latest`
    );

    const asg = new autoscaling.AutoScalingGroup(this, "TcoEc2Asg", {
      vpc: props.vpc,
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.M5,
        ec2.InstanceSize.XLARGE
      ),
      machineImage: ec2.MachineImage.latestAmazonLinux2023(),
      role,
      userData,
      minCapacity: 2,
      maxCapacity: 4,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
    });

    const alb = new elbv2.ApplicationLoadBalancer(this, "TcoEc2Alb", {
      vpc: props.vpc,
      internetFacing: true,
    });

    const listener = alb.addListener("Http", { port: 80 });
    listener.addTargets("Ec2Target", {
      port: 8080,
      targets: [asg],
      healthCheck: {
        path: "/health",
        interval: cdk.Duration.seconds(30),
      },
    });

    this.serviceUrl = `http://${alb.loadBalancerDnsName}`;

    new cdk.CfnOutput(this, "Ec2ServiceUrl", {
      value: this.serviceUrl,
    });
  }
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add infra/lib/ec2-stack.ts
git commit -m "feat: EC2 ASG + ALB stack with Docker agent"
```

---

### Task 8: Build & Push Script

**Files:**
- Create: `scripts/build-and-push.sh`, `scripts/deploy.sh`

- [ ] **Step 1: Create build-and-push script**

Create `scripts/build-and-push.sh`:

```bash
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
```

- [ ] **Step 2: Create deploy script**

Create `scripts/deploy.sh`:

```bash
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
```

- [ ] **Step 3: Make scripts executable**

```bash
chmod +x scripts/build-and-push.sh scripts/deploy.sh
```

- [ ] **Step 4: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add scripts/
git commit -m "feat: build-and-push and deploy scripts"
```

---

### Task 9: CDK Synth Verification

**Files:** None (verification only)

- [ ] **Step 1: Install CDK dependencies**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npm install
```

- [ ] **Step 2: Verify CDK synth**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npx cdk synth --all 2>&1 | head -30
```

Expected: CloudFormation templates generated without errors.

- [ ] **Step 3: Fix any type errors**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npx tsc --noEmit
```

Expected: No TypeScript errors.

- [ ] **Step 4: Commit any fixes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add -A
git commit -m "chore: CDK synth verification and fixes"
```

---

### Task 10: Deploy Shared Stacks (ECR + VPC) & Push Agent Image

**Files:** None (deployment)

- [ ] **Step 1: Bootstrap CDK (if needed)**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime/infra
npx cdk bootstrap
```

- [ ] **Step 2: Deploy shared stacks**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
./scripts/deploy.sh TcoVpcStack TcoEcrStack
```

Expected: VPC and ECR repo created.

- [ ] **Step 3: Build and push agent image**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
./scripts/build-and-push.sh
```

Expected: Docker image pushed to ECR.

- [ ] **Step 4: Verify image in ECR**

```bash
aws ecr describe-images --repository-name tco-test-agent --region ap-northeast-2 --query 'imageDetails[0].imageTags' --output json
```

Expected: `["latest"]`
