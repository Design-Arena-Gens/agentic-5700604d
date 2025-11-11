"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import type {
  Automation,
  AutomationStep,
  AutomationStepType,
  SimulationPayload
} from "@/types/automation";
import { defaultAutomation } from "@/data/presets";
import { StepBadge } from "./step-badge";

interface DecisionBranch {
  label: string;
  condition: string;
  routeTo: string;
}

type VoiceProfile = SimulationPayload["customerProfile"];

const stepPalette: Record<AutomationStepType, string> = {
  "voice-prompt": "from-blue-500/30 to-blue-400/10 border-blue-400/20",
  decision: "from-amber-500/30 to-amber-400/10 border-amber-300/20",
  database: "from-emerald-500/30 to-emerald-400/10 border-emerald-300/20",
  webhook: "from-violet-500/30 to-violet-400/10 border-violet-300/20",
  handoff: "from-rose-500/30 to-rose-400/10 border-rose-300/20",
  "follow-up": "from-lime-500/30 to-lime-400/10 border-lime-300/20"
};

const stepLibrary: AutomationStep[] = [
  {
    id: "template-voice-prompt",
    title: "Voice Prompt + Listen",
    type: "voice-prompt",
    goal: "Collect contextual information with adaptive script.",
    config: {
      script: "Hi! Thanks for calling. How can I best help out today?",
      voice: "sol",
      followUps: [
        "What made you reach out now?",
        "Do you already use a similar solution?"
      ]
    }
  },
  {
    id: "template-decision",
    title: "Sentiment Split",
    type: "decision",
    goal: "Route based on positive vs negative sentiment.",
    config: {
      branching: [
        { label: "Positive", condition: "sentiment > 0.5", routeTo: "" },
        { label: "Neutral", condition: "-0.5 < sentiment <= 0.5", routeTo: "" },
        { label: "Negative", condition: "sentiment <= -0.5", routeTo: "" }
      ]
    }
  },
  {
    id: "template-webhook",
    title: "Webhook Notify",
    type: "webhook",
    goal: "Send conversation payload to external system.",
    config: {
      endpoint: "https://api.your-crm.com/voice-hooks",
      method: "POST",
      payloadShape: ["caller", "transcript", "intent", "score"]
    }
  },
  {
    id: "template-followup",
    title: "Omni Follow-up",
    type: "follow-up",
    goal: "Summarize call and send multi-channel follow-up.",
    config: {
      channels: ["email", "sms"],
      template:
        "Thanks again for your time {{contact.name}}. Summary: {{call.summary}}. Next steps: {{call.next_steps}}."
    }
  }
];

const defaultProfile: VoiceProfile = {
  name: "Taylor Morgan",
  company: "Lumen & Co",
  priority: "vip",
  notes:
    "Recently filled out the quote form. Interested in fast installation and financing options."
};

