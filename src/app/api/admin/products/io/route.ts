import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { paiseToRupees, rupeesToPaise } from "@/lib/money";
import { safeCsvCell } from "@/lib/utils";

export async function GET(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const products = await db.listProducts();

  const headers = [
    "Name",
    "SKU",
    "Barcode",
    "Category",
    "Price (INR)",
    "Purchase Price (INR)",
    "Discount Type",
    "Discount Value",
    "GST %",
    "Stock Qty",
    "Min Stock",
    "Featured",
    "Active",
  ];

  if (format === "csv") {
    const lines = [
      headers.map(safeCsvCell).join(","),
      ...products.map((p) =>
        [
          p.name,
          p.sku,
          p.barcode || "",
          p.category?.name || "",
          paiseToRupees(p.price_paise).toFixed(2),
          paiseToRupees(p.purchase_price_paise).toFixed(2),
          p.discount_type,
          p.discount_type === "flat" ? paiseToRupees(p.discount_value) : p.discount_value,
          p.gst_percent,
          p.stock_qty,
          p.min_stock_qty,
          p.is_featured ? "YES" : "NO",
          p.is_active ? "YES" : "NO",
        ]
          .map(safeCsvCell)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="nila-products.csv"',
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Products");
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  for (const p of products) {
    ws.addRow([
      p.name,
      p.sku,
      p.barcode || "",
      p.category?.name || "",
      paiseToRupees(p.price_paise),
      paiseToRupees(p.purchase_price_paise),
      p.discount_type,
      p.discount_type === "flat" ? paiseToRupees(p.discount_value) : p.discount_value,
      Number(p.gst_percent),
      p.stock_qty,
      p.min_stock_qty,
      p.is_featured ? "YES" : "NO",
      p.is_active ? "YES" : "NO",
    ]);
  }
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="nila-products.xlsx"',
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin(["super_admin"]);
  if (auth.error) return auth.error;
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Attach a CSV or Excel (.xlsx) file." }, { status: 400 });
    }
    const categories = await db.listCategories(false);
    const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

    const rows: Record<string, string>[] = [];
    if (file.name.toLowerCase().endsWith(".csv")) {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) return NextResponse.json({ error: "CSV has no data rows." }, { status: 400 });
      const parseLine = (line: string) => {
        const res: string[] = [];
        let cur = "";
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"' && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else if (ch === '"') {
            inQuotes = !inQuotes;
          } else if (ch === "," && !inQuotes) {
            res.push(cur.trim());
            cur = "";
          } else {
            cur += ch;
          }
        }
        res.push(cur.trim());
        return res;
      };
      const hdr = parseLine(lines[0]).map((h) => h.toLowerCase());
      for (let i = 1; i < lines.length; i++) {
        const cols = parseLine(lines[i]);
        const obj: Record<string, string> = {};
        hdr.forEach((h, idx) => (obj[h] = cols[idx] || ""));
        rows.push(obj);
      }
    } else {
      const wb = new ExcelJS.Workbook();
      const buf = Buffer.from(await file.arrayBuffer());
      await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
      const ws = wb.worksheets[0];
      if (!ws) return NextResponse.json({ error: "Empty workbook." }, { status: 400 });
      const hdr: string[] = [];
      ws.getRow(1).eachCell((cell, colNumber) => {
        hdr[colNumber - 1] = String(cell.value ?? "").trim().toLowerCase();
      });
      ws.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const obj: Record<string, string> = {};
        hdr.forEach((h, idx) => {
          obj[h] = String(row.getCell(idx + 1).value ?? "").trim();
        });
        if (obj["name"] || obj["sku"]) rows.push(obj);
      });
    }

    let imported = 0;
    const errors: string[] = [];
    for (const r of rows) {
      const name = r["name"];
      const sku = r["sku"];
      if (!name || !sku) {
        errors.push(`Skipped row missing name/SKU`);
        continue;
      }
      try {
        const catId = catByName.get((r["category"] || "").toLowerCase()) || null;
        const discType = (["none", "percent", "flat"].includes((r["discount type"] || "").toLowerCase())
          ? r["discount type"].toLowerCase()
          : "none") as "none" | "percent" | "flat";
        const discValRaw = Number(r["discount value"] || 0);
        await db.createProduct({
          name,
          sku,
          barcode: r["barcode"] || null,
          category_id: catId,
          price_paise: rupeesToPaise(r["price (inr)"] || r["price"] || 0),
          purchase_price_paise: rupeesToPaise(r["purchase price (inr)"] || r["purchase price"] || 0),
          discount_type: discType,
          discount_value: discType === "flat" ? rupeesToPaise(discValRaw) : Math.round(discValRaw),
          gst_percent: Number(r["gst %"] || r["gst"] || 12),
          stock_qty: Math.max(0, Math.round(Number(r["stock qty"] || r["stock"] || 0))),
          min_stock_qty: Math.max(0, Math.round(Number(r["min stock"] || 5))),
          unit: "pcs",
          is_featured: ["yes", "true", "1"].includes((r["featured"] || "").toLowerCase()),
          is_active: !["no", "false", "0"].includes((r["active"] || "yes").toLowerCase()),
          tags: [],
          adminId: auth.session.sub,
        });
        imported++;
      } catch (e) {
        errors.push(`${sku}: ${e instanceof Error ? e.message : "Failed"}`);
      }
    }

    return NextResponse.json({ imported, totalRows: rows.length, errors });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import failed" },
      { status: 400 }
    );
  }
}
