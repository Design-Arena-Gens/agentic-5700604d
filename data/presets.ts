import { Automation } from "@/types/automation";

export const defaultAutomation: Automation = {
  id: "ai-receptionist",
  name: "AI Voice Receptionist",
  description:
    "Qualify inbound calls, capture intents, and seamlessly hand off high-value prospects.",
  channel: "inbound-call",
  objective:
    "Provide a natural voice concierge that greets callers, prequalifies them, and routes conversations to the right human teammate.",
  temperature: 0.4,
  steps: [
    {
      id: "step-greeting",
      title: "Dynamic Greeting",
      type: "voice-prompt",
      goal: "Set friendly tone and capture reason for calling.",
      config: {
        voice: "orion",
        script:
          "Hi, you've reached Apex Solar. I'm Nova, your AI assistant. How can I help you today?",
        listenTimeout: 5
      }
    },
    {
      id: "step-qualification",
      title: "Lead Qualification",
      type: "decision",
      goal: "Segment callers by intent and readiness.",
      config: {
        branching: [
          {
            label: "Interested in installation",
            condition: "caller mentions install OR consultation",
            routeTo: "step-booking"
          },
          {
            label: "Existing customer support",
            condition: "caller mentions issue OR repair OR billing",
            routeTo: "step-support-handoff"
          },
          {
            label: "Other",
            condition: "fallback",
            routeTo: "step-fallback"
          }
        ]
      }
    },
    {
      id: "step-booking",
      title: "Appointment Booking",
      type: "database",
      goal: "Offer available solar consultations and confirm booking.",
      config: {
        integration: "Calendly",
        confirmationMessage:
          "Great, I can schedule a solar consultation. What day this week works best for you?",
        captureFields: ["caller_name", "email", "address"]
      }
    },
    {
      id: "step-support-handoff",
      title: "Live Support Handoff",
      type: "handoff",
      goal: "Connect existing customers to the correct support queue.",
      config: {
        escalationTeam: "Tier 2 Support",
        whisperNote:
          "Existing customer with an active system. Start with system health diagnostics.",
        warmTransfer: true
      }
    },
    {
      id: "step-fallback",
      title: "Fallback Concierge",
      type: "voice-prompt",
      goal: "Capture callback details when intent is unclear.",
      config: {
        script:
          "I'm here to help across billing, installation, or general questions. Could you share more about what you need?",
        voice: "orion"
      }
    },
    {
      id: "step-follow-up",
      title: "Post-Call Follow-up",
      type: "follow-up",
      goal: "Send summary and next steps to caller.",
      config: {
        channels: ["email", "sms"],
        template:
          "Thanks for connecting with Apex Solar. Here is a summary of our conversation: {{summary}}. We'll follow up within 24 hours."
      }
    }
  ],
  connections: [
    { id: "edge-1", from: "step-greeting", to: "step-qualification" },
    { id: "edge-2", from: "step-qualification", to: "step-booking" },
    {
      id: "edge-3",
      from: "step-qualification",
      to: "step-support-handoff",
      condition: "support"
    },
    {
      id: "edge-4",
      from: "step-qualification",
      to: "step-fallback",
      condition: "other"
    },
    { id: "edge-5", from: "step-booking", to: "step-follow-up" },
    { id: "edge-6", from: "step-support-handoff", to: "step-follow-up" },
    { id: "edge-7", from: "step-fallback", to: "step-follow-up" }
  ],
  guardrails: [
    "Never promise pricing without checking CRM records.",
    "Do not store PCI or sensitive financial details.",
    "Escalate to human immediately if caller expresses safety concerns."
  ]
};
