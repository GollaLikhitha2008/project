import type {
  AnalysisResult,
  ClientQuestion,
  ProjectBrief,
  ReplyAnalysis,
} from "@/lib/types";

interface PhraseRule {
  pattern: RegExp;
}

interface DecisionRule {
  decision: string;
  whyItMatters: string;
  question: string;
  priority: ClientQuestion["priority"];
  shouldAsk: (request: string, context: RuleContext) => boolean;
}

interface RuleContext {
  hasProject: boolean;
  hasCommerce: boolean;
  hasWebsite: boolean;
  hasDetailedScope: boolean;
  hasAudience: boolean;
  hasConcreteTimeline: boolean;
  hasBudget: boolean;
  hasContentPlan: boolean;
  hasDeviceRequirements: boolean;
  hasPaymentDetails: boolean;
  hasFulfillmentDetails: boolean;
}

const requirementRules: PhraseRule[] = [
  { pattern: /\b(?:online shopping|online store|e-commerce|ecommerce)\s+(?:website|site|platform|app)\b/gi },
  { pattern: /\b(?:portfolio|bakery|shopping)\s+(?:website|site|app)\b/gi },
  { pattern: /\b(?:web application|web app|mobile application|mobile app|website|web site|application|app|online store|portfolio|CRM)\b/gi },
  { pattern: /\b(?:customer|user) login\b/gi },
  { pattern: /\b(?:product listings?|product catalogue|product catalog|catalogue|catalog)\b/gi },
  { pattern: /\b(?:online payments?|payment processing|payment gateway|payments?)\b/gi },
  { pattern: /\b(?:shopping cart|checkout|booking system|appointment booking|contact form|search function|search bar|admin dashboard|blog|newsletter|user accounts?|customer accounts?)\b/gi },
  { pattern: /\b(?:mobile-friendly|mobile responsive|responsive design|accessible design|multilingual support|inventory management|order tracking|email notifications?)\b/gi },
  { pattern: /\b(?:people|users|customers|visitors)\s+(?:should|must|can|need to|want to)\s+(?:be able to\s+)?(?:place\s+)?orders?\b/gi },
  { pattern: /\b(?:order online|online ordering|place orders?|accept orders?|take orders?)\b/gi },
  { pattern: /\b(?:pickup only|delivery only|in-store pickup|home delivery|shipping)\b/gi },
  { pattern: /\b(?:showcase|display|publish|send|track|manage|create|build|provide)\s+(?:my|our|the|a|an)?\s*(?:portfolio|products?|services?|appointments?|invoices?|reports?|events?|projects?|photos?|menus?|orders?|customers?|users?|bookings?|content)\b/gi },
];

const vagueRules: Array<{ pattern: RegExp; explanation: string }> = [
  { pattern: /\buser[- ]friendly\b/gi, explanation: "User-friendly can mean different things. Clarify the intended users and the tasks they should be able to complete." },
  { pattern: /\beasy to use\b/gi, explanation: "Ease of use is subjective. Identify the main user tasks and how success will be judged." },
  { pattern: /\bas soon as possible\b/gi, explanation: "This does not specify a date or milestone. Ask for the target delivery date and any fixed deadlines." },
  { pattern: /\bASAP\b/gi, explanation: "This does not specify a date or milestone. Ask for the target delivery date and any fixed deadlines." },
  { pattern: /\bmodern\b/gi, explanation: "Modern is subjective. Ask for visual references, preferred styles, or specific design characteristics." },
  { pattern: /\battractive\b/gi, explanation: "Attractive is subjective. Ask for examples or visual criteria the client likes." },
  { pattern: /\bsimple\b/gi, explanation: "Simple could describe the design, user experience, or feature scope. Ask which one and what should be included." },
  { pattern: /\bquickly\b/gi, explanation: "Quickly does not define a delivery date. Ask for a specific deadline or milestone." },
  { pattern: /\bsoon\b/gi, explanation: "Soon does not define a delivery date. Ask for a specific deadline or milestone." },
  { pattern: /\bclean\b/gi, explanation: "Clean can describe layout, visual style, or content. Ask for a reference or concrete design criteria." },
  { pattern: /\bintuitive\b/gi, explanation: "Intuitive is subjective. Clarify the key user tasks and how users should complete them." },
];

