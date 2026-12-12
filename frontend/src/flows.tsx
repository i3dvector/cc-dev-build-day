import { Dog, Bird, ShieldAlert } from "lucide-react";

export const FLOWS = {
  lost: {
    icon: Dog,
    title: "Lost or found pet",
    blurb: "Shelters to contact, a checklist and a printable flyer.",
    label: "What happened?",
    example: "My beagle slipped out near Green Lake an hour ago.",
    kind: "LOST OR FOUND PET",
    find: "animal shelter",
  },
  wildlife: {
    icon: Bird,
    title: "Hurt wildlife",
    blurb: "Should you step in? What is safe, and who rescues them.",
    label: "What do you see?",
    example: "There's an owl sitting on my sidewalk and it isn't flying away.",
    kind: "HURT OR STRANDED WILDLIFE",
    find: "wildlife rehabilitation",
  },
  concern: {
    icon: ShieldAlert,
    title: "Report a concern",
    blurb: "Who has jurisdiction, what to record, and a factual report.",
    label: "What worries you?",
    example: "A neighbor's dog has been chained outside in the freezing rain for two days.",
    kind: "POSSIBLE NEGLECT OR CRUELTY",
    find: "animal control",
  },
} as const;

export type FlowId = keyof typeof FLOWS;
