const events = [
  { time: "14:23:01", event: "Initial Access — Phishing email opened", type: "access", severity: "high" },
  { time: "14:23:45", event: "Execution — Macro payload executed", type: "execution", severity: "critical" },
  { time: "14:24:12", event: "Persistence — Registry run key added", type: "persistence", severity: "high" },
  { time: "14:26:33", event: "Discovery — Network enumeration detected", type: "discovery", severity: "medium" },
  { time: "14:28:07", event: "Lateral Movement — SMB to DC-01", type: "lateral", severity: "critical" },
  { time: "14:31:44", event: "Collection — Shadow copy deletion", type: "collection", severity: "critical" },
  { time: "14:32:01", event: "Impact — File encryption started", type: "impact", severity: "critical" },
];

const severityDot: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-primary",
};

export const AttackTimeline = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-semibold text-sm">Attack Timeline — INC-2847</h3>
        <p className="text-xs text-muted-foreground">AI-reconstructed kill chain</p>
      </div>
      <span className="text-[10px] font-mono text-destructive px-2 py-1 rounded bg-destructive/10">RANSOMWARE</span>
    </div>
    <div className="relative">
      <div className="absolute left-[5px] top-2 bottom-2 w-[2px] bg-border" />
      <div className="space-y-3">
        {events.map((e, i) => (
          <div key={i} className="flex items-start gap-3 pl-4 relative">
            <div className={`absolute left-0 top-1.5 w-3 h-3 rounded-full ${severityDot[e.severity]} ring-2 ring-background`} />
            <div>
              <p className="text-xs font-mono text-muted-foreground">{e.time}</p>
              <p className="text-sm">{e.event}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
