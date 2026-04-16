import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecr from "aws-cdk-lib/aws-ecr";
import * as eks from "aws-cdk-lib/aws-eks";
import * as iam from "aws-cdk-lib/aws-iam";
import { KubectlV31Layer } from "@aws-cdk/lambda-layer-kubectl-v31";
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
      kubectlLayer: new KubectlV31Layer(this, "KubectlLayer"),
      defaultCapacity: 2,
      defaultCapacityInstance: ec2.InstanceType.of(ec2.InstanceClass.M5, ec2.InstanceSize.XLARGE),
    });

    const sa = cluster.addServiceAccount("AgentSa", {
      name: "tco-agent-sa",
      namespace: "default",
    });
    sa.role.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonBedrockFullAccess")
    );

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
            containers: [{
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
            }],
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

    new cdk.CfnOutput(this, "EksClusterName", { value: cluster.clusterName });
  }
}
