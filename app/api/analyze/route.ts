import { NextResponse } from "next/server";
import { analyzeRequirements } from "@/lib/ruleEngine";
import { validateAnalysis } from "@/lib/validation";

const MAX_INPUT_LENGTH = 8000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("originalRequest" in body) ||
    typeof body.originalRequest !== "string"
  ) {
    return NextResponse.json({ error: "Enter the client's project request." }, { status: 400 });
  }
  const originalRequest = body.originalRequest.trim();
  if (!originalRequest) {
    return NextResponse.json({ error: "Enter the client's project request." }, { status: 400 });
  }
  if (originalRequest.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      { error: `Requests must be ${MAX_INPUT_LENGTH.toLocaleString()} characters or fewer.` },
      { status: 413 },
    );
  }

  const analysis = analyzeRequirements(originalRequest);
  if (!analysis) {
    return NextResponse.json(
      { error: "The local analysis could not be completed. Check the request and try again." },
      { status: 422 },
    );
  }
  if (!validateAnalysis(analysis, originalRequest)) {
    return NextResponse.json(
      { error: "The local analysis failed its evidence checks. Please try again." },
      { status: 500 },
    );
  }
  return NextResponse.json({ analysis });
}