export function AutomationWorkspace() {
  const [automation, setAutomation] = useState<Automation>(defaultAutomation);
  const [selectedStepId, setSelectedStepId] = useState<string>(
    defaultAutomation.steps[0]?.id ?? ""
  );
  const [profile, setProfile] = useState<VoiceProfile>(defaultProfile);
  const [simulationResult, setSimulationResult] = useState<string>("");
  const [isSimulating, setIsSimulating] = useState(false);

  const selectedStep = useMemo(
    () => automation.steps.find((step) => step.id === selectedStepId),
    [automation.steps, selectedStepId]
  );

  const availableStepTypes = useMemo(() => {
    const currentTypes = new Set(automation.steps.map((step) => step.type));
    return stepLibrary.filter((step) => !currentTypes.has(step.type));
  }, [automation.steps]);

  function upsertStep(nextStep: AutomationStep) {
    setAutomation((current) => {
      const exists = current.steps.some((step) => step.id === nextStep.id);
      const steps = exists
        ? current.steps.map((step) => (step.id === nextStep.id ? nextStep : step))
        : [...current.steps, nextStep];
      return {
        ...current,
        steps
      };
    });
  }

  function duplicateStep(step: AutomationStep) {
    const timestamp = Date.now();
    const duplicated: AutomationStep = {
      ...step,
      id: `${step.id}-copy-${timestamp}`,
      title: `${step.title} (Copy)`
    };
    setAutomation((current) => ({
      ...current,
      steps: current.steps.concat(duplicated)
    }));
    setSelectedStepId(duplicated.id);
  }

  function removeStep(stepId: string) {
    setAutomation((current) => {
      const nextSteps = current.steps.filter((step) => step.id !== stepId);
      const nextConnections = current.connections
        .filter((connection) => connection.from !== stepId && connection.to !== stepId)
        .map((connection, index) => ({
          ...connection,
          id: `edge-${index + 1}`
        }));
      setSelectedStepId((currentId) =>
        currentId === stepId ? nextSteps[0]?.id ?? "" : currentId
      );
      return {
        ...current,
        steps: nextSteps,
        connections: nextConnections
      };
    });
  }

  function addConnection(from: string, to: string) {
    if (!from || !to || from === to) return;
    setAutomation((current) => {
      const alreadyExists = current.connections.some(
        (edge) => edge.from === from && edge.to === to
      );
      if (alreadyExists) return current;
      return {
        ...current,
        connections: [
          ...current.connections,
          {
            id: `edge-${current.connections.length + 1}`,
            from,
            to
          }
        ]
      };
    });
  }

  async function simulate() {
    setIsSimulating(true);
    setSimulationResult("");
    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        body: JSON.stringify({ automation, customerProfile: profile }),
        headers: {
          "Content-Type": "application/json"
        }
      });
      if (!response.ok) {
        throw new Error("Simulation failed");
      }
      const payload = await response.json();
      setSimulationResult(payload.summary ?? "Simulation ready.");
    } catch (error) {
      setSimulationResult(
        error instanceof Error ? error.message : "Unknown simulation error."
      );
    } finally {
      setIsSimulating(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <HeroHeader
        automation={automation}
        onAutomationChange={setAutomation}
        selectedStep={selectedStep}
      />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[2fr_1fr]">
        <section className="flex flex-col gap-6">
          <div className="rounded-3xl border border-white/5 bg-white/[0.02] p-6 shadow-glow backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-lime">
                  Call Graph
                </p>
                <h2 className="text-2xl font-semibold text-white">Voice Flow Map</h2>
              </div>
              <ConnectionComposer
                steps={automation.steps}
                onConnect={addConnection}
              />
            </div>
            <ConnectionsList connections={automation.connections} steps={automation.steps} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {automation.steps.map((step) => (
              <motion.article
                key={step.id}
                layoutId={step.id}
                className={clsx(
                  "group cursor-pointer rounded-3xl border bg-gradient-to-r p-5 transition-all",
                  stepPalette[step.type],
                  selectedStepId === step.id
                    ? "ring-2 ring-lime/70 ring-offset-2 ring-offset-slate-950"
                    : "hover:border-white/40 hover:shadow-glow"
                )}
                onClick={() => setSelectedStepId(step.id)}
              >
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <StepBadge type={step.type} />
                    <h3 className="mt-2 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="text-sm text-slate-200/80">{step.goal}</p>
                  </div>
                  <button
                    className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-lime hover:text-slate-900"
                    onClick={(event) => {
                      event.stopPropagation();
                      duplicateStep(step);
                    }}
                    type="button"
                  >
                    Duplicate
                  </button>
                </header>
                <div className="mt-4 space-y-2 text-sm text-slate-100/80">
                  {Object.entries(step.config).map(([key, value]) => (
                    <p key={key}>
                      <span className="font-semibold uppercase text-white/70">{key}:</span>{" "}
                      {renderValue(value)}
                    </p>
                  ))}
                </div>
                <footer className="mt-5 flex justify-end">
                  <button
                    className="text-xs font-semibold uppercase tracking-wide text-rose-300 transition hover:text-rose-200"
                    onClick={(event) => {
                      event.stopPropagation();
                      removeStep(step.id);
                    }}
                    type="button"
                  >
                    Remove
                  </button>
                </footer>
              </motion.article>
            ))}
          </div>
          <TemplateRail
            palette={stepPalette}
            onInsert={(template) => {
              const stamp = Date.now();
              const newStep: AutomationStep = {
                ...template,
                id: `${template.type}-${stamp}`
              };
              upsertStep(newStep);
              setSelectedStepId(newStep.id);
            }}
            templates={availableStepTypes}
          />
        </section>
        <aside className="flex flex-col gap-6">
          <AnimatePresence mode="wait">
            {selectedStep && (
              <StepEditor
                key={selectedStep.id}
                palette={stepPalette[selectedStep.type]}
                step={selectedStep}
                onChange={upsertStep}
              />
            )}
          </AnimatePresence>
          <GuardrailsPanel
            guardrails={automation.guardrails}
            onUpdate={(next) =>
              setAutomation((current) => ({
                ...current,
                guardrails: next
              }))
            }
          />
          <ProfilePanel profile={profile} onChange={setProfile} />
          <SimulatorPanel
            isLoading={isSimulating}
            onSimulate={simulate}
            result={simulationResult}
          />
        </aside>
      </div>
    </div>
  );
}

