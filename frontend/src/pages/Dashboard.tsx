import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Card from "../components/Card";
import PageHeader from "../components/PageHeader";
import { EmptyState } from "../components/StateViews";
import { activity, campaigns, channelStatus, engagement, formatDate, languageReach } from "../data/mock";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const active = campaigns.filter((c) => ["In Review", "Approved", "Scheduled"].includes(c.status)).length;
  const upcoming = campaigns
    .filter((c) => c.status === "Scheduled")
    .sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));
  const sent = campaigns.reduce((n, c) => n + c.sent, 0);
  const delivered = campaigns.reduce((n, c) => n + c.delivered, 0);
  const rate = sent ? Math.round((delivered / sent) * 100) : 0;
  const maxReach = Math.max(...languageReach.map((l) => l.reach));

  const stats = [
    { label: "Active campaigns", value: active },
    { label: "Scheduled", value: upcoming.length },
    { label: "Reach delivered", value: delivered.toLocaleString("en-IN") },
    { label: "Delivery rate", value: `${rate}%` },
  ];

  return (
    <div>
      <PageHeader title={`${greeting()}`} subtitle={today} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-muted">{s.label}</p>
          <p className="mt-3 font-serif text-4xl font-semibold">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-xl font-semibold">Engagement, last six months</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={engagement}>
                <CartesianGrid stroke="#e8e0d0" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={40} />
                <Tooltip />
                <Area type="monotone" dataKey="opens" name="Opens" stroke="#1f5d46" fill="#e3efe8" strokeWidth={2} />
                <Area type="monotone" dataKey="clicks" name="Clicks" stroke="#c4623f" fill="#f8e6dd" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-xl font-semibold">Language reach</h2>
          <div className="mt-4 space-y-3">
            {languageReach.map((l) => (
              <div key={l.language}>
                <div className="flex justify-between text-sm">
                  <span>{l.language}</span>
                  <span className="text-muted">{l.reach.toLocaleString("en-IN")}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line">
                  <div className="h-2 rounded-full bg-brand" style={{ width: `${(l.reach / maxReach) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="text-xl font-semibold">Channel status</h2>
          <ul className="mt-3 divide-y divide-line">
            {channelStatus.map((c) => (
              <li key={c.name} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted">{c.detail}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    c.mode === "Live" ? "bg-brand-soft text-brand" : "bg-clay-soft text-clay"
                  }`}
                >
                  {c.mode}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-xl font-semibold">Upcoming scheduled</h2>
          {upcoming.length === 0 ? (
            <div className="mt-3"><EmptyState title="Nothing scheduled" hint="Schedule an approved campaign to see it here." /></div>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcoming.map((c) => (
                <li key={c.id} className="py-2.5">
                  <Link to="/campaigns" className="text-sm font-medium hover:text-brand">{c.title}</Link>
                  <p className="text-xs text-muted">{formatDate(c.scheduledAt)} | {c.audienceSize.toLocaleString("en-IN")} recipients</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <ul className="mt-3 divide-y divide-line">
            {activity.map((a) => (
              <li key={a.id} className="py-2.5">
                <p className="text-sm">{a.text}</p>
                <p className="text-xs text-muted">{a.time}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
