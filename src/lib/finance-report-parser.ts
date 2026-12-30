export type FinanceGrid = unknown[][];
export type FinanceCategory = "pendapatan" | "rutin" | "non_rutin" | "kasbon";

export type FinanceReportData = {
  periode: string;
  saldo_awal: number;
  saldo_aktual: number | null;
  items: Array<{
    kategori: FinanceCategory;
    urutan: number;
    keterangan: string;
    debet: number;
    kredit: number;
  }>;
  ipl: Array<{ blok: string; sudah_bayar: boolean; nilai: number }>;
};

const MONTHS: Record<string, string> = {
  januari: "01",
  pebruari: "02",
  februari: "02",
  maret: "03",
  april: "04",
  mei: "05",
  juni: "06",
  juli: "07",
  agustus: "08",
  september: "09",
  oktober: "10",
  nopember: "11",
  november: "11",
  desember: "12",
};

const sections: Array<{
  category: FinanceCategory;
  start: string;
  end: string;
  debit: boolean;
  credit: boolean;
}> = [
  { category: "pendapatan", start: "SALDO AWAL", end: "TOTAL PENDAPATAN", debit: false, credit: true },
  { category: "rutin", start: "PENGELUARAN RUTIN", end: "TOTAL PENGELUARAN RUTIN", debit: true, credit: false },
  { category: "non_rutin", start: "PENGELUARAN NON RUTIN", end: "TOTAL PENGELUARAN NON RUTIN", debit: true, credit: false },
  { category: "kasbon", start: "PENGELUARAN KASBON", end: "TOTAL KASBON", debit: true, credit: true },
];

const clean = (value: unknown) =>
  value == null ? "" : String(value).replace(/\s+/g, " ").trim();
const squash = (value: unknown) => clean(value).toUpperCase().replace(/ /g, "");
const blank = (value: unknown) => value == null || (typeof value === "string" && value.trim() === "");
const cell = (grid: FinanceGrid, row: number, column: number) => grid[row - 1]?.[column];