interface HeroHeaderProps {
  automation: Automation;
  selectedStep?: AutomationStep;
  onAutomationChange: (automation: Automation) => void;
}

function HeroHeader({ automation, onAutomationChange, selectedStep }: HeroHeaderProps) {
  return (
    <header className="rounded-3xl border border-white/5 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-8 shadow-glow backdrop-blur">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-semibold uppercase tracking-widest text-lime/80">
            Voice Automation Blueprint
          </p>
          <h1 className="text-4xl font-semibold text-white md:text-5xl">
            {automation.name}
          </h1>
          <p className="text-lg text-slate-100/80">{automation.description}</p>
        </div>
        <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-sm text-slate-100/90 shadow-inner">
          <p className="font-semibold uppercase tracking-widest text-white/60">
            Conversation Temperature
          </p>
          <input
            aria-label="Conversation temperature"
            className="w-48 accent-lime"
            max={1}
            min={0}
            onChange={(event) =>
              onAutomationChange({ ...automation, temperature: Number(event.target.value) })
            }
            step={0.1}
            type="range"
            value={automation.temperature}
          />
          <p>
            {automation.temperature.toFixed(1)} —{" "}
            {automation.temperature < 0.4
              ? "Precise tone"
              : automation.temperature > 0.7
              ? "Creative tone"
              : "Balanced tone"}
          </p>
          {selectedStep && (
            <p>
              Focused Step: <span className="font-semibold">{selectedStep.title}</span>
            </p>
          )}
        </div>
      </div>
      <textarea
        className="mt-6 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-base text-white outline-none ring-lime/60 focus:ring"
        rows={3}
        value={automation.objective}
        onChange={(event) =>
          onAutomationChange({ ...automation, objective: event.target.value })
        }
      />
    </header>
  );
}

interface StepEditorProps {
  step: AutomationStep;
  onChange: (step: AutomationStep) => void;
  palette: string;
}

function StepEditor({ step, onChange, palette }: StepEditorProps) {
  const [draft, setDraft] = useState(step);

  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-3xl border bg-gradient-to-r p-5 shadow-lg backdrop-blur",
        palette
      )}
      exit={{ opacity: 0, y: 20 }}
      initial={{ opacity: 0, y: 12 }}
      layout
    >
      <header className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-widest text-white/60">
          Step Composer
        </p>
        <h2 className="text-2xl font-semibold text-white">{step.title}</h2>
        <p className="text-sm text-white/70">{step.goal}</p>
      </header>
      <div className="mt-4 space-y-4 text-sm text-white/90">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Title</span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={draft.title}
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Goal</span>
          <textarea
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            rows={3}
            value={draft.goal}
            onChange={(event) =>
              setDraft((current) => ({ ...current, goal: event.target.value }))
            }
          />
        </label>
        <ConfigEditor draft={draft} setDraft={setDraft} />
      </div>
      <footer className="mt-6 flex justify-end gap-3">
        <button
          className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white/80 transition hover:bg-white/10"
          onClick={() => setDraft(step)}
          type="button"
        >
          Reset
        </button>
        <button
          className="rounded-xl bg-lime px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-950 transition hover:bg-lime/90"
          onClick={() => onChange(draft)}
          type="button"
        >
          Save Step
        </button>
      </footer>
    </motion.section>
  );
}

interface ConfigEditorProps {
  draft: AutomationStep;
  setDraft: (step: AutomationStep) => void;
}

