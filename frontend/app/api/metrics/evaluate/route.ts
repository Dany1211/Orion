import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { evaluateProjectMetrics } from "@/lib/metrics/evaluation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { projectId, risks, requirements, sprints, tasks } = body as {
      projectId?: string;
      risks?: any[];
      requirements?: any[];
      sprints?: any[];
      tasks?: any[];
    };

    if (
      !projectId &&
      !Array.isArray(risks) &&
      !Array.isArray(requirements) &&
      !Array.isArray(sprints) &&
      !Array.isArray(tasks)
    ) {
      return NextResponse.json(
        { error: "Provide projectId or entity arrays to evaluate metrics" },
        { status: 400 }
      );
    }

    let projRisks = risks;
    let projReqs = requirements;
    let projSprints = sprints;
    let projTasks = tasks;

    if (projectId) {
      const supabase = (await createClient()) as any;
      const [
        { data: dbRisks },
        { data: dbReqs },
        { data: dbSprints },
        { data: dbTasks },
      ] = await Promise.all([
        projRisks ? Promise.resolve({ data: projRisks }) : supabase.from("risks").select("*").eq("project_id", projectId),
        projReqs ? Promise.resolve({ data: projReqs }) : supabase.from("requirements").select("*").eq("project_id", projectId),
        projSprints ? Promise.resolve({ data: projSprints }) : supabase.from("sprints").select("*").eq("project_id", projectId),
        projTasks ? Promise.resolve({ data: projTasks }) : supabase.from("tasks").select("*").eq("project_id", projectId),
      ]);

      projRisks = dbRisks || [];
      projReqs = dbReqs || [];
      projSprints = dbSprints || [];
      projTasks = dbTasks || [];
    }

    const report = evaluateProjectMetrics({
      risks: projRisks || [],
      requirements: projReqs || [],
      sprints: projSprints || [],
      tasks: projTasks || [],
    });

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error("Metrics Evaluation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to evaluate project metrics" },
      { status: 500 }
    );
  }
}
