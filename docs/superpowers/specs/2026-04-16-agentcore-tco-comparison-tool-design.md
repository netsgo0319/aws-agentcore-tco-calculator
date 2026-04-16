# AWS AgentCore vs Self-Managed TCO Comparison Tool

## Overview

AWS AgentCore와 Self-managed(EKS/ECS/EC2) 환경에서 AI 에이전트를 운영할 때의 총 소유 비용(TCO)을 비교하는 인터랙티브 웹 도구. 고객에게 겉으로 보이는 인프라 비용뿐 아니라 세션 관리, 메모리 관리, 관측성 등 숨은 비용까지 시각적으로 보여준다.

## Goals

1. **비용 시뮬레이션**: 파라미터를 조정하면서 AgentCore vs EKS/ECS/EC2 비용을 실시간 비교
2. **숨은 비용 가시화**: AgentCore가 제공하는 관리형 기능을 직접 구축할 때 드는 인건비, 부가 서비스 비용을 명확히 표시
3. **실제 배포 검증**: 시뮬레이션 결과를 실제 배포로 검증하여 신뢰도 증명
4. **고객 설득 도구**: SA 데모 + 고객 셀프서비스 겸용

## Target Users

- **SA(솔루션 아키텍트)**: 고객 미팅에서 라이브 데모로 사용
- **고객**: 직접 접속하여 자기 워크로드 기준으로 셀프 시뮬레이션

## Language Support

- 한국어 + 영어 전환 가능 (경로 기반: `/ko/...`, `/en/...`)

---

## User Flow

### 하이브리드 방식: 위저드 → 대시보드

```
[랜딩 페이지]
    │
    ▼
[Step 1: 시나리오 선택]  ← 8개 프리셋 + 커스텀 옵션
    │
    ▼
[Step 2: 기본 설정]  ← 사용자 수, 일일 세션 수, 평균 대화 턴 수 등
    │
    ▼
[Step 3: AgentCore 기능 토글]  ← 세션관리, 메모리, Gateway 등 on/off
    │
    ▼
[대시보드 뷰]  ← 비용 비교, 차트, 슬라이더 실시간 조정
    │
    ▼ (선택)
[실제 배포 탭]  ← AWS 계정에 실제 배포 후 비용/성능 측정
```

- 위저드 3단계는 각 단계 한 화면씩, 30초 내 완료 가능
- 대시보드에서 위저드 설정을 자유롭게 수정 가능 (돌아갈 필요 없음)
- URL에 모든 설정이 인코딩됨 → SA가 고객에게 링크로 공유 가능

---

## Scenario Presets

8개 AI 에이전트 시나리오 프리셋:

| # | 시나리오 | 기본 ON 기능 | 파라미터 특성 |
|---|---------|------------|-------------|
| 1 | 고객 지원 챗봇 | 세션관리, 단기메모리, Gateway | 높은 세션 수, 짧은 턴 |
| 2 | RAG 지식 에이전트 | 장기메모리, Gateway, 관측성 | 중간 세션 수, 긴 턴, 높은 도구 호출 |
| 3 | 코드 어시스턴트 | 세션관리, 코드인터프리터, 평가 | 낮은 세션 수, 매우 긴 세션 지속시간 |
| 4 | 멀티스텝 워크플로우 | 전체 기능 ON | 낮은 세션 수, 매우 높은 도구 호출 |
| 5 | DevOps 인시던트 대응 | 관측성, Gateway, 코드인터프리터, 정책엔진 | 불규칙(버스트), 긴 세션 |
| 6 | 데이터 분석 | 코드인터프리터, 장기메모리, 평가 | 낮은 세션 수, 매우 긴 세션, 높은 컴퓨팅 |
| 7 | 영업/마케팅 | 장기메모리, Gateway, 세션관리 | 높은 사용자 수, 짧은 세션 |
| 8 | 보안 컴플라이언스 | 정책엔진, 관측성, Gateway | 중간 세션 수, 높은 정책 검증 빈도 |

프리셋 선택 시 기능과 파라미터가 자동 세팅되며, 이후 대시보드에서 자유롭게 수정 가능. 커스텀 시나리오 옵션도 제공.