function ConfigEditor({ draft, setDraft }: ConfigEditorProps) {
  const entries = Object.entries(draft.config);

  if (draft.type === "voice-prompt") {
    return (
      <div className="space-y-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Script</span>
          <textarea
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            rows={4}
            value={(draft.config.script as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, script: event.target.value }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Voice</span>
          <select
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={(draft.config.voice as string) ?? "sol"}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, voice: event.target.value }
              })
            }
          >
            <option value="sol">Sol (Warm)</option>
            <option value="nova">Nova (Energetic)</option>
            <option value="atlas">Atlas (Assured)</option>
            <option value="orion">Orion (Concierge)</option>
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Listen Timeout (sec)
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            type="number"
            value={(draft.config.listenTimeout as number) ?? 4}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, listenTimeout: Number(event.target.value) }
              })
            }
          />
        </label>
      </div>
    );
  }

  if (draft.type === "decision") {
    const branching = toDecisionBranches(draft.config.branching);
    return (
      <div className="space-y-4">
        {branching.map((branch, index) => (
          <div
            key={index}
            className="rounded-2xl border border-white/20 bg-slate-900/60 p-3 text-sm"
          >
            <label className="flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wide text-white/60">Label</span>
              <input
                className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
                value={branch.label}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    config: {
                      ...draft.config,
                      branching: branching.map((b, bIndex) =>
                        bIndex === index ? { ...b, label: event.target.value } : b
                      )
                    }
                  })
                }
              />
            </label>
            <label className="mt-2 flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wide text-white/60">Condition</span>
              <input
                className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
                value={branch.condition}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    config: {
                      ...draft.config,
                      branching: branching.map((b, bIndex) =>
                        bIndex === index ? { ...b, condition: event.target.value } : b
                      )
                    }
                  })
                }
              />
            </label>
            <label className="mt-2 flex flex-col gap-1">
              <span className="text-xs uppercase tracking-wide text-white/60">Route To</span>
              <input
                className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
                value={branch.routeTo}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    config: {
                      ...draft.config,
                      branching: branching.map((b, bIndex) =>
                        bIndex === index ? { ...b, routeTo: event.target.value } : b
                      )
                    }
                  })
                }
              />
            </label>
          </div>
        ))}
        <button
          className="w-full rounded-xl border border-dashed border-white/30 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-white/70 transition hover:border-lime/60 hover:text-lime"
          onClick={() =>
            setDraft({
              ...draft,
              config: {
                ...draft.config,
                branching: [
                  ...branching,
                  { label: "New branch", condition: "intent == ?", routeTo: "" }
                ]
              }
            })
          }
          type="button"
        >
          Add Branch
        </button>
      </div>
    );
  }

  if (draft.type === "webhook") {
    return (
      <div className="space-y-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Endpoint URL
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={(draft.config.endpoint as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, endpoint: event.target.value }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Method</span>
          <select
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={(draft.config.method as string) ?? "POST"}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, method: event.target.value }
              })
            }
          >
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Payload Shape (comma separated)
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={((draft.config.payloadShape as string[]) ?? []).join(", ")}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: {
                  ...draft.config,
                  payloadShape: event.target.value
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                }
              })
            }
          />
        </label>
      </div>
    );
  }

  if (draft.type === "database") {
    return (
      <div className="space-y-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">Integration</span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={(draft.config.integration as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, integration: event.target.value }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Confirmation Message
          </span>
          <textarea
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            rows={3}
            value={(draft.config.confirmationMessage as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: {
                  ...draft.config,
                  confirmationMessage: event.target.value
                }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Capture Fields
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={((draft.config.captureFields as string[]) ?? []).join(", ")}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: {
                  ...draft.config,
                  captureFields: event.target.value
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                }
              })
            }
          />
        </label>
      </div>
    );
  }

  if (draft.type === "handoff") {
    return (
      <div className="space-y-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Escalation Team
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={(draft.config.escalationTeam as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, escalationTeam: event.target.value }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Whisper Note
          </span>
          <textarea
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            rows={3}
            value={(draft.config.whisperNote as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, whisperNote: event.target.value }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Warm Transfer
          </span>
          <select
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={String(draft.config.warmTransfer ?? true)}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, warmTransfer: event.target.value === "true" }
              })
            }
          >
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </label>
      </div>
    );
  }

  if (draft.type === "follow-up") {
    return (
      <div className="space-y-4">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Channels (comma separated)
          </span>
          <input
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={((draft.config.channels as string[]) ?? []).join(", ")}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: {
                  ...draft.config,
                  channels: event.target.value
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                }
              })
            }
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/70">
            Template
          </span>
          <textarea
            className="rounded-xl border border-white/20 bg-slate-900/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            rows={4}
            value={(draft.config.template as string) ?? ""}
            onChange={(event) =>
              setDraft({
                ...draft,
                config: { ...draft.config, template: event.target.value }
              })
            }
          />
        </label>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs text-white/70">
      {entries.map(([key, value]) => (
        <div key={key}>
          <p className="uppercase tracking-wide">{key}</p>
          <p className="text-white/90">{renderValue(value)}</p>
        </div>
      ))}
    </div>
  );
}

