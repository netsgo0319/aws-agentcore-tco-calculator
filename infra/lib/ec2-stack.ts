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
        iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonEC2ContainerRegistryReadOnly"),
        iam.ManagedPolicy.fromAwsManagedPolicyName("AmazonSSMManagedInstanceCore"),
      ],
    });

    const userData = ec2.UserData.forLinux();
    userData.addCommands(
      "yum update -y",
      "yum install -y docker",
      "systemctl start docker",
      "systemctl enable docker",
      `aws ecr get-login-password --region ${cdk.Aws.REGION} | docker login --username AWS --password-stdin ${props.repository.repositoryUri.split("/")[0]}`,
      `docker pull ${props.repository.repositoryUri}:latest`,
      `docker run -d -p 8080:8080 -e PLATFORM=ec2 -e AWS_DEFAULT_REGION=${cdk.Aws.REGION} ${props.repository.repositoryUri}:latest`
    );

    const asg = new autoscaling.AutoScalingGroup(this, "TcoEc2Asg", {
      vpc: props.vpc,
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.M5, ec2.InstanceSize.XLARGE),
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
      healthCheck: { path: "/health", interval: cdk.Duration.seconds(30) },
    });

    this.serviceUrl = `http://${alb.loadBalancerDnsName}`;
    new cdk.CfnOutput(this, "Ec2ServiceUrl", { value: this.serviceUrl });
  }
}