function amount(value: unknown): number | null {
  if (blank(value)) return 0;
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function findRow(grid: FinanceGrid, label: string, column: number, errors: string[]) {
  const rows = grid.flatMap((row, index) => squash(row[column]) === squash(label) ? [index + 1] : []);
  if (rows.length !== 1) {
    errors.push(`label "${label}" ${rows.length === 0 ? "tidak ditemukan" : "muncul lebih dari sekali"} di kolom ${String.fromCharCode(65 + column)}`);
    return null;
  }
  return rows[0];
}

export function parseFinanceReport(input: {
  laporan: FinanceGrid;
  ipl: FinanceGrid;
  fileName: string;
}): { data: FinanceReportData | null; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const title = /([A-Za-z]+)\s+(\d{4})$/.exec(clean(cell(input.laporan, 1, 0)));
  const month = title ? MONTHS[title[1].toLowerCase()] : undefined;
  if (!title || !month) {
    errors.push('A1: judul harus diakhiri "<Bulan> <Tahun>"');
  }
  const periode = title && month ? `${title[2]}-${month}` : null;
  const filePeriod = /^(\d{4})(0[1-9]|1[0-2])_lapkeugko\.xlsx$/.exec(input.fileName);
  if (periode && filePeriod && periode !== `${filePeriod[1]}-${filePeriod[2]}`) {
    errors.push("nama file dan judul A1 menunjuk periode berbeda");
  }

  const items: FinanceReportData["items"] = [];
  const totals: Partial<Record<FinanceCategory, { debit: number; credit: number }>> = {};
  let saldoAwal: number | null = null;
  let iplIncome: number | null = null;

  for (const section of sections) {
    if (
      section.category === "kasbon" &&
      !input.laporan.some((row) =>
        squash(row[2]) === squash(section.start) || squash(row[2]) === squash(section.end),
      )
    ) {
      continue;
    }

    const start = findRow(input.laporan, section.start, 2, errors);
    const end = findRow(input.laporan, section.end, 2, errors);
    if (start === null || end === null) continue;
    if (end <= start) {
      errors.push(`seksi ${section.category}: baris total harus di bawah baris pembuka`);
      continue;
    }

    const sum = { debit: 0, credit: 0 };
    for (let row = start + 1; row < end; row++) {
      const description = clean(cell(input.laporan, row, 2));
      const debit = amount(cell(input.laporan, row, 3));
      const credit = amount(cell(input.laporan, row, 4));
      if (debit === null) errors.push(`baris ${row} kolom D: nominal harus angka bulat >= 0`);
      if (credit === null) errors.push(`baris ${row} kolom E: nominal harus angka bulat >= 0`);
      if (debit === null || credit === null) continue;
      sum.debit += debit;
      sum.credit += credit;

      if (section.category === "pendapatan" && row === start + 1) {
        iplIncome = credit;
        if (debit !== 0) errors.push(`baris ${row} kolom D: baris Iuran IPL tidak boleh punya debet`);
        if (!/^IURAN IPL/i.test(description)) warnings.push(`baris ${row}: slot pertama pendapatan bukan "Iuran IPL ..."`);
        continue;
      }
      if (!section.debit && debit !== 0) errors.push(`baris ${row} kolom D: ${section.category} tidak boleh diisi di debet`);
      if (!section.credit && credit !== 0) errors.push(`baris ${row} kolom E: ${section.category} tidak boleh diisi di kredit`);
      if (debit === 0 && credit === 0) {
        if (description) warnings.push(`baris ${row}: keterangan tanpa nominal dilewati`);
        continue;
      }
      if (!description) warnings.push(`baris ${row}: nominal dengan keterangan kosong`);
      if (description.length > 200) warnings.push(`baris ${row}: keterangan dipotong menjadi 200 karakter`);
      items.push({
        kategori: section.category,
        urutan: row - start,
        keterangan: (description || "(tanpa keterangan)").slice(0, 200),
        debet: debit,
        kredit: credit,
      });
    }
    totals[section.category] = sum;
    const checks: Array<[number, number]> = [];
    if (section.debit) checks.push([3, sum.debit]);
    if (section.credit) checks.push([4, sum.credit]);
    for (const [column, expected] of checks) {
      if (amount(cell(input.laporan, end, column)) !== expected) {
        errors.push(`${section.end} (${String.fromCharCode(65 + column)}${end}) tidak sama dengan jumlah baris di atasnya`);
      }
    }
    if (section.category === "pendapatan") {
      const opening = cell(input.laporan, start, 4);
      if (typeof opening === "number" && Number.isSafeInteger(opening)) saldoAwal = opening;
      else errors.push(`E${start}: saldo awal harus angka bulat`);
    }
  }

  const iplGrid = input.ipl;
  if (squash(iplGrid[0]?.[0]) !== "BLOK" || squash(iplGrid[0]?.[2]) !== "VALUE") {
    errors.push('listPembayaran: header baris 1 harus "Blok" (kolom A) dan "Value" (kolom C)');
  }
  const ipl: FinanceReportData["ipl"] = [];
  const seen = new Set<string>();
  for (let index = 1; index < iplGrid.length; index++) {
    const [rawBlock, rawMark, rawAmount] = iplGrid[index];
    if (blank(rawBlock) && blank(rawMark) && blank(rawAmount)) continue;
    const block = clean(rawBlock).toUpperCase();
    if (!block) {
      errors.push(`listPembayaran baris ${index + 1} kolom A: blok kosong`);
      continue;
    }
    if (seen.has(block)) {
      errors.push(`listPembayaran baris ${index + 1} kolom A: blok duplikat`);
      continue;
    }
    seen.add(block);
    const mark = clean(rawMark).replace(/\uFE0F/g, "");
    if (mark !== "" && mark !== "✅") {
      errors.push(`listPembayaran baris ${index + 1} kolom B: isi harus kosong atau centang saja`);
      continue;
    }
    const value = amount(rawAmount);
    if (value === null) {
      errors.push(`listPembayaran baris ${index + 1} kolom C: nilai harus angka bulat >= 0`);
      continue;
    }
    ipl.push({ blok: block, sudah_bayar: mark === "✅", nilai: value });
  }
  if (ipl.length === 0) errors.push("listPembayaran: tidak ada data blok");
  const iplTotal = ipl.filter((entry) => entry.sudah_bayar).reduce((sum, entry) => sum + entry.nilai, 0);
  if (iplIncome !== null && ipl.length > 0 && iplIncome !== iplTotal) {
    errors.push("nilai baris Iuran IPL tidak sama dengan total centang di listPembayaran");
  }

  let saldoAktual: number | null = null;
  const actualRows = input.laporan.flatMap((row, index) => squash(row[3]) === "SALDOIPL(ACTUAL)" ? [index + 1] : []);
  if (actualRows.length !== 1) {
    warnings.push('label "SALDO IPL(actual)" tidak ditemukan; saldo aktual tidak disimpan');
  } else {
    const actual = cell(input.laporan, actualRows[0], 4);
    if (!blank(actual) && typeof actual === "number" && Number.isSafeInteger(actual)) saldoAktual = actual;
    else if (!blank(actual)) errors.push(`E${actualRows[0]}: saldo aktual harus angka bulat`);
  }

  const endingRows = input.laporan.flatMap((row, index) => squash(row[2]) === "SALDOAKHIR" ? [index + 1] : []);
  const income = totals.pendapatan;
  const regular = totals.rutin;
  const nonRegular = totals.non_rutin;
  const cashAdvance = totals.kasbon ?? { debit: 0, credit: 0 };
  if (endingRows.length === 1 && saldoAwal !== null && income && regular && nonRegular) {
    const expected = saldoAwal + income.credit - regular.debit - nonRegular.debit - cashAdvance.debit + cashAdvance.credit;
    const written = cell(input.laporan, endingRows[0], 4);
    if (typeof written === "number" && written !== expected) {
      warnings.push(`saldo akhir di sheet (E${endingRows[0]}) berbeda dari hasil hitungan`);
    }
  }

  if (errors.length > 0 || periode === null || saldoAwal === null) {
    return { data: null, errors, warnings };
  }
  return {
    data: { periode, saldo_awal: saldoAwal, saldo_aktual: saldoAktual, items, ipl },
    errors,
    warnings,
  };
}
