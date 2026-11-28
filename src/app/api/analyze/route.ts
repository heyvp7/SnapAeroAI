import { NextResponse, type NextRequest } from "next/server";
import {
  analyzeRoomWithGemini,
  GeminiConfigError,
} from "@/lib/server/geminiAnalyzer";
import { MAX_PHOTOS, isHousehold, isTravel } from "@/lib/types";

// Keeps the whole request well under Vercel's 4.5 MB function body limit
const MAX_PHOTO_BYTES = 800 * 1024;

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

async function isJpeg(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Expected multipart form data");
  }

  const photos = form.getAll("photos");
  if (photos.length < 1 || photos.length > MAX_PHOTOS) {
    return fail(`Upload between 1 and ${MAX_PHOTOS} photos`);
  }
  for (const photo of photos) {
    if (!(photo instanceof File) || !(await isJpeg(photo))) {
      return fail("Every photo must be a JPEG image");
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return fail("A photo is too large", 413);
    }
  }

  const roomName = String(form.get("roomName") ?? "").trim().slice(0, 60) || "your room";
  const aqiRaw = form.get("outdoorAqi");
  const aqi = typeof aqiRaw === "string" && aqiRaw !== "" ? Number(aqiRaw) : NaN;

  // Only listed values are accepted; anything else is ignored, never passed on
  const householdRaw = form.get("household");
  const travelRaw = form.get("travel");
  const household = isHousehold(householdRaw) ? householdRaw : undefined;
  const travel = isTravel(travelRaw) ? travelRaw : undefined;

  const validPhotos = photos as File[];
  const encodedPhotos = await Promise.all(
    validPhotos.map(async (file) => ({
      data: Buffer.from(await file.arrayBuffer()),
      mimeType: "image/jpeg",
    }))
  );

  try {
    const result = await analyzeRoomWithGemini({
      photos: encodedPhotos,
      roomName,
      outdoorAqi: Number.isFinite(aqi) ? aqi : null,
      household,
      travel,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GeminiConfigError) {
      return fail(
        "AI analysis is not configured on the server. Set GEMINI_API_KEY in .env.local.",
        503
      );
    }
    console.error("[/api/analyze] Gemini analysis error:", err instanceof Error ? err.message : "Unknown error");
    return fail("AI analysis failed. Please try again.", 502);
  }
}
