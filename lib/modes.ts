import type { Mode } from "@/types";

export const MODES: Mode[] = [
  {
    id: "builder", name: "Builder Mode", colour: "#F20F4B",
    purpose: "Complete defined work without reconsidering the direction.",
    shortRules: ["No thinking about direction", "No “what’s the point?”", "Just do the next step"],
    allowed: ["Following instructions", "Repeating tasks", "Making progress imperfectly", "Boring work"],
    prohibited: ["Questioning career", "Changing direction", "Researching new paths", "Improving the system"],
    interventions: ["If I feel stuck, do the smallest next step.", "If I feel bored, continue anyway.", "If I start thinking about the big picture, say “irrelevant” and continue."],
    coreCommand: "DO THE NEXT STEP. FINISH THE BLOCK.",
    suggestedDurations: [20, 30, 45, 60],
  },
  {
    id: "creator", name: "Creator Mode", colour: "#453393",
    purpose: "Create freely without demanding usefulness, quality or commercial value.",
    shortRules: ["No money thoughts", "No improvement pressure", "No purpose needed"],
    allowed: ["Random ideas", "Stopping midway", "Ugly work"],
    prohibited: ["“Is this useful?”", "“Could this make money?”", "“Is this good?”", "Posting or sharing"],
    interventions: ["If I judge the work, say “not allowed” and keep going.", "If I try to improve it, deliberately make it worse or looser.", "If I think about career, stop the thought and keep creating."],
    coreCommand: "THIS DOESN’T NEED TO MATTER.",
    suggestedDurations: [10, 20, 30, 45],
  },
  {
    id: "strategist", name: "Strategist Mode", colour: "#55BE91",
    purpose: "Use limited, written thinking to make a decision and exit.",
    shortRules: ["Time limited", "Write, don’t loop", "Decide something"],
    allowed: ["Writing thoughts down", "Comparing options", "Making decisions", "Planning next steps"],
    prohibited: ["Looping the same thought", "Thinking without writing", "Running over time", "Revisiting decisions immediately"],
    interventions: ["If I repeat a thought, write it once and move on.", "If I feel stuck, choose a direction anyway.", "If time ends, stop regardless."],
    coreCommand: "DECIDE AND EXIT.",
    suggestedDurations: [10, 15, 20, 30],
  },
  {
    id: "papa", name: "Papa Mode", colour: "#FFC417",
    purpose: "Be fully present with family without work thoughts or productivity guilt.",
    shortRules: ["No work thoughts", "No phone scrolling", "No “I should be elsewhere”"],
    allowed: ["Full attention", "Simple play", "Presence", "Patience"],
    prohibited: ["Thinking about work", "Checking the phone unnecessarily", "Rushing the moment", "Guilt about productivity"],
    interventions: ["If I think about work, say “later” and return attention.", "If I feel restless, engage physically by playing, moving or interacting.", "If I feel guilty, say “this is the job right now”.", "If I reach for my phone, stop and reconnect."],
    coreCommand: "THIS IS PROVIDING.",
    suggestedDurations: [15, 30, 60, "open"],
  },
  {
    id: "sassy", name: "Sassy Mode", colour: "#9D258F",
    purpose: "Bring deliberate lightness, humour and playful energy.",
    shortRules: ["Bring energy", "Keep it playful", "Don’t take things too seriously"],
    allowed: ["Jokes and banter", "Playful teasing", "Bold, cheeky energy", "Light, creative expression"],
    prohibited: ["Heavy thoughts", "Work pressure talk", "Dense or serious topics", "Overthinking or analysing"],
    interventions: ["If things feel heavy, inject humour.", "If I start overthinking, say “not here” and shift tone.", "If the conversation becomes dense, redirect or lighten it.", "If energy drops, exaggerate, play or be cheeky."],
    coreCommand: "MAKE IT LIGHT. KEEP IT ALIVE.",
    suggestedDurations: [10, 20, 30, "open"],
  },
];

export const getMode = (id: string) => MODES.find((mode) => mode.id === id);
