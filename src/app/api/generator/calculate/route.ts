
// /src/app/api/generator/calculate/route.ts
import { NextResponse } from "next/server";
import { calculateSolarScheme } from "@/utils/solar-calculator";
import type { GeneratorUserInput } from "@/types/generator";

/**
 * @route POST /api/generator/calculate
 * @description Receives user input and returns a calculated solar scheme.
 */
export async function POST(req: Request) {
  try {
    const userInput: GeneratorUserInput = await req.json();

    // Basic validation
    if (!userInput || typeof userInput.dailyConsumptionKWh !== 'number') {
      return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 });
    }

    // Fetch fee config - for server-side calculations, we need to use an absolute URL
    const host = req.headers.get("host");
    const protocol = host?.startsWith("localhost") ? "http" : "https";
    const configRes = await fetch(`${protocol}://${host}/api/generator/config`);
    if(!configRes.ok) throw new Error("Failed to fetch fee config on server");
    const feeConfig = await configRes.json();

    const schemeResult = calculateSolarScheme(userInput, feeConfig);

    if (schemeResult.error) {
         return NextResponse.json({ success: false, error: schemeResult.error }, { status: 500 });
    }

    // In a real scenario, we might save this temporary result and return an ID
    const tempSchemeId = `temp_${Date.now()}`;

    return NextResponse.json({ success: true, data: schemeResult, tempSchemeId });

  } catch (error) {
    console.error("API Calculation Error:", error);
    return NextResponse.json({ success: false, error: "An internal server error occurred." }, { status: 500 });
  }
}
