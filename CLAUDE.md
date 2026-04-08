# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Full-stack web application with an ASP.NET Core 9.0 backend and React 19 + Vite 8 frontend. Uses the ASP.NET Core SPA proxy pattern — running the backend automatically starts the React dev server.

Authentication is handled via Microsoft Identity Web (Azure AD) with JWT Bearer tokens and scope-based authorization (`access_as_user`).

## Build & Run Commands

### Backend
```bash
dotnet build DeliverySrvApp.Server/DeliverySrvApp.Server.csproj
dotnet run --project DeliverySrvApp.Server/DeliverySrvApp.Server.csproj
```

### Frontend
```bash
cd deliverysrvapp.client
npm install
npm run dev      # dev server with HMR
npm run build    # production build
npm run lint     # ESLint
```

### Combined Development
Running the backend via `dotnet run` automatically launches the React dev server (`npm run dev`) through SPA proxy configuration.

## Architecture

- **Backend** (`DeliverySrvApp.Server/`): ASP.NET Core with MVC controllers, Microsoft Identity Web for Azure AD auth, OpenAPI support. Static assets served via `MapStaticAssets()` with SPA fallback to `index.html`.
- **Frontend** (`deliverysrvapp.client/`): React SPA using functional components with hooks. Vite proxies API requests to the backend during development. `@` import alias maps to `src/`.

## Ports

- Backend HTTPS: `https://localhost:7141`
- Backend HTTP: `http://localhost:5082`
- Frontend dev server: `https://localhost:51872`

## Solution File

Uses the newer `.slnx` solution format (`DeliverySrvApp.slnx`).


<!-- ORCHESTRATOR-HISTORY-HINT-START -->
## Plan History
This project has execution history from the orchestrator.
Read the file `.orchestrator-history.json` in this directory for full plan history.
It contains previous plan snapshots with step results that may help you understand context.
Do NOT commit `.orchestrator-history.json` — it is a temporary file.
<!-- ORCHESTRATOR-HISTORY-HINT-END -->
