import { adminGuard, fail, HttpError } from "@/lib/http";
import { salesReport, reportTables } from "@/lib/analytics";

function cell(value: string | number) {
  let text = String(value);
  if (typeof value === "string" && /^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export async function GET(req: Request) {
  try {
    await adminGuard(req);
    const params = Object.fromEntries(new URL(req.url).searchParams);
    const report = await salesReport(params);
    if (!report) throw new HttpError(400, "Rango de fechas inválido.");
    const tables = reportTables(report);
    const type = params.type;
    if (!Object.hasOwn(tables, type))
      throw new HttpError(400, "Informe inválido.");
    const csv = tables[type as keyof typeof tables]
      .map((row) => row.map(cell).join(";"))
      .join("\r\n");
    return new Response("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="' +
          type +
          "-" +
          report.start +
          "-" +
          report.to +
          '.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return fail(e);
  }
}