interface TemplateRailProps {
  templates: AutomationStep[];
  palette: Record<AutomationStepType, string>;
  onInsert: (template: AutomationStep) => void;
}

function TemplateRail({ templates, palette, onInsert }: TemplateRailProps) {
  return (
    <div className="rounded-3xl border border-dashed border-white/15 bg-slate-900/40 p-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-white/60">
            Expansion Library
          </p>
          <h3 className="text-xl font-semibold text-white">Add Automation Step</h3>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {templates.map((template) => (
          <div
            key={template.id}
            className={clsx(
              "rounded-2xl border border-white/10 bg-gradient-to-r p-4 text-sm shadow-sm transition hover:-translate-y-1 hover:shadow-glow",
              palette[template.type]
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <StepBadge type={template.type} />
                <h4 className="mt-2 text-base font-semibold text-white">{template.title}</h4>
                <p className="text-slate-100/80">{template.goal}</p>
              </div>
              <button
                className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-lime hover:text-slate-900"
                onClick={() => onInsert(template)}
                type="button"
              >
                Insert
              </button>
            </div>
          </div>
        ))}
        {templates.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-6 text-sm text-white/60">
            All step archetypes are already in use. Duplicate an existing step to customise.
          </div>
        )}
      </div>
    </div>
  );
}

interface ConnectionComposerProps {
  steps: AutomationStep[];
  onConnect: (from: string, to: string) => void;
}

function ConnectionComposer({ steps, onConnect }: ConnectionComposerProps) {
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  return (
    <form
      className="flex flex-wrap items-center gap-3 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onConnect(from, to);
        setFrom("");
        setTo("");
      }}
    >
      <select
        className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
        value={from}
        onChange={(event) => setFrom(event.target.value)}
      >
        <option hidden value="">
          From step
        </option>
        {steps.map((step) => (
          <option key={step.id} value={step.id}>
            {step.title}
          </option>
        ))}
      </select>
      <span className="text-white/60">→</span>
      <select
        className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
        value={to}
        onChange={(event) => setTo(event.target.value)}
      >
        <option hidden value="">
          To step
        </option>
        {steps.map((step) => (
          <option key={step.id} value={step.id}>
            {step.title}
          </option>
        ))}
      </select>
      <button
        className="rounded-xl bg-lime px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-950 transition hover:bg-lime/90"
        type="submit"
      >
        Connect
      </button>
    </form>
  );
}

interface ConnectionsListProps {
  connections: Automation["connections"];
  steps: AutomationStep[];
}

