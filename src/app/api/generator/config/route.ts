
// /src/app/api/generator/config/route.ts
import { NextResponse } from "next/server";

/**
 * @route GET /api/generator/config
 * @description Returns the global configuration for the generator, such as installation fees.
 */
export async function GET() {
  // In a real application, this data would likely come from a Payload Global or a config file.
  const config = {
    baseFee: 10000, // Base fee for any installation
    feePerPanel: 4500, // Additional fee per panel
    extraFees: [], // For future use, e.g., transport, special equipment
  };

  return NextResponse.json(config);
}
