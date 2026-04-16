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
