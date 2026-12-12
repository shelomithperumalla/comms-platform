import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
// IMPORTANT: copy the exact import line your other pages use for the API client
import { api } from "../api/client";

// IMPORTANT: use the same style as your other pages (e.g. "/campaigns/" or "/api/campaigns/")
const ENDPOINT = "/analytics/overview/";

type CampaignRow = {
  id: number;
  title: string;
  status: string;
  total: number;
  sent: number;
  failed: number;
  opened: number;
  clicked: number;
  open_rate: number;
  click_rate: number;
  feedback: number;
  positive: number;
  neutral: number;
  negative: number;
  average_score: number | null;
};

type Overview = {
  totals: {
    campaigns: number;
    deliveries: number;
    sent: number;
    failed: number;
    delivery_rate: number;
    opened: number;
    clicked: number;
    open_rate: number;
    click_rate: number;
    feedback: number;
    average_sentiment: number | null;
  };
  sentiment: { positive: number; neutral: number; negative: number };
  by_channel: { channel: string; total: number; sent: number; failed: number }[];
  campaigns: CampaignRow[];
};

const SENTIMENT_COLORS = {
  positive: "#2f6b4f",
  neutral: "#9ca3af",
  negative: "#b45a3c",
};

function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-stone-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(ENDPOINT)
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load analytics. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="p-6 text-stone-500">Loading analytics...</p>;
  if (error) return <p className="p-6 text-orange-700">{error}</p>;
  if (!data) return null;

  const { totals, sentiment, campaigns } = data;
  const sentimentData = [
    { name: "Positive", value: sentiment.positive, color: SENTIMENT_COLORS.positive },
    { name: "Neutral", value: sentiment.neutral, color: SENTIMENT_COLORS.neutral },
    { name: "Negative", value: sentiment.negative, color: SENTIMENT_COLORS.negative },
  ];
  const sentimentTotal = sentiment.positive + sentiment.neutral + sentiment.negative;
  const chartRows = campaigns
    .filter((c) => c.total > 0)
    .map((c) => ({ name: c.title, Sent: c.sent, Opened: c.opened, Clicked: c.clicked }));

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Delivery &amp; analytics</h1>
        <p className="text-sm text-stone-500">How your campaigns performed and how people responded.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Messages sent" value={totals.sent} hint={`${totals.delivery_rate}% delivery rate`} />
        <StatCard label="Failed" value={totals.failed} />
        <StatCard label="Open rate" value={`${totals.open_rate}%`} hint={`${totals.opened} opened`} />
        <StatCard label="Click rate" value={`${totals.click_rate}%`} hint={`${totals.clicked} clicked`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-medium text-stone-900">Campaign performance</h2>
          {chartRows.length === 0 ? (
            <p className="text-sm text-stone-500">No deliveries yet. Send a campaign to see results.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartRows}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Sent" fill="#2f6b4f" />
                  <Bar dataKey="Opened" fill="#b45a3c" />
                  <Bar dataKey="Clicked" fill="#9ca3af" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <h2 className="mb-1 font-medium text-stone-900">Feedback sentiment</h2>
          <p className="mb-3 text-xs text-stone-400">
            {totals.feedback} responses
            {totals.average_sentiment !== null && ` · average score ${totals.average_sentiment}`}
          </p>
          {sentimentTotal === 0 ? (
            <p className="text-sm text-stone-500">No scored feedback yet.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sentimentData} dataKey="value" nameKey="name" outerRadius={80} label>
                    {sentimentData.map((s) => (
                      <Cell key={s.name} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-medium text-stone-900">By campaign</h2>
        {campaigns.length === 0 ? (
          <p className="text-sm text-stone-500">No campaigns yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-stone-500">
                <tr>
                  <th className="py-2 pr-4">Campaign</th>
                  <th className="pr-4">Status</th>
                  <th className="pr-4">Sent</th>
                  <th className="pr-4">Failed</th>
                  <th className="pr-4">Open rate</th>
                  <th className="pr-4">Click rate</th>
                  <th className="pr-4">Feedback</th>
                  <th>Avg sentiment</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-t border-stone-100">
                    <td className="py-2 pr-4 font-medium text-stone-900">{c.title}</td>
                    <td className="pr-4 capitalize">{c.status}</td>
                    <td className="pr-4">{c.sent}</td>
                    <td className="pr-4">{c.failed}</td>
                    <td className="pr-4">{c.open_rate}%</td>
                    <td className="pr-4">{c.click_rate}%</td>
                    <td className="pr-4">{c.feedback}</td>
                    <td>{c.average_score ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}