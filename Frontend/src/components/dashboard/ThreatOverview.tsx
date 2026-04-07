import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const data = [
  { time: "00:00", threats: 4, resolved: 2 },
  { time: "04:00", threats: 7, resolved: 5 },
  { time: "08:00", threats: 12, resolved: 8 },
  { time: "12:00", threats: 18, resolved: 15 },
  { time: "16:00", threats: 14, resolved: 12 },
  { time: "20:00", threats: 9, resolved: 7 },
  { time: "Now", threats: 12, resolved: 10 },
];

export const ThreatOverview = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-semibold text-sm">Threat Activity (24h)</h3>
        <p className="text-xs text-muted-foreground">Real-time monitoring feed</p>
      </div>
      <span className="text-xs font-mono text-primary px-2 py-1 rounded bg-primary/10">LIVE</span>
    </div>
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="threatGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(174, 72%, 46%)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="hsl(174, 72%, 46%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 18%)" />
        <XAxis dataKey="time" tick={{ fontSize: 10, fill: "hsl(210, 10%, 55%)" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 10, fill: "hsl(210, 10%, 55%)" }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ background: "hsl(210, 18%, 10%)", border: "1px solid hsl(210, 15%, 18%)", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "hsl(180, 10%, 92%)" }}
        />
        <Area type="monotone" dataKey="threats" stroke="hsl(0, 72%, 51%)" fill="url(#threatGrad)" strokeWidth={2} />
        <Area type="monotone" dataKey="resolved" stroke="hsl(174, 72%, 46%)" fill="url(#resolvedGrad)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);
