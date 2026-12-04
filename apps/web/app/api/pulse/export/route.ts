import { NextRequest } from "next/server";
import { guardRoute } from "@/server/routeGuard";
import { periodSchema } from "@/lib/pulse/schemas";
import { dashboard } from "@/lib/pulse/queries";
import { csvCell } from "@/lib/pulse/csv";
import { gatherWorkspaceEvidence } from "@/lib/pulse/workspace-evidence";

function download(content: string, name: string, type = "text/csv") {
  return new Response(content, {
    headers: {
      "Content-Type": `${type}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
const csv = (rows: unknown[][]) =>
  rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

export async function GET(req: NextRequest) {
  const guard = await guardRoute(req, "/api/pulse/export");
  if (!guard.ok)
    return Response.json({ error: guard.error }, { status: guard.status });
  const params = req.nextUrl.searchParams;
  const parsed = periodSchema.safeParse({
    ...Object.fromEntries(params),
    teamIds: params.has("teamIds") ? params.getAll("teamIds") : undefined,
  });
  if (!parsed.success)
    return Response.json({ error: "Invalid export scope." }, { status: 400 });
  try {
    const format = params.get("format");
    if (format && format !== "actuals") {
      if (format !== "roster" && format !== "qa" && format !== "dataset")
        return Response.json({ error: "Unknown export." }, { status: 400 });
      const d = await gatherWorkspaceEvidence(
        guard.session.user.id,
        parsed.data,
        format,
      );
      if (format === "dataset")
        return download(
          JSON.stringify(
            {
              ...d,
              records: d.records.map(({ details, ...record }) => ({
                ...record,
                payload: JSON.parse(details),
              })),
            },
            null,
            2,
          ),
          "pulse-dataset.json",
          "application/json",
        );
      const rows =
        format === "roster"
          ? [
              ["record", "name", "team", "fte", "active"],
              ...d.workers.map((worker) => [
                worker.externalId,
                worker.name,
                d.teams.find((team) => team.id === worker.teamId)?.name,
                worker.fte,
                worker.active,
              ]),
            ]
          : [
              ["record", "source", "basis", "date", "revision", "evidence"],
              ...d.records
                .filter(({ kind }) => kind === "QA")
                .map((row) => [
                  row.externalId,
                  row.source,
                  row.basis,
                  row.occurredAt.toISOString(),
                  row.revision,
                  row.details,
                ]),
            ];
      return download(csv(rows), `pulse-${format}.csv`);
    }
    // Reuse the authorized DTO: IT-only users cannot export operations,
    // and Team Leads never receive financial fields or other teams' totals.
    const d = await dashboard(guard.session.user.id, parsed.data);
    const rows: unknown[][] = [
      ["state", "ACTUAL"],
      ["evidenceBasis", d.seeded ? "SYNTHETIC" : "OBSERVED"],
      ["client", d.account.name],
      ["periodStart", d.metrics.evidence.start],
      ["periodEndExclusive", d.metrics.evidence.end],
      ["timezone", d.timezone],
      ["calculatorVersion", d.metrics.evidence.calculatorVersion],
    ];
    for (const [key, value] of Object.entries(d.metrics))
      if (typeof value === "number" || value === null) rows.push([key, value]);
    if (d.metrics.finance)
      for (const [key, value] of Object.entries(d.metrics.finance))
        rows.push([`finance.${key}`, value]);
    return download("metric,value\r\n" + csv(rows), "pulse-actuals.csv");
  } catch (e) {
    const code = (e as { code?: string }).code;
    return Response.json(
      { error: "Export unavailable for this scope." },
      { status: code === "FORBIDDEN" || code === "NOT_FOUND" ? 403 : 400 },
    );
  }
}