---

## Dashboard Layout

벤토 그리드 기반 대시보드:

```
┌─────────────────────────────────────────────────────────────┐
│  헤더: 시나리오 이름 | 언어 전환(KR/EN) | 설정 공유 버튼     │
├────────────────────┬────────────────────────────────────────┤
│                    │                                        │
│  파라미터 패널     │   비용 요약 카드 (4개 가로 배치)        │
│  - 사용자 수       │   AgentCore / EKS / ECS / EC2          │
│  - 세션/일         │   각각 월 비용 + 절감률                 │
│  - 대화 턴 수      ├────────────────────┬───────────────────┤
│  - 세션 지속시간   │                    │                   │
│  - 도구 호출 비율  │  비용 구성 분해     │  스케일링 곡선     │
│                    │  (Stacked Bar)     │  (Line Chart)     │
│  AgentCore 기능    │  항목별:           │  X: 사용자 수     │
│  토글 (on/off)     │  컴퓨팅/메모리DB/  │  Y: 월 비용       │
│                    │  관측성/보안/인건비 │  4개 곡선 비교     │
│  인건비 토글       ├────────────────────┴───────────────────┤
│  (포함/제외)       │                                        │
│                    │  숨은 비용 하이라이트                    │
│                    │  "세션 관리를 직접 구축하면..."          │
│                    │  "벡터 DB 운영 비용..."                 │
└────────────────────┴────────────────────────────────────────┘
```

**주요 요소:**
- 왼쪽 사이드 패널: 파라미터 슬라이더 + AgentCore 기능 토글 + 인건비 포함/제외 토글
- 비용 요약 카드 4개: AgentCore / EKS / ECS / EC2 월 비용 + 절감률
- 비용 구성 분해: Stacked Bar로 항목별 비교
- 스케일링 곡선: 사용자 수 증가에 따른 비용 곡선
- 숨은 비용 하이라이트: 텍스트로 주요 숨은 비용 강조

---

## Cost Calculation Logic

### Input Parameters

| 카테고리 | 파라미터 | 기본값 예시 |
|---------|---------|-----------|
| 워크로드 | 월간 활성 사용자 수 | 1,000명 |
| | 사용자당 일일 세션 수 | 3회 |
| | 세션당 평균 대화 턴 수 | 15턴 |
| | 세션 평균 지속 시간 | 10분 |
| | 도구 호출 비율 (턴당) | 40% |
| AgentCore 기능 | 세션관리, 단기메모리, 장기메모리, Gateway, 관측성, 정책엔진, 코드인터프리터, 평가 | 각각 on/off |
| 인건비 | 포함/제외 토글 | on |

### Calculation Structure

```
총 비용 = 인프라 비용 + 기능 구현 비용 + 운영 비용
```

**AgentCore:**
- 인프라 비용 = Runtime(vCPU-hr + GB-hr)
- 기능 비용 = 선택한 기능별 단가 x 사용량
- 운영 비용 = $0 (관리형)

**Self-managed (EKS/ECS/EC2):**
- 인프라 비용 = 컴퓨팅(인스턴스/노드) + 네트워크 + 스토리지
- 기능 구현 비용 (기능 on일 때만 해당):
  - 세션 관리: Redis/DynamoDB + 구현 인건비
  - 단기 메모리: Redis + 구현 인건비
  - 장기 메모리: OpenSearch/Pinecone + 임베딩 비용
  - Gateway: API Gateway + Lambda + 구현 인건비
  - 관측성: CloudWatch/Datadog/Grafana
  - 정책 엔진: OPA/Cedar 자체 구축 + 인건비
  - 코드 인터프리터: Firecracker/gVisor 샌드박스 구축
  - 평가: 자체 평가 파이프라인 + LLM 비용
- 운영 비용 = DevOps 인건비 (비율 배분)

### Labor Cost Handling

- 기능 구현 인건비: 각 기능별 예상 개발 기간 x 엔지니어 월급 → 월 비용으로 상각 (기본 12개월, 슬라이더로 6~36개월 조정 가능)
- 운영 인건비: 인프라 관리에 필요한 DevOps 엔지니어 시간 비율
- 엔지니어 월급 단가를 슬라이더로 조정 가능 (기본 $10,000/월, 지역별 차이 반영)
- **인건비 포함/제외 토글**: 순수 인프라만 비교 vs 전체 TCO 비교

