const tactics = [
  { name: "Initial Access", techniques: 3, active: 2 },
  { name: "Execution", techniques: 5, active: 3 },
  { name: "Persistence", techniques: 4, active: 1 },
  { name: "Priv Escalation", techniques: 3, active: 2 },
  { name: "Defense Evasion", techniques: 6, active: 1 },
  { name: "Discovery", techniques: 4, active: 3 },
  { name: "Lateral Movement", techniques: 3, active: 2 },
  { name: "Collection", techniques: 2, active: 1 },
  { name: "Exfiltration", techniques: 2, active: 0 },
  { name: "Impact", techniques: 3, active: 2 },
];

export const MitreHeatmap = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="mb-4">
      <h3 className="font-semibold text-sm">MITRE ATT&CK Coverage</h3>
      <p className="text-xs text-muted-foreground">Active technique detections</p>
    </div>
    <div className="space-y-2">
      {tactics.map((t) => {
        const pct = (t.active / t.techniques) * 100;
        return (
          <div key={t.name}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs truncate">{t.name}</span>
              <span className="text-[10px] font-mono text-muted-foreground">{t.active}/{t.techniques}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  background: pct > 60 ? "hsl(0, 72%, 51%)" : pct > 30 ? "hsl(38, 92%, 50%)" : "hsl(174, 72%, 46%)",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
