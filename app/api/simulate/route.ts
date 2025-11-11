import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { SimulationPayload } from "@/types/automation";

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as SimulationPayload;
    const { automation, customerProfile } = payload;

    if (!automation || !customerProfile) {
      return NextResponse.json(
        { error: "Automation and customer profile are required." },
        { status: 400 }
      );
    }

    const lines: string[] = [];
    lines.push(`Agent (Temperature ${automation.temperature.toFixed(1)}): Initiating call.`);
    lines.push(
      `Agent: ${
        automation.steps.find((step) => step.type === "voice-prompt")?.config.script ??
        "Hello! Thanks for reaching out."
      }`
    );
    lines.push(
      `Caller (${customerProfile.priority.toUpperCase()}): ${
        customerProfile.notes.split(".")[0] ?? "I'm interested in learning more."
      }.`
    );

    for (const step of automation.steps) {
      lines.push(`\n[Step → ${step.title}]`);
      switch (step.type) {
        case "decision": {
          const branches = (step.config.branching as { label: string; condition: string }[]) ?? [];
          const branch = branches[0];
          lines.push(
            `Agent: Evaluating intent (${branch?.label ?? "default"}) based on condition "${
              branch?.condition ?? "N/A"
            }".`
          );
          break;
        }
        case "database": {
          lines.push(
            `Agent: Syncing with ${step.config.integration} to reserve slot.`
          );
          lines.push(
            `Agent: ${step.config.confirmationMessage ?? "Let's get you scheduled."}`
          );
          break;
        }
        case "handoff": {
          lines.push(
            `Agent: Preparing warm transfer to ${(step.config.escalationTeam as string) ?? "live agent"}`
          );
          lines.push(
            `Whisper Note: ${(step.config.whisperNote as string) ?? "Provide context to teammate."}`
          );
          break;
        }
        case "webhook": {
          lines.push(
            `Agent: Triggering webhook to ${(step.config.endpoint as string) ?? "configured endpoint"}`
          );
          break;
        }
        case "follow-up": {
          const channels = ((step.config.channels as string[]) ?? ["email"]).join(", ");
          lines.push(`Agent: Sending follow-up via ${channels}.`);
          lines.push(`Template: ${(step.config.template as string) ?? "Thank you!"}`);
          break;
        }
        case "voice-prompt": {
          if ((step.config.script as string)?.length) {
            lines.push(`Agent: ${(step.config.script as string) ?? ""}`);
          }
          break;
        }
        default:
          break;
      }
    }

    lines.push("\nGuardrails Applied:");
    automation.guardrails.forEach((rule, index) => {
      lines.push(` - (${index + 1}) ${rule}`);
    });

    lines.push(
      `\nSummary: ${customerProfile.name} from ${customerProfile.company} routed through ${automation.steps.length} steps.`
    );

    return NextResponse.json({ summary: lines.join("\n") });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unexpected simulation error."
      },
      { status: 500 }
    );
  }
}
