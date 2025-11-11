export type AutomationChannel = "inbound-call" | "outbound-call" | "in-app-voice";

export type AutomationStepType =
  | "voice-prompt"
  | "decision"
  | "database"
  | "webhook"
  | "handoff"
  | "follow-up";

export interface AutomationStep {
  id: string;
  title: string;
  type: AutomationStepType;
  goal: string;
  config: Record<string, unknown>;
}

export interface AutomationConnection {
  id: string;
  from: string;
  to: string;
  condition?: string;
}

export interface Automation {
  id: string;
  name: string;
  description: string;
  channel: AutomationChannel;
  objective: string;
  temperature: number;
  steps: AutomationStep[];
  connections: AutomationConnection[];
  guardrails: string[];
}

export interface SimulationPayload {
  automation: Automation;
  customerProfile: {
    name: string;
    company: string;
    priority: "standard" | "vip";
    notes: string;
  };
}
