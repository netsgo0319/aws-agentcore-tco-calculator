import { NextRequest, NextResponse } from "next/server";

const TEST_PROMPTS = [
  "What's the weather in Seoul today?",
  "Search for information about cloud computing costs",
  "Calculate 1500 * 12 + 3200",
  "What's the weather in Tokyo and calculate the temperature in Fahrenheit",
  "Search for AWS pricing best practices",
];

export async function POST(req: NextRequest) {
  const { endpoints, concurrentUsers, turnsPerSession, durationMinutes } = await req.json();

  // endpoints: { ecs: "http://...", eks: "http://...", ec2: "http://..." }
  const results: Record<string, { requests: number; totalLatencyMs: number; errors: number }> = {};

  for (const [platform, url] of Object.entries(endpoints as Record<string, string>)) {
    results[platform] = { requests: 0, totalLatencyMs: 0, errors: 0 };
  }

  const endTime = Date.now() + durationMinutes * 60 * 1000;
  const maxIterations = Math.min(concurrentUsers * turnsPerSession, 50); // cap for safety

  // Run requests in parallel across platforms
  const platformPromises = Object.entries(endpoints as Record<string, string>).map(
    async ([platform, url]) => {
      for (let i = 0; i < maxIterations && Date.now() < endTime; i++) {
        const prompt = TEST_PROMPTS[i % TEST_PROMPTS.length];
        const start = Date.now();

        try {
          const resp = await fetch(`${url}/invoke`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt, session_id: `test-${i}` }),
            signal: AbortSignal.timeout(30000),
          });

          if (resp.ok) {
            const data = await resp.json();
            results[platform].requests++;
            results[platform].totalLatencyMs += Date.now() - start;
          } else {
            results[platform].errors++;
          }
        } catch {
          results[platform].errors++;
        }
      }
    }
  );

  await Promise.all(platformPromises);

  // Format results
  const formatted: Record<string, object> = {};
  for (const [platform, r] of Object.entries(results)) {
    formatted[platform] = {
      requests: r.requests,
      avgLatencyMs: r.requests > 0 ? Math.round(r.totalLatencyMs / r.requests) : 0,
      errorCount: r.errors,
    };
  }

  return NextResponse.json({ results: formatted });
}
