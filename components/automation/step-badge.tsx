import type { AutomationStepType } from "@/types/automation";
import clsx from "clsx";

const labels: Record<AutomationStepType, string> = {
  "voice-prompt": "Voice Prompt",
  decision: "Decision",
  database: "Data Sync",
  webhook: "Webhook",
  handoff: "Handoff",
  "follow-up": "Follow-up"
};

const dotColor: Record<AutomationStepType, string> = {
  "voice-prompt": "bg-blue-400",
  decision: "bg-amber-400",
  database: "bg-emerald-400",
  webhook: "bg-violet-400",
  handoff: "bg-rose-400",
  "follow-up": "bg-lime-400"
};

export function StepBadge({ type }: { type: AutomationStepType }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
      <span className={clsx("h-2 w-2 rounded-full", dotColor[type])} />
      {labels[type]}
    </span>
  );
}
