"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function FinanceChart({
  income,
  expense,
}: {
  income: number;
  expense: number;
}) {
  const data = [
    { name: "Pendapatan", value: income, fill: "#668a5b" },
    { name: "Pengeluaran", value: expense, fill: "#f47b20" },
  ];

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip formatter={(value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value))} />
          <Bar dataKey="value" radius={[12, 12, 2, 2]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
