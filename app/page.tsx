import { AutomationWorkspace } from "@/components/automation/automation-workspace";

export default function Page() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 pb-16 pt-20">
      <div className="relative mx-auto max-w-6xl px-6">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-lime/30 blur-[120px]" />
        <AutomationWorkspace />
      </div>
    </main>
  );
}
