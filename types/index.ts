export type ModeId = "builder" | "creator" | "strategist" | "papa" | "sassy";

export type Mode = {
  id: ModeId;
  name: string;
  colour: string;
  purpose: string;
  shortRules: string[];
  allowed: string[];
  prohibited: string[];
  interventions: string[];
  coreCommand: string;
  suggestedDurations: Array<number | "open">;
};

export type SessionOutcome = "completed" | "partly_completed" | "intentionally_stopped" | "abandoned";

export type Session = {
  id: string;
  user_id?: string;
  mode_id: ModeId;
  title: string;
  completion_definition?: string | null;
  smallest_next_action?: string | null;
  intention?: string | null;
  decision_question?: string | null;
  required_decision?: string | null;
  final_decision?: string | null;
  next_action?: string | null;
  planned_duration_seconds?: number | null;
  started_at: string;
  planned_end_at?: string | null;
  ended_at?: string | null;
  actual_duration_seconds?: number | null;
  status: "active" | "completed";
  outcome?: SessionOutcome | null;
  outcome_reason?: string | null;
  focus_rating?: number | null;
  note?: string | null;
  created_at: string;
  updated_at: string;
};

export type Intervention = {
  id: string;
  user_id?: string;
  session_id: string;
  type: string;
  prompt: string;
  response?: string | null;
  created_at: string;
  session_resumed: boolean;
  session_completed: boolean;
};

export type ParkedThought = {
  id: string;
  user_id?: string;
  session_id: string;
  content: string;
  created_at: string;
  reviewed_at?: string | null;
  dismissed_at?: string | null;
};
