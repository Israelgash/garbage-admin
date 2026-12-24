"use client";

import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { ErrorAlert, StatusAlert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, TableHead, Td, Th } from "@/components/ui/DataTable";
import { Button, buttonClassName, FormField } from "@/components/ui/FormControls";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_ROUTES, ROUTES } from "@/lib/roles";
import { STRINGS } from "@/lib/strings";

type BadRow = {
  rowNumber: number;
  name: string;
  whatsappNumber: string;
  address: string;
  area: string;
  plan: string;
  errors: string[];
};

type ImportReport = {
  totalRows: number;
  validCount: number;
  badRows: BadRow[];
  importedCount: number;
};

const SAMPLE_CSV = [
  "name,whatsapp_number,address,area,plan",
  '"Chanda Banda",+260971234567,"Plot 10, Kabulonga",Kabulonga,Household',
  '"Phiri Hardware",+260977654321,"Plot 42, Chilenje",Chilenje,Business',
].join("\r\n");

export default function CustomerImportPage() {
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);

  const text = STRINGS.customers.import;

  function downloadSample() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customers-sample.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function runImportRequest(rawCsv: string, commit: boolean) {
    setError("");
    if (commit) {
      setSuccess("");
      setImporting(true);
    } else {
      setSuccess("");
      setChecking(true);
    }

    try {
      const response = await fetch(API_ROUTES.customerImport, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: rawCsv, commit }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error ?? STRINGS.errors.server);
        return;
      }
      setReport(data);
      if (commit && data.importedCount > 0) {
        setSuccess(text.importedSuccess(data.importedCount, data.badRows.length));
      }
    } catch {
      setError(STRINGS.errors.network);
    } finally {
      setChecking(false);
      setImporting(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setReport(null);
    setSuccess("");
    setError("");
    if (!file) {
      setCsvText("");
      setFileName("");
      return;
    }
    setFileName(file.name);
    const content = await file.text();
    setCsvText(content);
    await runImportRequest(content, false);
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <PageHeader
        title={text.title}
        subtitle={text.subtitle}
        actions={
          <>
            <Button type="button" variant="secondary" onClick={downloadSample}>
              {text.downloadSample}
            </Button>
            <Link href={ROUTES.customers} className={buttonClassName("secondary")}>
              {text.backToCustomers}
            </Link>
          </>
        }
      />

      <Card>
        <div className="flex flex-col gap-4">
          <FormField label={text.fileLabel} hint={text.fileHint}>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void handleFileChange(e)}
              className="block w-full max-w-md cursor-pointer rounded-lg border border-border bg-surface p-2 text-sm text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-foreground"
            />
          </FormField>

          {fileName && (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={checking || !csvText.trim()}
                onClick={() => void runImportRequest(csvText, false)}
              >
                {checking ? text.checking : text.checkButton}
              </Button>
              {report && report.validCount > 0 && (
                <Button
                  type="button"
                  disabled={importing}
                  onClick={() => void runImportRequest(csvText, true)}
                >
                  {importing ? text.importing : text.importButton(report.validCount)}
                </Button>
              )}
            </div>
          )}

          <ErrorAlert message={error} />
          <StatusAlert message={success} />
        </div>
      </Card>

      {report && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard label={text.summaryTotal} value={report.totalRows} />
            <StatCard label={text.summaryValid} value={report.validCount} />
            <StatCard label={text.summaryBad} value={report.badRows.length} />
          </section>

          {report.validCount === 0 && <ErrorAlert message={text.noValidRows} />}
          {report.validCount > 0 && report.badRows.length === 0 && !success && (
            <StatusAlert message={text.allValid} />
          )}

          {report.badRows.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                {text.badRowsTitle} ({report.badRows.length})
              </h2>
              <Card>
                <DataTable>
                  <TableHead>
                    <tr>
                      <Th>{text.columnRow}</Th>
                      <Th>{text.columnName}</Th>
                      <Th>{text.columnNumber}</Th>
                      <Th>{text.columnArea}</Th>
                      <Th>{text.columnPlan}</Th>
                      <Th>{text.columnIssues}</Th>
                    </tr>
                  </TableHead>
                  <tbody>
                    {report.badRows.map((row) => (
                      <tr key={row.rowNumber} className="hover:bg-surface-muted/40 transition-colors">
                        <Td className="font-mono text-xs text-muted">{row.rowNumber}</Td>
                        <Td className="font-medium text-foreground">{row.name || "—"}</Td>
                        <Td className="font-mono text-xs text-muted">{row.whatsappNumber || "—"}</Td>
                        <Td>{row.area || "—"}</Td>
                        <Td>{row.plan || "—"}</Td>
                        <Td>
                          <div className="flex flex-col gap-1">
                            {row.errors.map((issue, idx) => (
                              <Badge key={idx} tone="danger">
                                {issue}
                              </Badge>
                            ))}
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </Card>
            </section>
          )}
        </>
      )}
    </div>
  );
}