const projectTypeRules: Array<{ label: string; pattern: RegExp }> = [
  { label: "Online shopping website", pattern: /\b(?:online shopping|online store|e-commerce|ecommerce)\s+(?:website|site|platform|app)\b|\bonline shopping\b|\be-commerce\b|\becommerce\b/i },
  { label: "Portfolio website", pattern: /\bportfolio(?:\s+(?:website|site))?\b/i },
  { label: "Bakery website", pattern: /\bbakery\b[\s\S]{0,50}\b(?:website|web site|site)\b|\b(?:website|web site|site)\b[\s\S]{0,50}\bbakery\b/i },
  { label: "Mobile app", pattern: /\bmobile\s+(?:application|app)\b/i },
  { label: "Web app", pattern: /\b(?:web application|web app)\b/i },
  { label: "Website", pattern: /\b(?:website|web site|site)\b/i },
];

const ambiguousOrderPattern =
  /\b(?:people|users|customers|visitors)\s+(?:should|must|can|need to|want to)\s+(?:be able to\s+)?(?:place\s+)?(?:orders?|book|pay|purchase)\b/gi;

const commercePattern = /\b(?:shop(?:ping)?|store|e-?commerce|order(?:s|ing)?|checkout|payment(?:s)?)\b/i;
const explicitAudiencePattern = /\b(?:for|target(?:ed at)?|intended for)\s+(?:its? |the )?(?:customers?|users?|visitors?|clients?|members?|students?|patients?|employees?|business(?:es)?)\b|\btarget audience\b|\bprimary users?\b/i;
const explicitTimelinePattern = /\b(?:by|before|on|within)\s+(?:\d{1,2}[/-]\d{1,2}|\d{4}-\d{2}-\d{2}|(?:next|this)\s+(?:week|month|quarter)|\d+\s+(?:days?|weeks?|months?))\b|\bdeadline\s+(?:is|of)\s+\S+/i;
const explicitBudgetPattern = /(?:[$£€]\s?\d|\b(?:budget|cost limit|spend up to)\s*(?:is|of|:)?\s*[$£€]?\s?\d)/i;
const contentPlanPattern = /\b(?:content|copy|text|photos?|images?|product descriptions?|assets?)\b/i;
const devicePattern = /\b(?:mobile|desktop|tablet|browser|responsive|mobile-friendly|iOS|Android)\b/i;
const paymentDetailPattern = /\b(?:Stripe|PayPal|Square|processor|payment provider|credit cards?|debit cards?|cash|payment method)\b/i;
const fulfillmentPattern = /\b(?:pickup|pick-up|collection|delivery|shipping|ship(?:ped|ping)?)\b/i;
const detailedScopePattern = /\b(?:pages?|screens?|features?|sections?|workflows?|user stories|requirements?|functions?|capabilities|deliverables)\b/i;

const decisionRules: DecisionRule[] = [
  {
    decision: "Project scope",
    whyItMatters: "The pages, features, and workflows define the work and affect estimates.",
    question: "Which pages, features, or workflows are essential for the first version?",
    priority: "High",
    shouldAsk: (_request, context) => context.hasProject && !context.hasDetailedScope,
  },
  {
    decision: "Target audience",
    whyItMatters: "The intended users affect content, accessibility, and design choices.",
    question: "Who will use this project, and what are their main needs?",
    priority: "Medium",
    shouldAsk: (_request, context) => context.hasProject && !context.hasAudience,
  },
  {
    decision: "Delivery date",
    whyItMatters: "A specific deadline or milestone is needed to plan the schedule.",
    question: "What target delivery date or milestone should the team plan around?",
    priority: "High",
    shouldAsk: (_request, context) => context.hasProject && !context.hasConcreteTimeline,
  },
  {
    decision: "Budget",
    whyItMatters: "The budget helps determine a realistic scope and implementation approach.",
    question: "Is there a budget range the team should use when planning scope?",
    priority: "Medium",
    shouldAsk: (_request, context) => context.hasProject && !context.hasBudget,
  },
  {
    decision: "Content and assets",
    whyItMatters: "Content, images, and product information can affect both scope and schedule.",
    question: "Will you provide the text, images, and other content, or should those be included in the work?",
    priority: "Medium",
    shouldAsk: (_request, context) => context.hasWebsite && !context.hasContentPlan,
  },
  {
    decision: "Supported devices",
    whyItMatters: "Device and browser support can change layout, testing, and implementation work.",
    question: "Which devices and browsers should the project support?",
    priority: "Medium",
    shouldAsk: (_request, context) => context.hasWebsite && !context.hasDeviceRequirements,
  },
  {
    decision: "Payment provider and methods",
    whyItMatters: "Payment options and providers affect checkout behavior, integration work, and fees.",
    question: "Which payment methods or payment provider should customers use?",
    priority: "High",
    shouldAsk: (_request, context) => context.hasCommerce && !context.hasPaymentDetails,
  },
  {
    decision: "Order fulfillment",
    whyItMatters: "Pickup, delivery, shipping, and service areas change order workflows and project scope.",
    question: "How should orders be fulfilled—for example, pickup, delivery, or shipping?",
    priority: "High",
    shouldAsk: (_request, context) => context.hasCommerce && !context.hasFulfillmentDetails,
  },
];

