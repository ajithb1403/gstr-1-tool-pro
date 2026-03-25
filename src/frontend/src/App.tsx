import { Toaster } from "@/components/ui/sonner";
import {
  Download,
  FileJson,
  FileSpreadsheet,
  PlusCircle,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface InvoiceRow {
  id: string;
  gstin: string;
  type: "B2B" | "B2C";
  partyName: string;
  invoiceNo: string;
  date: string;
  invoiceValue: string;
  state: "Inter State" | "Intra State";
  rate: string;
  hsn: string;
  qty: string;
}

interface ClientDetails {
  name: string;
  gstin: string;
  month: string;
  year: string;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => String(currentYear - 5 + i));

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function calcGst(row: InvoiceRow) {
  const val = Number.parseFloat(row.invoiceValue) || 0;
  const rate = Number.parseFloat(row.rate) || 0;
  let igst = 0;
  let cgst = 0;
  let sgst = 0;
  if (row.state === "Inter State") {
    igst = (val * rate) / 100;
  } else {
    cgst = (val * rate) / 200;
    sgst = (val * rate) / 200;
  }
  return { igst, cgst, sgst, gstValue: igst + cgst + sgst };
}

function fmt(n: number) {
  return n.toFixed(2);
}

function makeEmptyRow(): InvoiceRow {
  return {
    id: generateId(),
    gstin: "",
    type: "B2B",
    partyName: "",
    invoiceNo: "",
    date: "",
    invoiceValue: "",
    state: "Intra State",
    rate: "",
    hsn: "",
    qty: "",
  };
}

const SAMPLE_ROWS: InvoiceRow[] = [
  {
    id: generateId(),
    gstin: "29AABCT1332L1ZN",
    type: "B2B",
    partyName: "Tata Consultancy Services",
    invoiceNo: "INV-2024-001",
    date: "2024-04-05",
    invoiceValue: "118000",
    state: "Inter State",
    rate: "18",
    hsn: "998314",
    qty: "1",
  },
  {
    id: generateId(),
    gstin: "27AABCM1122K1ZP",
    type: "B2B",
    partyName: "Mahindra & Mahindra Ltd",
    invoiceNo: "INV-2024-002",
    date: "2024-04-12",
    invoiceValue: "59000",
    state: "Intra State",
    rate: "12",
    hsn: "8703",
    qty: "2",
  },
  {
    id: generateId(),
    gstin: "",
    type: "B2C",
    partyName: "Walk-in Customer",
    invoiceNo: "INV-2024-003",
    date: "2024-04-18",
    invoiceValue: "25000",
    state: "Intra State",
    rate: "5",
    hsn: "1905",
    qty: "50",
  },
];

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [client, setClient] = useState<ClientDetails>({
    name: "",
    gstin: "",
    month: "April",
    year: String(currentYear),
  });
  const [rows, setRows] = useState<InvoiceRow[]>(SAMPLE_ROWS);
  const importRef = useRef<HTMLInputElement>(null);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, makeEmptyRow()]);
  }, []);

  const deleteRow = useCallback((id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateRow = useCallback(
    (id: string, field: keyof InvoiceRow, value: string) => {
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
      );
    },
    [],
  );

  const clearData = useCallback(() => {
    setRows([]);
    setClient({
      name: "",
      gstin: "",
      month: "April",
      year: String(currentYear),
    });
    toast.success("Data cleared");
  }, []);

  // ── Totals ────────────────────────────────────────────────────────────────

  const totals = useMemo(() => {
    let totalValue = 0;
    let totalIgst = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    for (const row of rows) {
      const val = Number.parseFloat(row.invoiceValue) || 0;
      const { igst, cgst, sgst } = calcGst(row);
      totalValue += val;
      totalIgst += igst;
      totalCgst += cgst;
      totalSgst += sgst;
    }
    return { totalValue, totalIgst, totalCgst, totalSgst };
  }, [rows]);

  // ── HSN Summary ───────────────────────────────────────────────────────────

  const hsnSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        hsn: string;
        type: string;
        qty: number;
        value: number;
        igst: number;
        cgst: number;
        sgst: number;
      }
    >();
    for (const row of rows) {
      if (!row.hsn) continue;
      const key = `${row.hsn}|${row.type}`;
      const { igst, cgst, sgst } = calcGst(row);
      const existing = map.get(key);
      if (existing) {
        existing.qty += Number.parseFloat(row.qty) || 0;
        existing.value += Number.parseFloat(row.invoiceValue) || 0;
        existing.igst += igst;
        existing.cgst += cgst;
        existing.sgst += sgst;
      } else {
        map.set(key, {
          hsn: row.hsn,
          type: row.type,
          qty: Number.parseFloat(row.qty) || 0,
          value: Number.parseFloat(row.invoiceValue) || 0,
          igst,
          cgst,
          sgst,
        });
      }
    }
    return Array.from(map.entries()).map(([key, v]) => ({ ...v, key }));
  }, [rows]);

  // ── Export CSV ────────────────────────────────────────────────────────────

  const exportExcel = useCallback(() => {
    const headers = [
      "S.No",
      "GSTIN",
      "Type",
      "Party Name",
      "Invoice No",
      "Date",
      "Invoice Value",
      "State",
      "Rate (%)",
      "IGST",
      "CGST",
      "SGST",
      "GST Value",
      "HSN",
      "Qty",
    ];
    const csvRows = rows.map((row, i) => {
      const { igst, cgst, sgst, gstValue } = calcGst(row);
      return [
        i + 1,
        row.gstin,
        row.type,
        row.partyName,
        row.invoiceNo,
        row.date,
        row.invoiceValue,
        row.state,
        row.rate,
        fmt(igst),
        fmt(cgst),
        fmt(sgst),
        fmt(gstValue),
        row.hsn,
        row.qty,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GSTR1_${client.name || "Export"}_${client.month}_${client.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as CSV (opens in Excel)");
  }, [rows, client]);

  // ── Export JSON ───────────────────────────────────────────────────────────

  const exportJson = useCallback(() => {
    const data = { client, rows };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GSTR1_${client.name || "Export"}_${client.month}_${client.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON exported successfully");
  }, [rows, client]);

  // ── Import JSON ───────────────────────────────────────────────────────────

  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (data.rows) setRows(data.rows);
        if (data.client) setClient(data.client);
        toast.success("Data imported successfully");
      } catch {
        toast.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }, []);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-right" />

      {/* Header */}
      <header className="bg-navy text-white shadow-md no-print">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-wide">
              GSTR-1 <span className="text-orange">TOOL PRO</span>
            </span>
            <span className="text-xs text-white/70 -mt-0.5">by B.AJITH</span>
          </div>
        </div>
      </header>

      {/* Print header */}
      <div className="hidden print:block text-center py-4 border-b">
        <h1 className="text-2xl font-bold">GSTR-1 TOOL PRO</h1>
        <p className="text-sm text-muted-foreground">by B.AJITH</p>
        {client.name && (
          <p className="text-sm mt-1">
            Client: <strong>{client.name}</strong> | GSTIN: {client.gstin} |
            Period: {client.month} {client.year}
          </p>
        )}
      </div>

      <main className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">
        {/* Client Details */}
        <section className="bg-card rounded-lg shadow-card border border-border p-5">
          <h2 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <span className="w-1 h-5 bg-orange rounded-full inline-block" />
            Client Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="client-name"
                className="block text-xs font-semibold text-muted-foreground mb-1"
              >
                Client Name
              </label>
              <input
                id="client-name"
                data-ocid="client.name.input"
                className="w-full rounded-md bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter client name"
                value={client.name}
                onChange={(e) =>
                  setClient((p) => ({ ...p, name: e.target.value }))
                }
              />
            </div>
            <div>
              <label
                htmlFor="client-gstin"
                className="block text-xs font-semibold text-muted-foreground mb-1"
              >
                GSTIN
              </label>
              <input
                id="client-gstin"
                data-ocid="client.gstin.input"
                className="w-full rounded-md bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                placeholder="29AABCT1332L1ZN"
                value={client.gstin}
                onChange={(e) =>
                  setClient((p) => ({
                    ...p,
                    gstin: e.target.value.toUpperCase(),
                  }))
                }
                maxLength={15}
              />
            </div>
            <div>
              <label
                htmlFor="client-month"
                className="block text-xs font-semibold text-muted-foreground mb-1"
              >
                Month
              </label>
              <select
                id="client-month"
                data-ocid="client.month.select"
                className="w-full rounded-md bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={client.month}
                onChange={(e) =>
                  setClient((p) => ({ ...p, month: e.target.value }))
                }
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="client-year"
                className="block text-xs font-semibold text-muted-foreground mb-1"
              >
                Year
              </label>
              <select
                id="client-year"
                data-ocid="client.year.select"
                className="w-full rounded-md bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={client.year}
                onChange={(e) =>
                  setClient((p) => ({ ...p, year: e.target.value }))
                }
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Invoice Entry Table */}
        <section className="bg-card rounded-lg shadow-card border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-navy flex items-center gap-2">
              <span className="w-1 h-5 bg-orange rounded-full inline-block" />
              Invoice Entry
            </h2>
            <button
              type="button"
              data-ocid="invoice.add_button"
              onClick={addRow}
              className="no-print flex items-center gap-1.5 bg-orange text-white text-sm font-semibold px-4 py-2 rounded-md hover:opacity-90 transition-opacity"
            >
              <PlusCircle className="w-4 h-4" />
              Add Row
            </button>
          </div>

          <div className="overflow-x-auto -mx-1">
            <table
              className="w-full text-xs border-collapse"
              style={{ minWidth: "1400px" }}
            >
              <thead>
                <tr className="bg-[oklch(0.94_0.01_240)]">
                  {[
                    "S.No",
                    "GSTIN",
                    "Type",
                    "Party Name",
                    "Invoice No",
                    "Date",
                    "Invoice Value",
                    "State",
                    "Rate (%)",
                    "IGST",
                    "CGST",
                    "SGST",
                    "GST Value",
                    "HSN",
                    "Qty",
                    "Del",
                  ].map((h) => (
                    <th
                      key={h}
                      className="border border-border px-2 py-2 text-left font-semibold text-foreground whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={16}
                      data-ocid="invoice.empty_state"
                      className="text-center py-8 text-muted-foreground"
                    >
                      No invoices yet. Click <strong>Add Row</strong> to begin.
                    </td>
                  </tr>
                )}
                {rows.map((row, i) => {
                  const { igst, cgst, sgst, gstValue } = calcGst(row);
                  const ocidSuffix = i + 1;
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-secondary/50 transition-colors"
                      data-ocid={`invoice.row.${ocidSuffix}`}
                    >
                      <td className="border border-border px-2 py-1 text-center font-semibold text-muted-foreground w-10">
                        {i + 1}
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.gstin.input.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "140px" }}
                          value={row.gstin}
                          onChange={(e) =>
                            updateRow(
                              row.id,
                              "gstin",
                              e.target.value.toUpperCase(),
                            )
                          }
                          placeholder="GSTIN"
                          maxLength={15}
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <select
                          data-ocid={`invoice.type.select.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring"
                          value={row.type}
                          onChange={(e) =>
                            updateRow(row.id, "type", e.target.value)
                          }
                        >
                          <option>B2B</option>
                          <option>B2C</option>
                        </select>
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.party.input.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "150px" }}
                          value={row.partyName}
                          onChange={(e) =>
                            updateRow(row.id, "partyName", e.target.value)
                          }
                          placeholder="Party Name"
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.invoiceno.input.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "100px" }}
                          value={row.invoiceNo}
                          onChange={(e) =>
                            updateRow(row.id, "invoiceNo", e.target.value)
                          }
                          placeholder="INV-001"
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.date.input.${ocidSuffix}`}
                          type="date"
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "120px" }}
                          value={row.date}
                          onChange={(e) =>
                            updateRow(row.id, "date", e.target.value)
                          }
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.value.input.${ocidSuffix}`}
                          type="number"
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 text-right focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "100px" }}
                          value={row.invoiceValue}
                          onChange={(e) =>
                            updateRow(row.id, "invoiceValue", e.target.value)
                          }
                          placeholder="0.00"
                          min={0}
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <select
                          data-ocid={`invoice.state.select.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "110px" }}
                          value={row.state}
                          onChange={(e) =>
                            updateRow(row.id, "state", e.target.value)
                          }
                        >
                          <option>Intra State</option>
                          <option>Inter State</option>
                        </select>
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.rate.input.${ocidSuffix}`}
                          type="number"
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 text-right focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "60px" }}
                          value={row.rate}
                          onChange={(e) =>
                            updateRow(row.id, "rate", e.target.value)
                          }
                          placeholder="18"
                          min={0}
                          max={100}
                        />
                      </td>
                      <td className="border border-border px-2 py-1 text-right bg-[oklch(0.97_0.008_240)] font-mono text-[oklch(0.43_0.12_240)]">
                        {fmt(igst)}
                      </td>
                      <td className="border border-border px-2 py-1 text-right bg-[oklch(0.97_0.008_240)] font-mono text-[oklch(0.43_0.12_240)]">
                        {fmt(cgst)}
                      </td>
                      <td className="border border-border px-2 py-1 text-right bg-[oklch(0.97_0.008_240)] font-mono text-[oklch(0.43_0.12_240)]">
                        {fmt(sgst)}
                      </td>
                      <td className="border border-border px-2 py-1 text-right bg-[oklch(0.95_0.01_55)] font-mono font-semibold text-[oklch(0.55_0.15_55)]">
                        {fmt(gstValue)}
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.hsn.input.${ocidSuffix}`}
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "80px" }}
                          value={row.hsn}
                          onChange={(e) =>
                            updateRow(row.id, "hsn", e.target.value)
                          }
                          placeholder="HSN"
                        />
                      </td>
                      <td className="border border-border px-1 py-1">
                        <input
                          data-ocid={`invoice.qty.input.${ocidSuffix}`}
                          type="number"
                          className="w-full bg-transparent focus:bg-input rounded px-1 py-0.5 text-right focus:outline-none focus:ring-1 focus:ring-ring"
                          style={{ minWidth: "60px" }}
                          value={row.qty}
                          onChange={(e) =>
                            updateRow(row.id, "qty", e.target.value)
                          }
                          placeholder="0"
                          min={0}
                        />
                      </td>
                      <td className="border border-border px-2 py-1 text-center no-print">
                        <button
                          type="button"
                          data-ocid={`invoice.delete_button.${ocidSuffix}`}
                          onClick={() => deleteRow(row.id)}
                          className="text-destructive hover:bg-destructive/10 rounded p-1 transition-colors"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {/* Totals row */}
                {rows.length > 0 && (
                  <tr className="bg-navy text-white font-bold text-xs">
                    <td
                      colSpan={6}
                      className="border border-navy/40 px-3 py-2 text-right"
                    >
                      TOTALS
                    </td>
                    <td className="border border-navy/40 px-2 py-2 text-right font-mono">
                      {fmt(totals.totalValue)}
                    </td>
                    <td colSpan={2} className="border border-navy/40" />
                    <td className="border border-navy/40 px-2 py-2 text-right font-mono">
                      {fmt(totals.totalIgst)}
                    </td>
                    <td className="border border-navy/40 px-2 py-2 text-right font-mono">
                      {fmt(totals.totalCgst)}
                    </td>
                    <td className="border border-navy/40 px-2 py-2 text-right font-mono">
                      {fmt(totals.totalSgst)}
                    </td>
                    <td className="border border-navy/40 px-2 py-2 text-right font-mono">
                      {fmt(
                        totals.totalIgst + totals.totalCgst + totals.totalSgst,
                      )}
                    </td>
                    <td colSpan={3} className="border border-navy/40" />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Totals Summary */}
        <section
          className="bg-card rounded-lg shadow-card border border-border p-5"
          data-ocid="totals.section"
        >
          <h2 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <span className="w-1 h-5 bg-orange rounded-full inline-block" />
            Totals Summary
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {
                label: "Total Invoice Value",
                value: totals.totalValue,
                color: "navy",
              },
              {
                label: "Total IGST",
                value: totals.totalIgst,
                color: "blue",
              },
              {
                label: "Total CGST",
                value: totals.totalCgst,
                color: "blue",
              },
              {
                label: "Total SGST",
                value: totals.totalSgst,
                color: "blue",
              },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                className={`rounded-lg border p-4 ${
                  color === "navy"
                    ? "bg-navy border-navy"
                    : "bg-hero-blue/10 border-hero-blue/20"
                }`}
              >
                <p
                  className={`text-xs font-semibold mb-1 ${
                    color === "navy" ? "text-white/70" : "text-hero-blue"
                  }`}
                >
                  {label}
                </p>
                <p
                  className={`text-xl font-bold font-mono ${
                    color === "navy" ? "text-white" : "text-navy"
                  }`}
                >
                  ₹{fmt(value)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* HSN Summary */}
        <section
          className="bg-card rounded-lg shadow-card border border-border p-5"
          data-ocid="hsn.section"
        >
          <h2 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <span className="w-1 h-5 bg-orange rounded-full inline-block" />
            HSN Summary
          </h2>
          {hsnSummary.length === 0 ? (
            <p
              className="text-sm text-muted-foreground"
              data-ocid="hsn.empty_state"
            >
              No HSN data available. Add HSN codes to invoice rows.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[oklch(0.94_0.01_240)]">
                    {[
                      "HSN Code",
                      "Type",
                      "Total Qty",
                      "Total Value",
                      "IGST",
                      "CGST",
                      "SGST",
                    ].map((h) => (
                      <th
                        key={h}
                        className="border border-border px-3 py-2 text-left font-semibold"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hsnSummary.map((row, i) => (
                    <tr
                      key={row.key}
                      className="hover:bg-secondary/50 transition-colors"
                      data-ocid={`hsn.item.${i + 1}`}
                    >
                      <td className="border border-border px-3 py-1.5 font-mono font-semibold text-navy">
                        {row.hsn}
                      </td>
                      <td className="border border-border px-3 py-1.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                            row.type === "B2B"
                              ? "bg-hero-blue/10 text-hero-blue"
                              : "bg-orange/10 text-orange"
                          }`}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="border border-border px-3 py-1.5 text-right font-mono">
                        {row.qty.toFixed(2)}
                      </td>
                      <td className="border border-border px-3 py-1.5 text-right font-mono">
                        ₹{fmt(row.value)}
                      </td>
                      <td className="border border-border px-3 py-1.5 text-right font-mono">
                        ₹{fmt(row.igst)}
                      </td>
                      <td className="border border-border px-3 py-1.5 text-right font-mono">
                        ₹{fmt(row.cgst)}
                      </td>
                      <td className="border border-border px-3 py-1.5 text-right font-mono">
                        ₹{fmt(row.sgst)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Action Buttons */}
        <section
          className="no-print bg-card rounded-lg shadow-card border border-border p-5"
          data-ocid="actions.section"
        >
          <h2 className="text-lg font-bold text-navy mb-4 flex items-center gap-2">
            <span className="w-1 h-5 bg-orange rounded-full inline-block" />
            Actions
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-ocid="actions.add_button"
              onClick={addRow}
              className="flex items-center gap-2 bg-orange text-white font-semibold px-5 py-2.5 rounded-md hover:opacity-90 transition-opacity text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              Add Row
            </button>
            <button
              type="button"
              data-ocid="actions.export_excel_button"
              onClick={exportExcel}
              className="flex items-center gap-2 bg-hero-blue text-white font-semibold px-5 py-2.5 rounded-md hover:opacity-90 transition-opacity text-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel
            </button>
            <button
              type="button"
              data-ocid="actions.export_json_button"
              onClick={exportJson}
              className="flex items-center gap-2 bg-hero-blue text-white font-semibold px-5 py-2.5 rounded-md hover:opacity-90 transition-opacity text-sm"
            >
              <FileJson className="w-4 h-4" />
              Export JSON
            </button>
            <label
              data-ocid="actions.import_button"
              className="flex items-center gap-2 bg-secondary text-secondary-foreground font-semibold px-5 py-2.5 rounded-md hover:bg-border transition-colors text-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import JSON
              <input
                ref={importRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImport}
                data-ocid="actions.upload_button"
              />
            </label>
            <button
              type="button"
              data-ocid="actions.print_button"
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-secondary text-secondary-foreground font-semibold px-5 py-2.5 rounded-md hover:bg-border transition-colors text-sm"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              data-ocid="actions.clear_button"
              onClick={clearData}
              className="flex items-center gap-2 bg-destructive text-destructive-foreground font-semibold px-5 py-2.5 rounded-md hover:opacity-90 transition-opacity text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Clear Data
            </button>
            <button
              type="button"
              data-ocid="actions.download_button"
              onClick={exportJson}
              className="flex items-center gap-2 bg-secondary text-secondary-foreground font-semibold px-5 py-2.5 rounded-md hover:bg-border transition-colors text-sm"
            >
              <Download className="w-4 h-4" />
              Backup
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="no-print bg-navy text-white/60 text-xs text-center py-4 mt-6">
        © {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-orange hover:text-orange/80 underline"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
