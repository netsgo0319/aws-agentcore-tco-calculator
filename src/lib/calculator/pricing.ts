// ============================================================
// All prices: ap-northeast-2 (Seoul) from AWS Pricing API
// Last verified: 2026-04-16
// ============================================================

// === AgentCore Pricing (AmazonBedrockAgentCore) ===
export const AGENTCORE_PRICING = {
  runtime: {
    vcpuPerHour: 0.0895,  // Runtime:Consumption-based:vCPU
    gbPerHour: 0.00945,   // Runtime:Consumption-based:Memory
    // Key advantage: only active processing time is billed
    // I/O wait and idle time within a session is FREE
    activeProcessingRatio: 0.35, // ~35% of session duration is active compute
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
    includedInRuntime: true, // free with runtime
  },
  policyEngine: {
    perAuthRequest: 0.000025,
  },
  codeInterpreter: {
    vcpuPerHour: 0.0895,
    gbPerHour: 0.00945,
    avgVcpu: 1,
    avgGb: 2,
    activeProcessingRatio: 0.25, // code execution is even more bursty
  },
  evaluations: {
    inputPerMillionTokens: 2.4,
    outputPerMillionTokens: 12.0,
    avgInputTokensPerEval: 500,
    avgOutputTokensPerEval: 200,
  },
} as const;

// === EKS Pricing ===
export const EKS_PRICING = {
  controlPlane: {
    perHour: 0.1, // $73/month fixed
  },
  workerNode: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.236,  // ap-northeast-2 actual price (was 0.192 for us-east-1)
    sessionsPerNode: 20,
    minNodes: 2, // HA minimum
  },
  networking: {
    natGatewayPerHour: 0.045,
    dataTransferPerGb: 0.09,
    avgDataTransferGbPerMonth: 50,
  },
  storage: {
    ebsPerGbMonth: 0.1,
    ebsGbPerNode: 50,
  },
} as const;

// === ECS Fargate Pricing ===
export const ECS_PRICING = {
  fargate: {
    vcpuPerHour: 0.04656,  // ap-northeast-2 actual price (was 0.04048 for us-east-1)
    gbPerHour: 0.00511,    // ap-northeast-2 actual price (was 0.004445 for us-east-1)
    vcpuPerTask: 1,
    gbPerTask: 2,
    sessionsPerTask: 10,
    minTasks: 2, // HA minimum
  },
  networking: {
    dataTransferPerGb: 0.09,
    avgDataTransferGbPerMonth: 30,
  },
} as const;

// === EC2 Pricing ===
export const EC2_PRICING = {
  instance: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.236,  // ap-northeast-2 actual price
    sessionsPerInstance: 15,
    minInstances: 2, // HA minimum
  },
  networking: {
    dataTransferPerGb: 0.09,
    avgDataTransferGbPerMonth: 50,
  },
  storage: {
    ebsPerGbMonth: 0.1,
    ebsGbPerInstance: 50,
  },
  loadBalancer: {
    perHour: 0.0225,
    perLcuHour: 0.008,
    estimatedLcus: 2,
  },
} as const;

// === Modern Add-on Services Pricing ===
export const ADDON_PRICING = {
  // ElastiCache Valkey (replaces Redis OSS)
  valkey: {
    // Serverless mode for variable workloads
    serverless: {
      perEcpuHour: 0.0034, // per ElastiCache Processing Unit
      perGbHour: 0.00068, // per GB data stored
      minEcpus: 1,
      minStorageGb: 1,
    },
    // Node-based for predictable workloads
    nodeBased: {
      nodePerHour: 0.068, // cache.r7g.large
      instanceType: "cache.r7g.large",
    },
  },
  // OpenSearch Serverless
  opensearchServerless: {
    ocuPerHour: 0.24, // per OpenSearch Compute Unit
    minIndexingOcus: 2,
    minSearchOcus: 2,
    storagePerGbMonth: 0.024,
  },
  // CloudWatch + X-Ray for observability
  cloudwatch: {
    logIngestionPerGb: 0.5,
    dashboardPerMonth: 3.0,
    metricsPerMonth: 0.3,
    xrayTracesPerMillion: 5.0,
    avgLogGbPerMonth: 10,
    avgCustomMetrics: 50,
  },
  // API Gateway + Lambda for tool orchestration
  apiGateway: {
    perMillionRequests: 3.5,
  },
  lambda: {
    perMillionRequests: 0.2,
    perGbSecond: 0.0000166667,
    avgDurationMs: 200,
    avgMemoryMb: 256,
  },
  // Secrets Manager for credential management
  secretsManager: {
    perSecretPerMonth: 0.4,
    perApiCallPer10k: 0.05,
    avgSecrets: 5,
  },
} as const;

// === Labor Estimates ===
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

// Labor cost is input in KRW (만원/월), converted to USD for calculation
export const KRW_PER_USD = 1400;
