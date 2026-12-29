import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequirements, compareClientReply } from "./ruleEngine.ts";

test("bakery request keeps explicit details separate from vague and missing decisions", () => {
  const request = "I need a modern website for my bakery. People should be able to order.";
  const result = analyzeRequirements(request);

  assert.ok(result.confirmedRequirements.some((item) => item.evidenceQuote === "website"));
  assert.ok(result.confirmedRequirements.some((item) =>
    item.evidenceQuote === "People should be able to order",
  ));
  assert.ok(result.vagueTerms.some((item) => item.term === "modern"));
  assert.ok(result.unclearRequirements.some((item) =>
    item.evidenceQuote === "People should be able to order",
  ));
  assert.ok(result.missingRequirements.some((item) => item.decision === "Payment provider and methods"));
  assert.ok(result.missingRequirements.some((item) => item.decision === "Order fulfillment"));
  assert.ok(result.questions.some((item) => item.priority === "High"));
  assert.ok(result.brief.deliverables.some((item) => item.text.includes("website") && !item.completed));
  for (const item of result.confirmedRequirements) {
    assert.ok(request.includes(item.evidenceQuote));
  }
});

test("portfolio request detects vague simplicity and an unmeasured ASAP deadline", () => {
  const request = "Build a simple portfolio website for me as soon as possible.";
  const result = analyzeRequirements(request);

  assert.ok(result.confirmedRequirements.some((item) =>
    item.evidenceQuote.toLowerCase() === "portfolio website",
  ));
  assert.ok(result.vagueTerms.some((item) => item.term === "simple"));
  assert.ok(result.vagueTerms.some((item) => item.term === "as soon as possible"));
  assert.ok(result.missingRequirements.some((item) => item.decision === "Delivery date"));
  assert.ok(result.questions.some((item) => item.priority === "High" && item.question.includes("as soon as possible")));
  assert.ok(result.brief.unresolvedDecisions.some((item) => item.includes("Delivery date")));
});

test("shopping request confirms stated features while keeping provider and fulfillment open", () => {
  const request = "Create an online shopping website with customer login, product listings and online payments.";
  const result = analyzeRequirements(request);
  const quotes = result.confirmedRequirements.map((item) => item.evidenceQuote.toLowerCase());

  assert.ok(quotes.includes("online shopping website"));
  assert.ok(quotes.includes("customer login"));
  assert.ok(quotes.includes("product listings"));
  assert.ok(quotes.includes("online payments"));
  assert.ok(result.missingRequirements.some((item) => item.decision === "Payment provider and methods"));
  assert.ok(result.missingRequirements.some((item) => item.decision === "Order fulfillment"));
  assert.ok(result.questions.some((item) => item.priority === "High"));
  for (const item of result.confirmedRequirements) {
    assert.ok(request.includes(item.evidenceQuote));
  }
});

test("negated features are not presented as confirmed requirements", () => {
  const result = analyzeRequirements("I need a website with no customer login.");
  assert.ok(!result.confirmedRequirements.some((item) => /customer login/i.test(item.evidenceQuote)));
});

test("reply comparison proposes evidence-backed changes without overwriting edited fields", () => {
  const original = "I need a modern website for my bakery. Customers should be able to order.";
  const analysis = analyzeRequirements(original);
  const currentBrief = {
    ...analysis.brief,
    title: "My edited bakery project",
  };
  const reply = "By modern, I mean a clean, mobile-friendly design. Customers should order for pickup only.";
  const result = compareClientReply(original, reply, currentBrief, analysis);

  assert.equal(result.proposedBrief.title, "My edited bakery project");
  assert.ok(result.newlyClarified.some((item) =>
    item.evidenceQuote === "By modern, I mean a clean, mobile-friendly design",
  ));
  assert.ok(result.newlyClarified.every((item) => reply.includes(item.evidenceQuote)));
  assert.ok(!result.unresolved.some((item) => item.decision === "Order fulfillment"));
  assert.ok(result.proposedBrief.confirmedRequirements.includes("Customers should be able to order"));
  assert.ok(result.proposedBrief.confirmedRequirements.includes(
    "By modern, I mean a clean, mobile-friendly design",
  ));
});

test("reply comparison detects a changed fulfillment decision", () => {
  const original = "Build a website with home delivery.";
  const analysis = analyzeRequirements(original);
  const result = compareClientReply(
    original,
    "Actually, use pickup instead.",
    analysis.brief,
    analysis,
  );
  assert.ok(result.changedDecisions.some((item) =>
    item.previousDecision === "Order fulfillment: delivery" &&
    item.updatedDecision === "Order fulfillment: pickup" &&
    item.evidenceQuote === "pickup",
  ));
});