### Pricing Data Sources

- AgentCore: AWS 공식 가격 하드코딩 + 주기적 업데이트
- EKS/ECS/EC2: AWS Pricing API로 실시간 조회
- 부가 서비스 (Redis, OpenSearch 등): 대표 구성 기준 추정치

---

## Live Deployment & Measurement

시뮬레이션 대시보드에서 "실제로 돌려보기" 탭으로 전환하여 실제 배포.

### Deployment Architecture

```
웹 프론트엔드 (Next.js)
    │
    ▼
배포 오케스트레이터 (Step Functions)
    ├── AgentCore 배포
    ├── EKS 배포
    ├── ECS 배포
    └── EC2 배포
        │
        ▼
    공통 테스트 에이전트 코드 (동일 컨테이너 이미지)
        │
        ▼
    트래픽 생성기 (Lambda) → 동일 시나리오를 양쪽에 동시 전송
        │
        ▼
    메트릭 수집기 (CloudWatch + 커스텀) → WebSocket으로 실시간 푸시
        │
        ▼
    리소스 정리기 (EventBridge + Lambda) → 자동 정리
```

### Deployment Tab Features

- 배포 대상 선택적 (4개 중 비교하고 싶은 것만 체크)
- 동일한 에이전트 코드를 양쪽에 배포 → 공정한 비교
- 테스트 기간 설정: 30분 / 1시간 / 4시간 / 24시간
- 실시간 모니터링: 비용, 지연시간, 처리량, 에러율
- 시뮬레이션 vs 실제 오차율 표시 → 시뮬레이터 신뢰도 증명
- 테스트 종료 후 자동 리소스 정리

### Safety Guards

- 비용 상한 알림 ($50 초과 시 자동 중지)
- 시간 상한 (최대 24시간)
- 자동 리소스 정리 (EventBridge 타임아웃)
- 리포트 PDF 출력

### AWS Account Connection

- 사용자의 AWS 계정에 CDK로 배포
- IAM Role 기반 인증 (Cross-account assume role)
- 필요한 최소 권한을 명시한 IAM Policy 템플릿 제공
- 지원 리전: us-east-1, us-west-2, ap-northeast-2 (초기)

### Cost Measurement Approach

- 실시간 표시: 리소스 사용량 기반 추정치 (vCPU-hour, GB-hour 등 단가 x 사용량)
- 테스트 종료 후: AWS Cost Explorer API로 실제 비용 보정 (최대 24시간 지연)
- 리포트에 추정치와 실제 비용 모두 표시

---

## Tech Stack

| 영역 | 기술 | 이유 |
|------|------|------|
| 프레임워크 | Next.js 15 + TypeScript | 풀스택, SSR, 최대 생태계 |
| UI 컴포넌트 | shadcn/ui + Tremor | shadcn 커스터마이징, Tremor 대시보드 위젯 |
| 스타일링 | Tailwind CSS v4 | shadcn/Tremor 호환 |
| 차트 | Recharts | shadcn/Tremor 통합, 깔끔한 기본 스타일 |
| 애니메이션 | Framer Motion | 비용 숫자 변화, 차트 전환 마이크로 인터랙션 |
| 상태 관리 | Zustand + nuqs (URL params) | 설정을 URL로 공유 가능 |
| i18n | next-intl | 경로 기반 한/영 전환 |
| 아이콘 | Lucide | shadcn 기본 아이콘 세트 |
| 폰트 | Geist (Vercel) | 모던하고 가독성 좋음 |
| 인프라 배포 | AWS CDK | 실제 배포 스택 관리 |

### Design Direction

- 라이트 모드 기본 (오프화이트 배경 + 화이트 카드 + 미묘한 그림자)
- 벤토 그리드 레이아웃
- 슬라이더 입력으로 실시간 비용 업데이트
- 사이드 바이 사이드 비교 카드
- 색상 코딩: 절감은 초록, 추가 비용은 빨강
- 애니메이션 카운터로 비용 숫자 부드럽게 변화

