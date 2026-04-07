import { Server, Globe, Shield, Activity } from "lucide-react";

const systems = [
  { icon: Server, name: "Analytics Engine", status: "Operational", load: "42%", color: "text-success" },
  { icon: Globe, name: "Threat Intel Feed", status: "Syncing", load: "78%", color: "text-primary" },
  { icon: Shield, name: "Evidence Vault", status: "Operational", load: "23%", color: "text-success" },
  { icon: Activity, name: "SOAR Playbooks", status: "Operational", load: "15%", color: "text-success" },
];

export const SystemStatus = () => (
  <div className="glass-card rounded-lg p-5">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="font-semibold text-sm">System Status</h3>
        <p className="text-xs text-muted-foreground">All services</p>
      </div>
      <div className="flex items-center gap-1">
        <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
        <span className="text-[10px] font-mono text-success">ALL OK</span>
      </div>
    </div>
    <div className="space-y-3">
      {systems.map((s) => (
        <div key={s.name} className="flex items-center gap-3 p-3 rounded-md bg-secondary/50">
          <s.icon className={`h-4 w-4 ${s.color}`} />
          <div className="flex-1">
            <p className="text-sm font-medium">{s.name}</p>
            <p className={`text-[10px] font-mono ${s.color}`}>{s.status}</p>
          </div>
          <span className="text-xs font-mono text-muted-foreground">{s.load}</span>
        </div>
      ))}
    </div>
    <div className="mt-4 p-3 rounded-md bg-primary/5 border border-primary/20">
      <p className="text-[10px] font-mono text-primary">MODELS TRAINING: CONTINUOUS</p>
      <p className="text-[10px] font-mono text-primary">INFERENCE LATENCY: &lt;50ms</p>
    </div>
  </div>
);
