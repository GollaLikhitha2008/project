import { NextResponse } from "next/server";
import { compareClientReply } from "@/lib/ruleEngine";
import { validBrief, validateAnalysis } from "@/lib/validation";

const MAX_INPUT_LENGTH = 8000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "The comparison request is incomplete." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const currentBrief = input.brief;
  if (
    typeof input.originalRequest !== "string" ||
    input.originalRequest.trim().length === 0 ||
    input.originalRequest.length > MAX_INPUT_LENGTH ||
    typeof input.clientReply !== "string" ||
    input.clientReply.trim().length === 0 ||
    input.clientReply.length > MAX_INPUT_LENGTH ||
    !validBrief(currentBrief, true)
  ) {
    return NextResponse.json(
      { error: `Provide a reply and a valid brief. Each text input must be ${MAX_INPUT_LENGTH.toLocaleString()} characters or fewer.` },
      { status: 400 },
    );
  }
  const originalRequest = input.originalRequest.trim();
  const clientReply = input.clientReply.trim();
  const analysis = validateAnalysis(input.analysis, originalRequest);
  if (!analysis) {
    return NextResponse.json({ error: "The previous analysis is invalid. Analyze the request again." }, { status: 400 });
  }

  try {
    const comparison = compareClientReply(
      originalRequest,
      clientReply,
      currentBrief,
      analysis,
    );
    return NextResponse.json({ comparison });
  } catch {
    return NextResponse.json(
      { error: "The local reply comparison could not be completed. Check the reply and try again." },
      { status: 422 },
    );
  }
}