---

## Project Structure

```
compare-eks-agentruntime/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── [locale]/           # i18n (ko, en)
│   │   │   ├── page.tsx        # 랜딩 페이지
│   │   │   ├── wizard/         # 위저드 3단계
│   │   │   ├── dashboard/      # 비용 비교 대시보드
│   │   │   └── deploy/         # 실제 배포 탭
│   │   └── api/                # API Routes
│   │       ├── pricing/        # AWS Pricing API 프록시
│   │       ├── deploy/         # 배포 오케스트레이션
│   │       └── metrics/        # 실시간 메트릭 WebSocket
│   ├── components/
│   │   ├── ui/                 # shadcn/ui 컴포넌트
│   │   ├── wizard/             # 위저드 UI
│   │   ├── dashboard/          # 대시보드 위젯
│   │   │   ├── CostSummaryCards.tsx
│   │   │   ├── CostBreakdownChart.tsx
│   │   │   ├── ScalingCurve.tsx
│   │   │   ├── HiddenCostHighlight.tsx
│   │   │   └── ParameterPanel.tsx
│   │   └── deploy/             # 배포 모니터링 UI
│   ├── lib/
│   │   ├── calculator/         # 비용 계산 엔진 (핵심 로직)
│   │   │   ├── agentcore.ts    # AgentCore 비용 계산
│   │   │   ├── eks.ts          # EKS self-managed 비용
│   │   │   ├── ecs.ts          # ECS self-managed 비용
│   │   │   ├── ec2.ts          # EC2 self-managed 비용
│   │   │   └── hidden-costs.ts # 인건비/숨은 비용 계산
│   │   ├── presets/            # 8개 시나리오 프리셋
│   │   ├── pricing-data/       # AWS 가격 데이터
│   │   └── i18n/               # 번역 파일 (ko.json, en.json)
│   └── store/                  # Zustand 상태 관리
│       ├── simulation.ts       # 시뮬레이션 파라미터
│       └── deploy.ts           # 배포 상태
├── infra/                      # 실제 배포용 CDK 코드
│   ├── agent-stack.ts          # 테스트 에이전트 인프라
│   ├── agentcore-stack.ts
│   ├── eks-stack.ts
│   ├── ecs-stack.ts
│   └── ec2-stack.ts
├── agent/                      # 공통 테스트 에이전트 코드
│   └── Dockerfile
└── package.json
```

### Key Technical Decisions

- 비용 계산은 클라이언트사이드: `lib/calculator/`가 순수 함수, 슬라이더 조작 시 즉시 재계산 (서버 왕복 없음)
- URL 상태 동기화: Zustand + nuqs로 모든 설정이 URL에 인코딩 → 링크 공유 가능
- i18n: next-intl로 경로 기반 전환 (`/ko/dashboard`, `/en/dashboard`)
- 실제 배포는 서버사이드: API Routes → AWS SDK → Step Functions

---

## Implementation Phases

프로젝트를 단계적으로 구현:

### Phase 1: 비용 시뮬레이터 (MVP)
- Next.js 프로젝트 세팅 + shadcn/ui + Tremor
- 위저드 3단계 UI
- 비용 계산 엔진 (클라이언트사이드)
- 대시보드 UI (비용 요약, 분해 차트, 스케일링 곡선)
- 8개 시나리오 프리셋
- 인건비 토글
- URL 공유 기능
- i18n (한/영)

### Phase 2: 실제 배포 기능
- AWS 계정 연결 (IAM Role)
- CDK 인프라 스택 (AgentCore, EKS, ECS, EC2)
- 공통 테스트 에이전트 코드
- 배포 오케스트레이션 (Step Functions)
- 트래픽 생성기
- 실시간 메트릭 수집 + WebSocket
- 안전장치 (비용 상한, 자동 정리)

### Phase 3: 리포트 & 고도화
- PDF 리포트 생성
- 시뮬레이션 vs 실제 오차율 분석
- AWS Pricing API 연동 (실시간 가격 조회)
- 추가 시나리오 프리셋