function ConnectionsList({ connections, steps }: ConnectionsListProps) {
  if (connections.length === 0) {
    return (
      <p className="mt-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-white/70">
        No call routing configured yet. Connect steps to define handoffs and follow-ups.
      </p>
    );
  }

  return (
    <ul className="mt-4 space-y-3 text-sm text-white/80">
      {connections.map((edge) => {
        const from = steps.find((step) => step.id === edge.from);
        const to = steps.find((step) => step.id === edge.to);
        if (!from || !to) return null;
        return (
          <li
            key={edge.id}
            className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3"
          >
            <div>
              <p className="text-white/80">
                <span className="font-semibold">{from.title}</span>
                <span className="text-white/40"> → </span>
                <span className="font-semibold">{to.title}</span>
              </p>
              {edge.condition && (
                <p className="text-xs uppercase tracking-wide text-white/50">
                  Condition: {edge.condition}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface GuardrailsPanelProps {
  guardrails: string[];
  onUpdate: (guardrails: string[]) => void;
}

function GuardrailsPanel({ guardrails, onUpdate }: GuardrailsPanelProps) {
  const [draft, setDraft] = useState(guardrails);

  return (
    <section className="rounded-3xl border border-white/5 bg-slate-900/70 p-5 shadow-inner">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-white/60">Safety Guardrails</p>
        <h3 className="text-lg font-semibold text-white">Voice Policy</h3>
        <p className="text-sm text-white/60">
          Define what the agent can and cannot say during customer calls.
        </p>
      </header>
      <div className="mt-4 space-y-3">
        {draft.map((guardrail, index) => (
          <div key={index} className="flex items-start gap-2">
            <span className="mt-1 text-xs text-white/50">#{index + 1}</span>
            <textarea
              className="h-20 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none ring-lime/60 focus:ring"
              value={guardrail}
              onChange={(event) =>
                setDraft((current) =>
                  current.map((entry, entryIndex) =>
                    entryIndex === index ? event.target.value : entry
                  )
                )
              }
            />
          </div>
        ))}
        <button
          className="w-full rounded-xl border border-dashed border-white/30 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white/70 transition hover:border-lime/60 hover:text-lime"
          onClick={() => setDraft((current) => current.concat("New guardrail..."))}
          type="button"
        >
          Add Guardrail
        </button>
      </div>
      <button
        className="mt-4 w-full rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-lime hover:text-slate-900"
        onClick={() => onUpdate(draft.filter((entry) => entry.trim().length > 0))}
        type="button"
      >
        Save Guardrails
      </button>
    </section>
  );
}

interface ProfilePanelProps {
  profile: VoiceProfile;
  onChange: (profile: VoiceProfile) => void;
}

function ProfilePanel({ profile, onChange }: ProfilePanelProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-inner">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-white/60">Caller Persona</p>
        <h3 className="text-lg font-semibold text-white">Simulation Profile</h3>
      </header>
      <div className="mt-4 space-y-3 text-sm text-white">
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/60">Name</span>
          <input
            className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={profile.name}
            onChange={(event) => onChange({ ...profile, name: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/60">Company</span>
          <input
            className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={profile.company}
            onChange={(event) => onChange({ ...profile, company: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/60">Priority</span>
          <select
            className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={profile.priority}
            onChange={(event) =>
              onChange({ ...profile, priority: event.target.value as VoiceProfile["priority"] })
            }
          >
            <option value="standard">Standard</option>
            <option value="vip">VIP</option>
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-white/60">Notes</span>
          <textarea
            className="h-24 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-white outline-none ring-lime/60 focus:ring"
            value={profile.notes}
            onChange={(event) => onChange({ ...profile, notes: event.target.value })}
          />
        </label>
      </div>
    </section>
  );
}

interface SimulatorPanelProps {
  onSimulate: () => Promise<void>;
  result: string;
  isLoading: boolean;
}

function SimulatorPanel({ onSimulate, result, isLoading }: SimulatorPanelProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-inner">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-white/60">Playback Sandbox</p>
        <h3 className="text-lg font-semibold text-white">Conversation Simulator</h3>
        <p className="text-sm text-white/60">
          Generates a scripted interaction for your automation and persona.
        </p>
      </header>
      <button
        className="mt-4 w-full rounded-xl bg-lime px-4 py-3 text-sm font-semibold uppercase tracking-wide text-slate-950 transition hover:bg-lime/90 disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/40"
        disabled={isLoading}
        onClick={onSimulate}
        type="button"
      >
        {isLoading ? "Simulating..." : "Run Simulation"}
      </button>
      <div className="mt-4 h-40 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/80 p-4 text-sm text-white/80">
        {result ? (
          <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-lime/90">
            {result}
          </pre>
        ) : (
          <p className="text-white/50">
            Simulation transcript will appear here. Include actions, guardrails, and persona
            context for richer outputs.
          </p>
        )}
      </div>
    </section>
  );
}

function toDecisionBranches(value: unknown): DecisionBranch[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((branch) => {
      if (
        typeof branch !== "object" ||
        branch === null ||
        !("label" in branch) ||
        !("condition" in branch) ||
        !("routeTo" in branch)
      ) {
        return null;
      }
      const safe = branch as Partial<DecisionBranch>;
      return {
        label: typeof safe.label === "string" ? safe.label : "",
        condition: typeof safe.condition === "string" ? safe.condition : "",
        routeTo: typeof safe.routeTo === "string" ? safe.routeTo : ""
      };
    })
    .filter((branch): branch is DecisionBranch => branch !== null);
}

function renderValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => renderValue(item)).join(", ");
  }
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}
