# Todo App — Docker & CI/CD Knowledge Transfer (KT)

A minimal, production-structured Todo application built to demonstrate **Docker**, **Docker Compose**, **Continuous Integration (GitHub Actions + GHCR)**, and **Continuous Deployment (Watchtower)** end-to-end in a live KT session.

---

## Architecture Overview

```mermaid
flowchart LR
    Dev["Developer (git push / PR)"] --> GH["GitHub Repo (aryansrivastav74/todo)"]
    GH --> CI1["CI Job 1: ESLint + Jest API Tests"]
    CI1 -->|Pass| CI2["CI Job 2: Multi-stage Docker Build + /health Smoke Test"]
    CI2 -->|Push on main| GHCR["GHCR (ghcr.io/aryansrivastav74/todo:latest & sha-*)"]
    GHCR -->|Poll every 30s| WT["Watchtower (CD)"]
    WT -->|Auto-redeploy| App["todo-app Container (non-root appuser)"]
    App <-->|todo-net bridge| DB["PostgreSQL 16 (todo-db)"]
    DB --- Vol[("Named Volume: pgdata")]
```

---

## Project Structure

```text
.
├── .github/workflows/ci.yml  # Phase 5: CI (lint, test, build, smoke test, push to GHCR)
├── Dockerfile                # Phase 2 & 4: Multi-stage build, non-root user, HEALTHCHECK
├── docker-compose.yml        # Phase 3: Local build + PostgreSQL + named volume + bridge network
├── docker-compose.prod.yml   # Phase 6: Pull from GHCR + Watchtower auto-CD
├── scripts/smoke-test.sh     # Phase 6: Post-deploy API & health smoke test
├── src/
│   ├── app.js                # Express REST API (/health, /api/todos)
│   ├── server.js             # Entrypoint with graceful SIGTERM/SIGINT shutdown
│   ├── db/                   # PostgreSQL store + in-memory fallback for tests
│   └── public/               # Single-page Todo frontend UI
└── tests/todos.test.js       # Jest + Supertest API test suite
```

---

## Quick Start

### 1. Run Locally (Without Docker)
```bash
npm install
npm run lint
npm test
npm start          # Runs on http://localhost:3000 with in-memory storage
```

### 2. Run Multi-Container Stack Locally (Docker Compose)
```bash
cp .env.example .env
docker compose up -d --build
./scripts/smoke-test.sh
```
Open **http://localhost:3000** — the badge shows `Healthy (postgres · dev)`.

### 3. Run the CD Stack (GHCR + Watchtower)
After your first successful push to `main` (which publishes `ghcr.io/aryansrivastav74/todo:latest`):

> **One-time GHCR visibility step:**
> Open **GitHub → Profile → Packages → `todo` → Package settings → Change visibility → Public** (easiest for KT demos).
> If you keep the package **private**, run `echo <PAT_WITH_READ_PACKAGES> | docker login ghcr.io -u aryansrivastav74 --password-stdin` and uncomment the `~/.docker/config.json` mount in `docker-compose.prod.yml`.

Then start the Watchtower CD stack:
```bash
docker compose -f docker-compose.prod.yml up -d
docker logs -f todo-watchtower
```

---

## Live KT Demo Script

### Demo 1 — Docker Basics & Volume Persistence (Phases 2–3)
1. Start the local stack: `docker compose up -d --build`
2. Open **http://localhost:3000** and add 2 todos.
3. Destroy and recreate the containers (keeping the named volume):
   ```bash
   docker compose down
   docker compose up -d
   ```
4. Refresh the browser — both todos are still there because PostgreSQL data lives in the named volume `pgdata`.

### Demo 2 — Production Dockerfile Best Practices (Phase 4)
Show how `Dockerfile` improves security, size, and build speed:
- **Layer caching:** `package*.json` is copied before `src/` so `npm ci` is cached across code edits; `APP_VERSION` sits after `COPY` so new commit SHAs don't bust earlier layers.
- **Multi-stage build:** Stage 1 (`deps`) installs production-only dependencies (`--omit=dev`); Stage 2 (`runner`) copies only `node_modules` and `src/` — no `jest`, `eslint`, or `supertest` in the final image.
- **Non-root security:**
  ```bash
  docker exec todo-app whoami   # Outputs: appuser (not root)
  ```
- **Container healthcheck:**
  ```bash
  docker ps                     # STATUS column shows (healthy)
  ```

### Demo 3 — CI Quality Gate Blocking a Bad PR (Phase 5)
1. Create a feature branch: `git checkout -b demo/broken-test`
2. Break a validation check or test (or introduce an unused variable for ESLint), commit, and open a PR to `main`.
3. Show GitHub Actions failing in **Lint & Unit Tests** — notice **Build, Smoke Test & Push Image** is skipped automatically.
4. Fix the issue, push to the PR branch, and watch CI turn green (including the live container `/health` smoke test).

### Demo 4 — End-to-End CI/CD Auto-Deployment (Phase 6)
1. Keep the Watchtower stack running (`docker compose -f docker-compose.prod.yml up -d`) and open **http://localhost:3000**.
2. Notice the current commit SHA in the top-right badge (`Healthy (postgres · <old-sha>)`).
3. Make a visible UI change (e.g., change `<h1>Todo App</h1>` to `<h1>Todo App v2</h1>` in `src/public/index.html`), commit, and push to `main`:
   ```bash
   git add src/public/index.html
   git commit -m "feat: update title for live CD demo"
   git push origin main
   ```
4. Watch **GitHub Actions** run: `Lint & Test` → `Build & Smoke Test` → `Push to GHCR`.
5. Within 30 seconds, Watchtower detects the new digest, pulls `ghcr.io/aryansrivastav74/todo:latest`, recreates `todo-app`, and cleans up the old image.
6. Refresh **http://localhost:3000** — the title and commit SHA badge update automatically with zero manual server commands!
7. Run `./scripts/smoke-test.sh` to verify the live deployment.

### Demo 5 — Instant Rollback Using Immutable SHA Tags
Every push to `main` tags the image with both `latest` and `sha-<commit>` (e.g., `sha-98677a8`).
To roll back to a previous known-good release without touching Git:
```bash
IMAGE_TAG=sha-<previous-commit-sha> docker compose -f docker-compose.prod.yml up -d --no-deps app
./scripts/smoke-test.sh
```
*(Stop Watchtower during a pinned rollback with `docker stop todo-watchtower` so it doesn't immediately roll forward to `latest`.)*

---

## Docker & Compose Command Cheat Sheet

| Purpose | Command |
| :--- | :--- |
| Build & start stack in background | `docker compose up -d --build` |
| View running containers & health | `docker compose ps` |
| Stream container logs | `docker compose logs -f app` |
| Open a shell inside app container | `docker exec -it todo-app sh` |
| Check running container user | `docker exec todo-app whoami` |
| Inspect image sizes | `docker images todo-app` |
| Stop containers (keep DB data) | `docker compose down` |
| Stop containers & wipe DB volume | `docker compose down -v` |
| Remove unused images/cache | `docker system prune` |
| Run post-deploy smoke test | `./scripts/smoke-test.sh` |

