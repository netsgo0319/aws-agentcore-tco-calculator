export const AGENTCORE_PRICING = {
  runtime: {
    vcpuPerHour: 0.0895,
    gbPerHour: 0.00945,
  },
  shortTermMemory: {
    perEvent: 0.00025,
  },
  longTermMemory: {
    perMonthStored: 0.00075,
    avgKbPerUser: 50,
  },
  gateway: {
    perApiInvocation: 0.000005,
    perSearchCall: 0.000025,
    perToolMonth: 0.0002,
    avgToolsPerAgent: 5,
  },
  observability: {
    includedInRuntime: true,
  },
  policyEngine: {
    perAuthRequest: 0.000025,
  },
  codeInterpreter: {
    vcpuPerHour: 0.0895,
    gbPerHour: 0.00945,
    avgVcpu: 1,
    avgGb: 2,
  },
  evaluations: {
    inputPerMillionTokens: 2.4,
    outputPerMillionTokens: 12.0,
    avgInputTokensPerEval: 500,
    avgOutputTokensPerEval: 200,
  },
} as const;

export const EKS_PRICING = {
  controlPlane: {
    perHour: 0.1,
  },
  workerNode: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.192,
  },
  networking: {
    natGatewayPerHour: 0.045,
    dataTransferPerGb: 0.09,
  },
  storage: {
    ebsPerGbMonth: 0.1,
  },
} as const;

export const ECS_PRICING = {
  fargateSpot: false,
  fargate: {
    vcpuPerHour: 0.04048,
    gbPerHour: 0.004445,
  },
  networking: {
    dataTransferPerGb: 0.09,
  },
  storage: {
    ephemeralPerGbMonth: 0.0,
    efsPerGbMonth: 0.3,
  },
} as const;

export const EC2_PRICING = {
  instance: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.192,
  },
  networking: {
    dataTransferPerGb: 0.09,
  },
  storage: {
    ebsPerGbMonth: 0.1,
  },
  loadBalancer: {
    perHour: 0.0225,
    perLcuHour: 0.008,
  },
} as const;

export const ADDON_PRICING = {
  redis: {
    cacheNodePerHour: 0.068,
    instanceType: "cache.r6g.large",
  },
  dynamodb: {
    writePerMillion: 1.25,
    readPerMillion: 0.25,
    storagePerGbMonth: 0.25,
  },
  opensearch: {
    instancePerHour: 0.269,
    instanceType: "r6g.large.search",
    storagePerGbMonth: 0.135,
  },
  cloudwatch: {
    logIngestionPerGb: 0.5,
    dashboardPerMonth: 3.0,
    metricsPerMonth: 0.3,
    avgLogGbPerMonth: 10,
  },
  apiGateway: {
    perMillionRequests: 3.5,
  },
  lambda: {
    perMillionRequests: 0.2,
    perGbSecond: 0.0000166667,
  },
} as const;

export const LABOR_ESTIMATES = {
  sessionManagement: { devMonths: 2, opsHoursPerMonth: 8 },
  shortTermMemory: { devMonths: 1, opsHoursPerMonth: 4 },
  longTermMemory: { devMonths: 3, opsHoursPerMonth: 12 },
  gateway: { devMonths: 2, opsHoursPerMonth: 8 },
  observability: { devMonths: 2, opsHoursPerMonth: 16 },
  policyEngine: { devMonths: 3, opsHoursPerMonth: 8 },
  codeInterpreter: { devMonths: 4, opsHoursPerMonth: 12 },
  evaluations: { devMonths: 2, opsHoursPerMonth: 8 },
  baseInfraOpsHoursPerMonth: 20,
} as const;

export const HOURS_PER_MONTH = 730;
export const DAYS_PER_MONTH = 30;
export const WORKING_HOURS_PER_MONTH = 160;
