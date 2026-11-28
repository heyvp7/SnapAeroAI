import { NextResponse, type NextRequest } from "next/server";
import { GeminiConfigError } from "@/lib/server/geminiAnalyzer";
import { AllModelsBusyError, getDailyActions } from "@/lib/server/dailyActionAdvisor";
import { isHousehold, isTravel } from "@/lib/types";

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("Expected JSON body");

  const aqi = typeof body.aqi === "number" ? Math.round(body.aqi) : NaN;
  if (!Number.isFinite(aqi) || aqi < 0 || aqi > 1000) return fail("Invalid AQI");

  // Only listed values are accepted; anything else is ignored
  const household = isHousehold(body.household) ? body.household : undefined;
  const travel = isTravel(body.travel) ? body.travel : undefined;
  if (!household && !travel) return fail("Household or travel is required");

  try {
    return NextResponse.json(await getDailyActions({ aqi, household, travel }));
  } catch (err) {
    // Not 503: a missing key is not "busy", so the card stays hidden
    if (err instanceof GeminiConfigError) return fail("AI is not configured on the server.", 500);
    if (err instanceof AllModelsBusyError) {
      return fail("Today's tips are busy right now. Please check back later.", 503);
    }
    console.error("[/api/daily-action] error:", err instanceof Error ? err.message : "Unknown error");
    return fail("Could not prepare today's actions.", 502);
  }
}