function isNegated(text: string, index: number): boolean {
  const precedingWords = text.slice(Math.max(0, index - 55), index);
  return /\b(?:no|not|never|without|don't|do not|doesn't|does not|won't|will not|shouldn't|should not|isn't|is not|aren't|are not)\s+(?:(?:need|want|require|include|support|offer|provide|have|use)\s+)?(?:[\w-]+\s+){0,2}$/i.test(precedingWords);
}

function collectMatches(text: string, rules: PhraseRule[]): string[] {
  const matches: Array<{ start: number; end: number; phrase: string }> = [];
  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    for (const match of Array.from(text.matchAll(rule.pattern))) {
      if (match.index === undefined || isNegated(text, match.index)) continue;
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        phrase: match[0],
      });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  const selected: typeof matches = [];
  for (const match of matches) {
    if (selected.some((item) => match.start < item.end && match.end > item.start)) continue;
    selected.push(match);
  }
  return selected.map((match) => match.phrase);
}

function collectVagueTerms(request: string): AnalysisResult["vagueTerms"] {
  const found: Array<{
    start: number;
    end: number;
    term: string;
    explanation: string;
  }> = [];
  for (const rule of vagueRules) {
    rule.pattern.lastIndex = 0;
    for (const match of Array.from(request.matchAll(rule.pattern))) {
      if (match.index === undefined) continue;
      found.push({
        start: match.index,
        end: match.index + match[0].length,
        term: match[0],
        explanation: rule.explanation,
      });
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const selected: typeof found = [];
  for (const match of found) {
    if (selected.some((item) => match.start < item.end && match.end > item.start)) continue;
    selected.push(match);
  }
  return selected.map((item) => ({
    term: item.term,
    explanation: item.explanation,
    evidenceQuote: item.term,
  }));
}

function makeRuleContext(request: string): RuleContext {
  const hasProject = projectTypeRules.some((rule) => rule.pattern.test(request)) || requirementRules.some((rule) => rule.pattern.test(request));
  const hasWebsite = /\b(?:website|web site|site|web app|web application|portfolio)\b/i.test(request);
  return {
    hasProject,
    hasCommerce: commercePattern.test(request),
    hasWebsite,
    hasDetailedScope: detailedScopePattern.test(request),
    hasAudience: explicitAudiencePattern.test(request),
    hasConcreteTimeline: explicitTimelinePattern.test(request),
    hasBudget: explicitBudgetPattern.test(request),
    hasContentPlan: contentPlanPattern.test(request),
    hasDeviceRequirements: devicePattern.test(request),
    hasPaymentDetails: paymentDetailPattern.test(request),
    hasFulfillmentDetails: fulfillmentPattern.test(request),
  };
}

function addQuestion(
  questions: ClientQuestion[],
  question: ClientQuestion,
): void {
  if (!questions.some((item) => item.question.toLowerCase() === question.question.toLowerCase())) {
    questions.push(question);
  }
}

function projectTitle(request: string): string {
  return projectTypeRules.find((rule) => rule.pattern.test(request))?.label ?? "Project";
}

function explicitPurpose(request: string): string {
  const orderMatch = request.match(ambiguousOrderPattern);
  return orderMatch?.[0] ?? "To be confirmed: the client's project goal and intended outcome were not clearly stated.";
}

export function analyzeRequirements(originalRequest: string): AnalysisResult {
  const request = originalRequest.trim();
  const confirmedRequirements = collectMatches(request, requirementRules).map((phrase) => ({
    text: phrase,
    evidenceQuote: phrase,
  }));
  const vagueTerms = collectVagueTerms(request);
  const unclearRequirements = vagueTerms.map((item) => ({
    phrase: item.term,
    clarification: item.explanation,
    evidenceQuote: item.evidenceQuote,
  }));

  ambiguousOrderPattern.lastIndex = 0;
  for (const match of Array.from(request.matchAll(ambiguousOrderPattern))) {
    if (match.index === undefined) continue;
    const alreadyIncluded = unclearRequirements.some(
      (item) => item.evidenceQuote.toLowerCase() === match[0].toLowerCase(),
    );
    if (!alreadyIncluded) {
      unclearRequirements.push({
        phrase: match[0],
        clarification: "The request does not say what can be ordered, which order options are needed, or whether customers collect or receive their orders.",
        evidenceQuote: match[0],
      });
    }
  }

  const context = makeRuleContext(request);
  const missingRequirements = decisionRules
    .filter((rule) => rule.shouldAsk(request, context))
    .map((rule) => ({ decision: rule.decision, whyItMatters: rule.whyItMatters }));
  const questions: ClientQuestion[] = [];

  for (const item of vagueTerms) {
    const timeSensitive = /\b(?:ASAP|as soon as possible|quickly|soon)\b/i.test(item.term);
    addQuestion(questions, {
      question: timeSensitive
        ? `What specific date or milestone does "${item.term}" mean?`
        : `What specific, observable result do you mean by "${item.term}"?`,
      priority: timeSensitive ? "High" : "Medium",
      whyItMatters: item.explanation,
    });
  }
  for (const rule of decisionRules) {
    if (rule.shouldAsk(request, context)) {
      addQuestion(questions, {
        question: rule.question,
        priority: rule.priority,
        whyItMatters: rule.whyItMatters,
      });
    }
  }

  const title = projectTitle(request);
  const deliverables = confirmedRequirements
    .filter((item) => /\b(?:website|web site|web app|web application|mobile app|mobile application|portfolio|online store|online shopping|e-commerce|ecommerce)\b/i.test(item.evidenceQuote))
    .map((item) => ({
      text: `${item.evidenceQuote} — scope and acceptance criteria to be confirmed`,
      completed: false,
    }));
  if (deliverables.length === 0) {
    deliverables.push({ text: "To be confirmed: project deliverables and acceptance criteria", completed: false });
  }

  const brief: ProjectBrief = {
    title: `${title} project brief`,
    purpose: explicitPurpose(request),
    confirmedRequirements: confirmedRequirements.map((item) => item.text),
    deliverables,
    unresolvedDecisions: missingRequirements.map(
      (item) => `To be confirmed: ${item.decision}`,
    ),
    clientQuestions: questions.map((item) => item.question),
  };

  return {
    confirmedRequirements,
    unclearRequirements,
    missingRequirements,
    vagueTerms,
    questions,
    brief,
  };
}

function clarificationForOriginalVagueTerm(
  original: string,
  reply: string,
): Array<{ information: string; evidenceQuote: string }> {
  const clarifications: Array<{ information: string; evidenceQuote: string }> = [];
  const vagueTerms = collectVagueTerms(original);
  for (const { term } of vagueTerms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(
      `\\b(?:by\\s+)?${escaped}\\b\\s*(?:,\\s*)?(?:i\\s+mean|means|refers\\s+to|should\\s+mean)\\s+[^.!?]+`,
      "i",
    );
    const match = pattern.exec(reply);
    if (match) {
      clarifications.push({ information: match[0].trim(), evidenceQuote: match[0].trim() });
    }
  }
  return clarifications;
}

function findChangedChoice(
  original: string,
  reply: string,
): ReplyAnalysis["changedDecisions"] {
  const groups = [
    { label: "Order fulfillment", options: ["pickup", "delivery", "shipping", "collection"] },
    { label: "Platform", options: ["website", "mobile app", "web app", "desktop app"] },
    { label: "Payment method", options: ["cash", "credit card", "debit card", "PayPal", "Stripe"] },
  ];
  const changes: ReplyAnalysis["changedDecisions"] = [];
  for (const group of groups) {
    const previous = group.options.find((option) => new RegExp(`\\b${option.replace(" ", "\\s+")}\\b`, "i").test(original));
    if (!previous) continue;
    const updated = group.options.find((option) => {
      if (option.toLowerCase() === previous.toLowerCase()) return false;
      return new RegExp(`\\b${option.replace(" ", "\\s+")}\\b`, "i").test(reply);
    });
    if (!updated) continue;
    const quotePattern = new RegExp(`\\b${updated.replace(" ", "\\s+")}\\b`, "i");
    const quote = quotePattern.exec(reply)?.[0];
    if (quote) {
      changes.push({
        previousDecision: `${group.label}: ${previous}`,
        updatedDecision: `${group.label}: ${updated}`,
        evidenceQuote: quote,
      });
    }
  }
  return changes;
}

function isDecisionAnswered(decision: string, reply: string): boolean {
  const patterns: Array<{ label: RegExp; answer: RegExp }> = [
    { label: /project scope/i, answer: detailedScopePattern },
    { label: /target audience/i, answer: explicitAudiencePattern },
    { label: /delivery date/i, answer: explicitTimelinePattern },
    { label: /budget/i, answer: explicitBudgetPattern },
    { label: /content and assets/i, answer: contentPlanPattern },
    { label: /supported devices/i, answer: devicePattern },
    { label: /payment provider/i, answer: paymentDetailPattern },
    { label: /order fulfillment/i, answer: fulfillmentPattern },
  ];
  const rule = patterns.find((item) => item.label.test(decision));
  return rule ? rule.answer.test(reply) : false;
}

function isVagueTermClarified(term: string, reply: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `\\b(?:by\\s+)?${escaped}\\b\\s*(?:,\\s*)?(?:i\\s+mean|means|refers\\s+to|should\\s+mean)\\b`,
    "i",
  ).test(reply);
}

export function compareClientReply(
  originalRequest: string,
  clientReply: string,
  currentBrief: ProjectBrief,
  previousAnalysis: AnalysisResult,
): ReplyAnalysis {
  const replyAnalysis = analyzeRequirements(clientReply);
  const newlyClarified = clarificationForOriginalVagueTerm(originalRequest, clientReply);
  const priorQuotes = new Set(
    previousAnalysis.confirmedRequirements.map((item) => item.evidenceQuote.toLowerCase()),
  );
  for (const item of replyAnalysis.confirmedRequirements) {
    if (
      !originalRequest.toLowerCase().includes(item.evidenceQuote.toLowerCase()) &&
      !priorQuotes.has(item.evidenceQuote.toLowerCase()) &&
      !newlyClarified.some((entry) => entry.evidenceQuote.toLowerCase() === item.evidenceQuote.toLowerCase())
    ) {
      newlyClarified.push({
        information: item.text,
        evidenceQuote: item.evidenceQuote,
      });
    }
  }

  const changedDecisions = findChangedChoice(originalRequest, clientReply);
  const stillUnresolved: ReplyAnalysis["unresolved"] = previousAnalysis.missingRequirements
    .filter((item) => !isDecisionAnswered(item.decision, clientReply))
    .map((item) => ({
      decision: item.decision,
      whyItRemainsUnresolved: item.whyItMatters,
    }));

  for (const item of previousAnalysis.unclearRequirements) {
    if (!isVagueTermClarified(item.phrase, clientReply)) {
      stillUnresolved.push({
        decision: `Clarify "${item.phrase}"`,
        whyItRemainsUnresolved: item.clarification,
      });
    }
  }

  const confirmedRequirements = [...currentBrief.confirmedRequirements];
  for (const item of newlyClarified) {
    if (!confirmedRequirements.includes(item.information)) {
      confirmedRequirements.push(item.information);
    }
  }
  const resolvedDecisionNames = new Set(
    previousAnalysis.missingRequirements
      .filter((item) => isDecisionAnswered(item.decision, clientReply))
      .map((item) => `To be confirmed: ${item.decision}`),
  );
  const resolvedVagueTerms = previousAnalysis.unclearRequirements
    .filter((item) => isVagueTermClarified(item.phrase, clientReply))
    .map((item) => `To be confirmed: Clarify "${item.phrase}"`);

  const proposedBrief: ProjectBrief = {
    ...currentBrief,
    confirmedRequirements,
    unresolvedDecisions: currentBrief.unresolvedDecisions.filter(
      (item) => !resolvedDecisionNames.has(item) && !resolvedVagueTerms.includes(item),
    ),
    clientQuestions: currentBrief.clientQuestions.filter(
      (question) => {
        const decision = decisionRules.find((rule) => rule.question === question);
        if (decision) return !isDecisionAnswered(decision.decision, clientReply);
        const vague = previousAnalysis.vagueTerms.find((item) =>
          question.includes(`"${item.term}"`),
        );
        if (vague) return !isVagueTermClarified(vague.term, clientReply);
        return true;
      },
    ),
  };

  return { newlyClarified, changedDecisions, unresolved: stillUnresolved, proposedBrief };
}
