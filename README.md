# AWS AgentCore TCO Calculator

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6)](https://www.typescriptlang.org)
[![AWS](https://img.shields.io/badge/AWS-Pricing_API-FF9900)](https://aws.amazon.com)

Interactive TCO comparison tool: AWS AgentCore vs Self-Managed (EKS/ECS/EC2)

AI Agent 운영 비용 비교 도구: AWS AgentCore vs Self-Managed (EKS/ECS/EC2)

<a href="#english"><img src="https://img.shields.io/badge/lang-English-blue" alt="English"></a>
<a href="#korean"><img src="https://img.shields.io/badge/lang-한국어-red" alt="Korean"></a>

---

<a id="english"></a>

# English

## Overview

AWS AgentCore TCO Calculator is an interactive web tool that compares the Total Cost of Ownership for running AI agents on AWS AgentCore (managed) versus self-managed infrastructure (EKS, ECS Fargate, EC2).

It reveals hidden costs beyond infrastructure -- session management, memory, observability, security, and DevOps labor -- showing the true cost difference between managed and self-managed approaches.

**Live Demo:** [https://main.d2qo5ry4x9on9z.amplifyapp.com](https://main.d2qo5ry4x9on9z.amplifyapp.com)

## Features

- **Real-time Cost Simulation** - Adjust parameters with sliders, see costs update instantly
- **4-Platform Comparison** - AgentCore vs EKS vs ECS Fargate vs EC2 side-by-side
- **8 Scenario Presets** - Customer support, RAG, code assistant, DevOps, data analysis, and more
- **Hidden Cost Visualization** - Labor, development time, and operational overhead made visible
- **Scaling Curve** - See how costs change as user count grows (with step-function for self-managed)
- **AgentCore Idle-Time Advantage** - Only active processing time is billed (I/O wait is free)
- **Bilingual (KO/EN)** - Full Korean and English support with locale-aware currency
- **PDF Report Export** - Download bilingual PDF with Korean section + English section
- **URL Sharing** - Share exact configuration via URL
- **AWS Pricing API Verified** - Seoul region (ap-northeast-2) actual prices

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 16, TypeScript |
| UI | shadcn/ui, Tremor, Tailwind CSS v4 |
| Charts | Recharts |
| Animation | Framer Motion |
| State | Zustand (URL-synced) |
| i18n | next-intl |
| PDF | jsPDF + NotoSansKR |
| Infrastructure | AWS CDK, Docker |
| Hosting | AWS Amplify |

## Prerequisites

- Node.js 20+
- npm 10+
- AWS CLI (for infrastructure deployment, optional)

## Installation

```bash
git clone https://github.com/netsgo0319/aws-agentcore-tco-calculator.git
cd aws-agentcore-tco-calculator
npm install --legacy-peer-deps
```

## Usage

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Build

```bash
npm run build
npm start
```

### Test

```bash
npm test
```

## Project Structure

```
aws-agentcore-tco-calculator/
├── src/
│   ├── app/                  # Next.js App Router (i18n routes)
│   │   ├── [locale]/         # /ko, /en locale routing
│   │   │   ├── page.tsx      # Landing page
│   │   │   ├── wizard/       # 3-step wizard
│   │   │   └── dashboard/    # Cost comparison dashboard
│   │   └── api/              # API routes (deploy, traffic)
│   ├── components/           # React components
│   │   ├── ui/               # shadcn/ui primitives
│   │   ├── layout/           # Header, LocaleSwitcher
│   │   ├── wizard/           # ScenarioSelector, WorkloadConfig, FeatureToggle
│   │   ├── dashboard/        # CostSummaryCards, Charts, ParameterPanel
│   │   └── deploy/           # DeployTab (coming soon)
│   ├── lib/
│   │   ├── calculator/       # Cost calculation engine
│   │   │   ├── pricing.ts    # AWS pricing constants (from Pricing API)
│   │   │   ├── agentcore.ts  # AgentCore cost model
│   │   │   ├── eks.ts        # EKS cost model
│   │   │   ├── ecs.ts        # ECS Fargate cost model
│   │   │   └── ec2.ts        # EC2 cost model
│   │   ├── presets.ts        # 8 scenario presets
│   │   ├── currency.ts       # KRW/USD formatting
│   │   └── report.ts         # PDF report generator
│   ├── store/                # Zustand state management
│   └── i18n/                 # next-intl configuration
├── messages/                 # i18n translations (ko.json, en.json)
├── agent/                    # Test agent for live deployment (Python/FastAPI)
├── infra/                    # AWS CDK stacks (EKS, ECS, EC2)
├── scripts/                  # Build and deploy scripts
├── __tests__/                # Vitest unit tests
└── public/fonts/             # NotoSansKR for PDF export
```

## Cost Calculation Logic

### AgentCore (Managed)
- Runtime: only active processing time billed (I/O wait free, ~35% of session)
- Memory, Gateway, Policy Engine: per-event/per-invocation pricing
- Observability: included free
- Labor: $0 (fully managed)

### Self-Managed (EKS/ECS/EC2)
- Compute: 24/7 instance/task cost (step-function scaling)
- Add-ons: ElastiCache Valkey Serverless, OpenSearch Serverless
- Observability: CloudWatch + X-Ray
- Labor: development + ongoing operations (configurable)

### Pricing Source
- Region: ap-northeast-2 (Seoul)
- Verified via AWS Pricing API (2026-04-16)
- EKS Control Plane: $0.10/hr
- EC2 m5.xlarge: $0.236/hr
- Fargate: $0.04656/vCPU-hr + $0.00511/GB-hr

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Contact

- GitHub: [@netsgo0319](https://github.com/netsgo0319)

---

<a id="korean"></a>

# 한국어

## 개요

AWS AgentCore TCO Calculator는 AI 에이전트를 AWS AgentCore(관리형)와 자체 관리형 인프라(EKS, ECS Fargate, EC2)에서 운영할 때의 총 소유 비용(TCO)을 비교하는 인터랙티브 웹 도구입니다.

인프라 비용 외에 숨어있는 비용 -- 세션 관리, 메모리, 관측성, 보안, DevOps 인건비 -- 을 시각화하여 관리형과 자체 관리형의 실제 비용 차이를 보여줍니다.

**라이브 데모:** [https://main.d2qo5ry4x9on9z.amplifyapp.com](https://main.d2qo5ry4x9on9z.amplifyapp.com)

## 주요 기능

- **실시간 비용 시뮬레이션** - 슬라이더로 파라미터를 조정하면 비용이 즉시 업데이트됩니다
- **4개 플랫폼 비교** - AgentCore vs EKS vs ECS Fargate vs EC2 나란히 비교합니다
- **8개 시나리오 프리셋** - 고객 지원, RAG, 코드 어시스턴트, DevOps, 데이터 분석 등 제공합니다
- **숨은 비용 시각화** - 인건비, 개발 기간, 운영 오버헤드를 명확히 표시합니다
- **스케일링 곡선** - 사용자 수 증가에 따른 비용 변화를 계단식으로 보여줍니다
- **AgentCore Idle-Time 무료** - 활성 처리 시간만 과금됩니다 (I/O 대기 무료)
- **한국어/영어 지원** - 완전한 이중 언어 지원 및 통화 자동 전환 (원화/달러)
- **PDF 리포트** - 한국어 + 영어 이중 리포트를 PDF로 다운로드합니다
- **URL 공유** - 설정한 시뮬레이션을 URL로 공유합니다
- **AWS Pricing API 검증** - 서울 리전 실제 가격 기반입니다

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | Next.js 16, TypeScript |
| UI | shadcn/ui, Tremor, Tailwind CSS v4 |
| 차트 | Recharts |
| 애니메이션 | Framer Motion |
| 상태 관리 | Zustand (URL 동기화) |
| 다국어 | next-intl |
| PDF | jsPDF + NotoSansKR |
| 인프라 | AWS CDK, Docker |
| 호스팅 | AWS Amplify |

## 사전 요구사항

- Node.js 20+
- npm 10+
- AWS CLI (인프라 배포용, 선택사항)

## 설치

```bash
git clone https://github.com/netsgo0319/aws-agentcore-tco-calculator.git
cd aws-agentcore-tco-calculator
npm install --legacy-peer-deps
```

## 사용법

### 개발 서버 실행

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000) 에서 확인합니다.

### 프로덕션 빌드

```bash
npm run build
npm start
```

### 테스트

```bash
npm test
```

## 프로젝트 구조

```
aws-agentcore-tco-calculator/
├── src/
│   ├── app/                  # Next.js App Router (i18n 라우팅)
│   │   ├── [locale]/         # /ko, /en 로케일 라우팅
│   │   │   ├── page.tsx      # 랜딩 페이지
│   │   │   ├── wizard/       # 3단계 위저드
│   │   │   └── dashboard/    # 비용 비교 대시보드
│   │   └── api/              # API 라우트 (배포, 트래픽)
│   ├── components/           # React 컴포넌트
│   │   ├── ui/               # shadcn/ui 기본 컴포넌트
│   │   ├── layout/           # 헤더, 언어 전환
│   │   ├── wizard/           # 시나리오 선택, 워크로드 설정, 기능 토글
│   │   ├── dashboard/        # 비용 카드, 차트, 파라미터 패널
│   │   └── deploy/           # 배포 탭 (준비 중)
│   ├── lib/
│   │   ├── calculator/       # 비용 계산 엔진
│   │   │   ├── pricing.ts    # AWS 가격 상수 (Pricing API 기반)
│   │   │   ├── agentcore.ts  # AgentCore 비용 모델
│   │   │   ├── eks.ts        # EKS 비용 모델
│   │   │   ├── ecs.ts        # ECS Fargate 비용 모델
│   │   │   └── ec2.ts        # EC2 비용 모델
│   │   ├── presets.ts        # 8개 시나리오 프리셋
│   │   ├── currency.ts       # 원화/달러 포맷팅
│   │   └── report.ts         # PDF 리포트 생성기
│   ├── store/                # Zustand 상태 관리
│   └── i18n/                 # next-intl 설정
├── messages/                 # i18n 번역 파일 (ko.json, en.json)
├── agent/                    # 라이브 배포용 테스트 에이전트 (Python/FastAPI)
├── infra/                    # AWS CDK 스택 (EKS, ECS, EC2)
├── scripts/                  # 빌드 및 배포 스크립트
├── __tests__/                # Vitest 단위 테스트
└── public/fonts/             # PDF용 NotoSansKR 폰트
```

## 비용 계산 로직

### AgentCore (관리형)
- 런타임: 활성 처리 시간만 과금 (I/O 대기 무료, 세션의 약 35%)
- 메모리, Gateway, 정책 엔진: 이벤트/호출 단위 과금
- 관측성: 무료 포함
- 인건비: 0원 (완전 관리형)

### Self-Managed (EKS/ECS/EC2)
- 컴퓨팅: 24/7 인스턴스/태스크 비용 (계단식 스케일링)
- 부가 서비스: ElastiCache Valkey Serverless, OpenSearch Serverless
- 관측성: CloudWatch + X-Ray
- 인건비: 개발 + 운영 (조정 가능)

### 가격 기준
- 리전: ap-northeast-2 (서울)
- AWS Pricing API 검증 (2026-04-16)
- EKS Control Plane: $0.10/시간
- EC2 m5.xlarge: $0.236/시간
- Fargate: $0.04656/vCPU-시간 + $0.00511/GB-시간

## 기여 방법

1. 이 저장소를 Fork합니다
2. 기능 브랜치를 만듭니다 (`git checkout -b feature/amazing-feature`)
3. 변경사항을 커밋합니다 (`git commit -m 'feat: add amazing feature'`)
4. 브랜치에 Push합니다 (`git push origin feature/amazing-feature`)
5. Pull Request를 생성합니다

## 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다. 자세한 내용은 [LICENSE](LICENSE) 파일을 참조하세요.

## 연락처

- GitHub: [@netsgo0319](https://github.com/netsgo0319)
