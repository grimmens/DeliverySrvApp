# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Full-stack web application with an ASP.NET Core 9.0 backend and React 19 + Vite 8 frontend. Uses the ASP.NET Core SPA proxy pattern — running the backend automatically starts the React dev server.

Authentication is handled via ASP.NET Core Identity with cookie-based auth, role-based authorization, and a granular permission system.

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

### Full Solution
```bash
dotnet build DeliverySrvApp.slnx    # build all projects
dotnet test DeliverySrvApp.IntegrationTests --verbosity normal   # run integration tests
```

### Build Chain
API server build → OpenAPI document generation (`swagger/DeliverySrvApp.Server.json`) → Kiota client generation (`Generated/`) → Integration tests compile against generated client.

## Architecture

- **Backend** (`DeliverySrvApp.Server/`): ASP.NET Core with MVC controllers, ASP.NET Core Identity for auth, OpenAPI support. Static assets served via `MapStaticAssets()` with SPA fallback to `index.html`.
- **Frontend** (`deliverysrvapp.client/`): React SPA using functional components with hooks. Vite proxies API requests to the backend during development. `@` import alias maps to `src/`.
- **API Client** (`DeliverySrvApp.ApiClient/`): Auto-generated Kiota HTTP client from the OpenAPI spec. Build-time generation via MSBuild targets — swagger JSON is produced by the Server project and Kiota generates typed C# client code.
- **Integration Tests** (`DeliverySrvApp.IntegrationTests/`): xUnit tests using `WebApplicationFactory` with in-memory SQLite. Tests cover all CRUD endpoints, auth flows, and a 186-case authorization matrix. Run with `dotnet test DeliverySrvApp.IntegrationTests`.

## Ports

- Backend HTTPS: `https://localhost:7141`
- Backend HTTP: `http://localhost:5082`
- Frontend dev server: `https://localhost:51872`

## Solution File

Uses the newer `.slnx` solution format (`DeliverySrvApp.slnx`).
