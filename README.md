# Agentic Voice Automation Studio

Design and orchestrate AI voice automations for call-based agents. This project ships a Next.js app that lets you compose conversational flows, configure safety guardrails, and simulate scripted handoffs before deploying to production.

## ✨ Features

- Visual voice-flow map with configurable branching logic and data sync steps.
- Modular step library for prompts, decisions, handoffs, webhooks, and follow-ups.
- Guardrail composer to encode safety policies and escalation rules.
- Persona-driven simulator that generates a sample transcript via `/api/simulate`.
- Tailwind-powered, responsive UI optimised for Vercel deployments.

## 🛠️ Stack

- [Next.js 14](https://nextjs.org/) with the App Router
- [React 18](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/) for subtle interaction polish

## 🚀 Getting Started

```bash
npm install
npm run dev
# http://localhost:3000
```

### Quality Checks

```bash
npm run lint
npm run typecheck
npm run build
```

## 📁 Structure

```
app/
  api/simulate/route.ts   # deterministic simulator for mock conversations
  layout.tsx
  page.tsx
components/
  automation/             # orchestration workspace components
data/
  presets.ts              # seeded automation blueprint
types/
  automation.ts           # shared types for steps, flows, and simulation
```

## 🧭 Roadmap Ideas

- Hook into real-time transcription APIs to visualise live flows.
- Persist automations to a backend (Supabase, Firestore, etc.).
- Generate usable voice scripts from natural-language goals.
- Add audio preview widgets for each TTS voice selection.

## 📄 License

MIT © 2024 Autonomous Builder
