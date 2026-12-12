import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validateProjectRisksIso, type RiskInput } from "@/lib/risk/iso-validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { projectId, risks: providedRisks } = body as {
      projectId?: string;
      risks?: RiskInput[];
    };

    let risksToValidate: RiskInput[] = Array.isArray(providedRisks) ? providedRisks : [];

    if (risksToValidate.length === 0 && projectId) {
      const supabase = (await createClient()) as any;
      const { data: dbRisks, error } = await supabase
        .from("risks")
        .select("*")
        .eq("project_id", projectId);

      if (error) {
        return NextResponse.json(
          { error: error.message || "Failed to load project risks" },
          { status: 500 }
        );
      }

      risksToValidate = dbRisks || [];
    }

    if (!projectId && !Array.isArray(providedRisks)) {
      return NextResponse.json(
        { error: "Provide either projectId or risks array" },
        { status: 400 }
      );
    }

    const summary = validateProjectRisksIso(risksToValidate);

    return NextResponse.json({
      success: true,
      summary,
    });
  } catch (error: any) {
    console.error("ISO Risk Validation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to validate risks against ISO standards" },
      { status: 500 }
    );
  }
}
