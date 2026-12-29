export type Priority = "High" | "Medium" | "Low";

export interface ConfirmedRequirement {
  text: string;
  evidenceQuote: string;
}

export interface UnclearRequirement {
  phrase: string;
  clarification: string;
  evidenceQuote: string;
}

export interface MissingRequirement {
  decision: string;
  whyItMatters: string;
}

export interface VagueTerm {
  term: string;
  explanation: string;
  evidenceQuote: string;
}

export interface ClientQuestion {
  question: string;
  priority: Priority;
  whyItMatters: string;
}

export interface BriefDeliverable {
  text: string;
  completed: boolean;
}

export interface ProjectBrief {
  title: string;
  purpose: string;
  confirmedRequirements: string[];
  deliverables: BriefDeliverable[];
  unresolvedDecisions: string[];
  clientQuestions: string[];
}

export interface AnalysisResult {
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  missingRequirements: MissingRequirement[];
  vagueTerms: VagueTerm[];
  questions: ClientQuestion[];
  brief: ProjectBrief;
}

export interface ReplyAnalysis {
  newlyClarified: Array<{ information: string; evidenceQuote: string }>;
  changedDecisions: Array<{
    previousDecision: string;
    updatedDecision: string;
    evidenceQuote: string;
  }>;
  unresolved: Array<{ decision: string; whyItRemainsUnresolved: string }>;
  proposedBrief: ProjectBrief;
}
