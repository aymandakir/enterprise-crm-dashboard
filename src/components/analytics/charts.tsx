"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { Deal, PipelineStage } from "@/lib/validation/v2";

interface ChartsProps {
  leads: Deal[];
  stages: PipelineStage[];
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export function LeadsByStageChart({ leads, stages }: ChartsProps) {
  const data = stages.map((stage) => {
    const stageLeads = leads.filter((l) => l.stage_id === stage.id && !l.closed_won);
    return {
      name: stage.name,
      count: stageLeads.length,
      value: stageLeads.reduce((sum, l) => sum + (l.value || 0), 0),
    };
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="name"
          className="text-xs text-muted-foreground"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis className="text-xs text-muted-foreground" />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "0.5rem",
          }}
        />
        <Legend />
        <Bar
          dataKey="count"
          fill="hsl(var(--chart-1))"
          name="Lead Count"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ScoreDistributionChart({ leads }: { leads: Deal[] }) {
  const scoreRanges = [
    { range: "0-30", min: 0, max: 30 },
    { range: "31-60", min: 31, max: 60 },
    { range: "61-100", min: 61, max: 100 },
  ];

  const data = scoreRanges.map((r) => ({
    name: r.range,
    count: leads.filter((l) => (l.score || 50) >= r.min && (l.score || 50) <= r.max).length,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="name"
          className="text-xs text-muted-foreground"
        />
        <YAxis className="text-xs text-muted-foreground" />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "0.5rem",
          }}
        />
        <Bar
          dataKey="count"
          fill="hsl(var(--chart-2))"
          name="Leads"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PipelineValueChart({ leads, stages }: ChartsProps) {
  const data = stages.map((stage) => {
    const stageLeads = leads.filter((l) => l.stage_id === stage.id && !l.closed_won);
    return {
      name: stage.name,
      value: stageLeads.reduce((sum, l) => sum + (l.value || 0), 0),
    };
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="name"
          className="text-xs text-muted-foreground"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis className="text-xs text-muted-foreground" />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "0.5rem",
          }}
          formatter={(value: number | undefined) => `€${(value || 0).toLocaleString()}`}
        />
        <Bar
          dataKey="value"
          fill="hsl(var(--chart-3))"
          name="Pipeline Value (€)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LeadsByStagePieChart({ leads, stages }: ChartsProps) {
  const data = stages.map((stage, index) => {
    const stageLeads = leads.filter((l) => l.stage_id === stage.id && !l.closed_won);
    return {
      name: stage.name,
      value: stageLeads.length,
      color: COLORS[index % COLORS.length],
    };
  });

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) =>
            `${name} ${((percent || 0) * 100).toFixed(0)}%`
          }
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "0.5rem",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

