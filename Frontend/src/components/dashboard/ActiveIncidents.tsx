import { AlertTriangle, ChevronRight } from "lucide-react";

const incidents = [
  { id: "INC-2847", severity: "CRITICAL", title: "Ransomware Detected — HR-Server-04", time: "12 min ago", status: "Active" },
  { id: "INC-2846", severity: "HIGH", title: "Lateral Movement via SMB — DC-01", time: "34 min ago", status: "Investigating" },
  { id: "INC-2845", severity: "MEDIUM", title: "Suspicious PowerShell Execution", time: "1h ago", status: "Contained" },
  { id: "INC-2844", severity: "HIGH", title: "C2 Beacon Detected — WS-Finance-12", time: "2h ago", status: "Investigating" },
  { id: "INC-2843", severity: "LOW", title: "Failed Login Brute Force — VPN Gateway", time: "3h ago", status: "Monitoring" },
];

const severityColors: Record<string, string> = {
  CRITICAL: "bg-destructive/20 text-destructive border-destructive/30",
  HIGH: "bg-warning/20 text-warning border-warning/30",
  MEDIUM: "bg-primary/20 text-primary border-primary/30",
  LOW: "bg-muted text-muted-foreground border-border",
};

const statusColors: Record<string, string> = {
  Active: "text-destructive",
  Investigating: "text-warning",
  Contained: "text-primary",
  Monitoring: "text-muted-foreground",
};

export const ActiveIncidents = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-semibold text-sm">Active Incidents</h3>
        <p className="text-xs text-muted-foreground">5 incidents requiring attention</p>
      </div>
      <AlertTriangle className="h-4 w-4 text-warning" />
    </div>
    <div className="space-y-2">
      {incidents.map((inc) => (
        <div key={inc.id} className="flex items-center gap-3 p-3 rounded-md bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group">
          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${severityColors[inc.severity]}`}>
            {inc.severity}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{inc.title}</p>
            <p className="text-[10px] text-muted-foreground font-mono">{inc.id} • {inc.time}</p>
          </div>
          <span className={`text-[10px] font-mono ${statusColors[inc.status]}`}>{inc.status}</span>
          <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      ))}
    </div>
  </div>
);
