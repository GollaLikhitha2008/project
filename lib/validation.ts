import type {
  AnalysisResult,
  BriefDeliverable,
  ClientQuestion,
  ProjectBrief,
} from "@/lib/types";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 1200;
}

function briefText(value: unknown, allowEmpty: boolean): value is string {
  return (
    typeof value === "string" &&
    value.length <= 1200 &&
    (allowEmpty || value.trim().length > 0)
  );
}

function stringList(value: unknown, maximum: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= maximum &&
    value.every((item) => text(item))
  );
}

function validDeliverables(value: unknown, allowEmpty: boolean): value is BriefDeliverable[] {
  return (
    Array.isArray(value) &&
    value.length <= 20 &&
    value.every(
      (item) =>
        isRecord(item) &&
        briefText(item.text, allowEmpty) &&
        typeof item.completed === "boolean",
    )
  );
}

export function validBrief(value: unknown, allowEmpty = false): value is ProjectBrief {
  return (
    isRecord(value) &&
    briefText(value.title, allowEmpty) &&
    briefText(value.purpose, allowEmpty) &&
    (allowEmpty
      ? Array.isArray(value.confirmedRequirements) &&
        value.confirmedRequirements.length <= 30 &&
        value.confirmedRequirements.every((item) => briefText(item, true))
      : stringList(value.confirmedRequirements, 30)) &&
    validDeliverables(value.deliverables, allowEmpty) &&
    (allowEmpty
      ? Array.isArray(value.unresolvedDecisions) &&
        value.unresolvedDecisions.length <= 30 &&
        value.unresolvedDecisions.every((item) => briefText(item, true))
      : stringList(value.unresolvedDecisions, 30)) &&
    (allowEmpty
      ? Array.isArray(value.clientQuestions) &&
        value.clientQuestions.length <= 30 &&
        value.clientQuestions.every((item) => briefText(item, true))
      : stringList(value.clientQuestions, 30))
  );
}

export function validateAnalysis(
  value: unknown,
  originalRequest: string,
): AnalysisResult | null {
  if (!isRecord(value)) return null;
  const { confirmedRequirements, unclearRequirements, missingRequirements, vagueTerms, questions, brief } = value;

  if (
    !Array.isArray(confirmedRequirements) ||
    confirmedRequirements.length > 30 ||
    !confirmedRequirements.every(
      (item) =>
        isRecord(item) &&
        text(item.text) &&
        text(item.evidenceQuote) &&
        originalRequest.includes(item.evidenceQuote),
    ) ||
    !Array.isArray(unclearRequirements) ||
    unclearRequirements.length > 30 ||
    !unclearRequirements.every(
      (item) =>
        isRecord(item) &&
        text(item.phrase) &&
        originalRequest.includes(item.phrase) &&
        text(item.clarification) &&
        text(item.evidenceQuote) &&
        originalRequest.includes(item.evidenceQuote) &&
        item.evidenceQuote.includes(item.phrase),
    ) ||
    !Array.isArray(missingRequirements) ||
    missingRequirements.length > 30 ||
    !missingRequirements.every(
      (item) =>
        isRecord(item) && text(item.decision) && text(item.whyItMatters),
    ) ||
    !Array.isArray(vagueTerms) ||
    vagueTerms.length > 30 ||
    !vagueTerms.every(
      (item) =>
        isRecord(item) &&
        text(item.term) &&
        originalRequest.includes(item.term) &&
        text(item.explanation) &&
        text(item.evidenceQuote) &&
        originalRequest.includes(item.evidenceQuote) &&
        item.evidenceQuote.includes(item.term),
    ) ||
    !Array.isArray(questions) ||
    questions.length > 30 ||
    !questions.every(
      (item): item is JsonRecord & ClientQuestion =>
        isRecord(item) &&
        text(item.question) &&
        text(item.whyItMatters) &&
        ["High", "Medium", "Low"].includes(String(item.priority)),
    ) ||
    !validBrief(brief)
  ) {
    return null;
  }
  if (
    brief.confirmedRequirements.some(
      (requirement) =>
        !confirmedRequirements.some(
          (confirmed) =>
            isRecord(confirmed) &&
            confirmed.text === requirement,
        ),
    )
  ) {
    return null;
  }

  return {
    confirmedRequirements: confirmedRequirements as AnalysisResult["confirmedRequirements"],
    unclearRequirements: unclearRequirements as AnalysisResult["unclearRequirements"],
    missingRequirements: missingRequirements as AnalysisResult["missingRequirements"],
    vagueTerms: vagueTerms as AnalysisResult["vagueTerms"],
    questions: questions as ClientQuestion[],
    brief,
  };
}

