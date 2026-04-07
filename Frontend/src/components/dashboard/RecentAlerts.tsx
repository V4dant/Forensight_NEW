import { Bell } from "lucide-react";

const alerts = [
  { id: 1, type: "IOC Match", message: "Hash match: Cobalt Strike beacon variant", time: "3 min ago", severity: "critical" },
  { id: 2, type: "Anomaly", message: "Unusual outbound traffic spike — 10.0.2.15", time: "8 min ago", severity: "high" },
  { id: 3, type: "Policy", message: "Admin token created outside maintenance window", time: "15 min ago", severity: "high" },
  { id: 4, type: "IOC Match", message: "Known C2 IP contacted: 185.220.xx.xx", time: "22 min ago", severity: "critical" },
  { id: 5, type: "UEBA", message: "Baseline deviation: svc_backup accessing HR share", time: "31 min ago", severity: "medium" },
];

const severityStyles: Record<string, string> = {
  critical: "border-l-destructive",
  high: "border-l-warning",
  medium: "border-l-primary",
};

const typeColors: Record<string, string> = {
  "IOC Match": "text-destructive bg-destructive/10",
  "Anomaly": "text-warning bg-warning/10",
  "Policy": "text-primary bg-primary/10",
  "UEBA": "text-primary bg-primary/10",
};

export const RecentAlerts = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-semibold text-sm">Recent Alerts</h3>
        <p className="text-xs text-muted-foreground">Last 30 minutes</p>
      </div>
      <Bell className="h-4 w-4 text-muted-foreground" />
    </div>
    <div className="space-y-2">
      {alerts.map((a) => (
        <div key={a.id} className={`p-3 rounded-md bg-secondary/50 border-l-2 ${severityStyles[a.severity]} cursor-pointer hover:bg-secondary transition-colors`}>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${typeColors[a.type]}`}>{a.type}</span>
            <span className="text-[10px] text-muted-foreground font-mono ml-auto">{a.time}</span>
          </div>
          <p className="text-sm">{a.message}</p>
        </div>
      ))}
    </div>
  </div>
);
