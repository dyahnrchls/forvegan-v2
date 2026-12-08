import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { guessIngredients } from "@/lib/guess";
import { MAX_GUESSES, MAX_NAME_LENGTH } from "@/lib/limits";

export const maxDuration = 30;

const Body = z.object({ names: z.array(z.string().min(1).max(MAX_NAME_LENGTH)).min(1).max(MAX_GUESSES) });

// Best effort: each server instance counts on its own. The real cost cap is the
// spend limit on the Anthropic account.
const PER_MINUTE = 10;
const recent = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  for (const [key, times] of recent) if (now - times[times.length - 1] > 60_000) recent.delete(key);
  const times = (recent.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (times.length >= PER_MINUTE) return true;
  recent.set(ip, [...times, now]);
  return false;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (tooMany(ip)) return Response.json({ error: "Too many requests" }, { status: 429 });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  try {
    return Response.json({ guesses: await guessIngredients(body.data.names) });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      console.error("Claude rate limit reached");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`Claude API error ${error.status}:`, error.message);
    } else {
      console.error("AI guess failed:", error);
    }
    return Response.json({ error: "AI guess unavailable" }, { status: 502 });
  }
}
