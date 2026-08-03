
// /src/app/api/generator/save/route.ts
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import configPromise from "@/payload.config";
import type { GeneratorUserInput, GeneratorDerivedState } from "@/types/generator";

/**
 * @route POST /api/generator/save
 * @description Saves a generated scheme to the `proposed-schemes` collection for the logged-in user.
 */
export async function POST(req: Request) {
  const payload = await getPayload({ config: configPromise });
  const headersList = headers();

  try {
    // 1. Authenticate the user
    const { user } = await payload.auth({
      headers: headersList,
    });

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized. Please log in to save a scheme." }, { status: 401 });
    }

    // 2. Parse the request body
    const body: { input: GeneratorUserInput; result: GeneratorDerivedState } = await req.json();
    const { input, result } = body;

    if (!input || !result) {
        return NextResponse.json({ success: false, error: "Invalid request body. Missing input or result." }, { status: 400 });
    }

    // 3. Prepare the data for the `proposed-schemes` collection
    const schemeToSave = {
        name: `Proposal for ${input.region}`,
        customer: user.id,
        status: "DRAFT", // As per the collection definition
        scheme_data: {
            // Combine user input and calculated results into a single JSON object
            userInput: input,
            derivedResult: result,
        },
    };

    // 4. Create the document in the database
    const newScheme = await payload.create({
      collection: "proposed-schemes",
      data: schemeToSave,
    });

    return NextResponse.json({ success: true, data: { savedSchemeId: newScheme.id } });

  } catch (error) {
    console.error("API Save Scheme Error:", error);
    const errorMessage = error instanceof Error ? error.message : "An internal server error occurred.";
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
