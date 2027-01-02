export type ItemStatus = "CONFIRMED" | "UNCLEAR" | "MISSING";

export type AnalysisMode = "auto" | "prototype" | "supabase" | "local-ai";

export interface ClassifiedItem {
  field: string;
  content: string;
  status: ItemStatus;
  quote: string | null;
  note: string | null;
}

export interface VagueTerm {
  term: string;
  why: string;
}

export interface ClarificationQuestion {
  priority: "high" | "medium" | "low";
  question: string;
  reason: string;
}

export interface BriefMeta {
  engine: "openai" | "anthropic" | "gemini" | "supabase" | "prototype-nlp";
  engineLabel: string;
  model?: string;
  providerConfigured: boolean;
  quoteVerification?: "strict";
  analysedAt?: string;
  fallbackFrom?: string;
  fallbackCode?: string;
  fallbackReason?: string;
}

export interface Brief {
  title: string;
  overview: ClassifiedItem[];
  deliverables: ClassifiedItem[];
  features: ClassifiedItem[];
  constraints: ClassifiedItem[];
  deadlines: ClassifiedItem[];
  responsibilities: ClassifiedItem[];
  ownership: ClassifiedItem[];
  definitionOfDone: ClassifiedItem[];
  vagueTerms: VagueTerm[];
  questions: ClarificationQuestion[];
  meta?: BriefMeta;
}

export interface BriefSection {
  key: keyof Omit<Brief, "title" | "vagueTerms" | "questions" | "meta">;
  label: string;
  description: string;
}

export interface SupabaseProbeStatus {
  configured: boolean;
  reachable: boolean | null;
  hasProviderKey: boolean | null;
  status?: number | null;
  provider?: string | null;
  code: string;
  message: string;
  functionUrl: string | null;
}

export interface BackendHealth {
  ok: boolean;
  service: string;
  privacy: string;
  storage: string;
  timestamp: string;
  activeEngine: string;
  activeEngineLabel: string;
  providers: {
    openai: { configured: boolean; model: string };
    anthropic: { configured: boolean; model: string };
    gemini: { configured: boolean; model: string };
    supabaseEdge: SupabaseProbeStatus;
    prototypeNlp: { configured: boolean; available: boolean };
  };
}
