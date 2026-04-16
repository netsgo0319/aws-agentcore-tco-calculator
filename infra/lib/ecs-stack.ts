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
      logging: ecs.LogDrivers.awsLogs({ streamPrefix: "tco-agent-ecs" }),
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
      healthCheck: { path: "/health", interval: cdk.Duration.seconds(30) },
    });

    this.serviceUrl = `http://${alb.loadBalancerDnsName}`;
    new cdk.CfnOutput(this, "EcsServiceUrl", { value: this.serviceUrl });
  }
}
