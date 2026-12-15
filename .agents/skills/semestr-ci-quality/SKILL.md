---
name: semestr-ci-quality
description: >-
  Use this skill when updating GitHub Actions CI/CD workflows, preparing Jira
  traceable branches/commits/PRs, running JaCoCo/SonarQube quality checks,
  configuring OWASP security scans, adding Playwright functional or JMeter
  performance suites, or verifying the backend Docker image.
---

# Semestr CI/CD, Quality & Jira Workflow

Use this runbook when working on CI/CD pipelines, quality gates, security checks, container builds, or Jira traceability.

## 1. Jira Traceability Conventions

- **Project & board reference:** See `AGENTS.md` (`SMTR`, `board_id: "103"`, issue type IDs, custom fields, labels, and Sprint/Epic index) — do not re-discover Jira metadata via MCP.
- **Branch naming:** `<type>/<JIRA-KEY>-<short-kebab-summary>` (e.g., `feat/SMTR-30-activity-crud`, `fix/SMTR-32-utc-allday`).
- **Commit messages:** Conventional Commits with Jira key: `feat(activity): add quick capture endpoint [SMTR-34]`.
- **PR description:** Link the Jira issue, list covered requirement IDs (`ACT-01`, `RN-04`, `CA-01`), and attach verification evidence.

## 2. CI/CD Pipeline Stages (`.github/workflows/backend-ci.yml`)

Stages execute in order and can be enabled progressively via GitHub **Repository Variables** and **Secrets**:

| Stage | Trigger / Variable | Required Secrets | Artifact / Gate |
|---|---|---|---|
| 1. Build, Tests & JaCoCo | Always active | None | JUnit 5, `ModularityTests`, `HexagonalArchitectureTests`, Testcontainers PG 18, `target/site/jacoco/jacoco.xml` |
| 2. SonarQube | `SONAR_ENABLED=true` (+ shared `SONAR_ORGANIZATION`) | `SONAR_TOKEN` (`SONAR_HOST_URL` optional, defaults to SonarQube Cloud) | Maven `sonar-maven-plugin` (`sonar.projectKey` in `backend/pom.xml`) + Quality Gate + coverage >= 80% (`RNF-14`) |
| 3. OWASP SCA | `OWASP_ENABLED=true` | `NVD_API_KEY` (recommended) | Fails on CVSS >= 7; uploads HTML report |
| 4. Docker Build (& Push) | Always builds; push on `main` if `DOCKER_PUSH_ENABLED=true` | `GITHUB_TOKEN` (automatic for GHCR) | Multi-stage non-root image (`backend/Dockerfile`) |
| 5. Playwright (Functional E2E) | `PLAYWRIGHT_ENABLED=true` | Staging/test URL if remote | Multi-browser suite (Chromium/Firefox/WebKit) in `qa/playwright/` |
| 6. JMeter (Performance) | `JMETER_ENABLED=true` | Target URL if remote | CLI run in `qa/jmeter/`; p95 latency < 500 ms (`RNF-07`) |
| 7. Deploy & OWASP ZAP | `DEPLOY_ENABLED=true` (`main`) | Provider-specific secrets | Deploys GHCR image once hosting is selected |

## 3. Local Verification Commands

```bash
# Run full test suite + JaCoCo XML/HTML report
./backend/mvnw -f backend/pom.xml verify

# Verify backend multi-stage Docker build locally
docker build -t semestr-backend:local backend/
```

## 4. Checklist Before Opening a PR

- [ ] `./backend/mvnw -f backend/pom.xml verify` passes and generates `backend/target/site/jacoco/jacoco.xml`.
- [ ] No new SonarQube blockers/critical smells, hardcoded secrets, or unvalidated inputs.
- [ ] `backend/Dockerfile` builds cleanly when dependencies or packaging change.
- [ ] Branch, commits, and PR reference the corresponding Jira ticket key.
