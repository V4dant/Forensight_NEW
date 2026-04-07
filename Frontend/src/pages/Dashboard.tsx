import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, LogOut, Bell, Search, AlertTriangle, ShieldCheck, Clock, Target, FileText, Zap, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThreatOverview } from "@/components/dashboard/ThreatOverview";
import { ActiveIncidents } from "@/components/dashboard/ActiveIncidents";
import { AttackTimeline } from "@/components/dashboard/AttackTimeline";
import { MitreHeatmap } from "@/components/dashboard/MitreHeatmap";
import { SystemStatus } from "@/components/dashboard/SystemStatus";
import { RecentAlerts } from "@/components/dashboard/RecentAlerts";
import { AnalyzeAlert } from "@/components/dashboard/AnalyzeAlert";
import { FlowMlDetect } from "@/components/dashboard/FlowMlDetect";
import { PolicyEditor } from "@/components/dashboard/PolicyEditor";
import { useAuth } from "@/contexts/AuthContext";

const Dashboard = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  if (loading || !user) return null;

  const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Analyst";
  const role = "Security Analyst";

  return (
    <div className="min-h-screen bg-background">
      {/* Top Nav */}
      <header className="sticky top-0 z-50 glass-card border-b border-border/50">
        <div className="flex items-center justify-between h-14 px-6">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <span className="font-bold text-sm tracking-tight">FOREN<span className="text-primary">SIGHT</span></span>
            </div>
            <div className="hidden md:flex items-center gap-1 ml-4">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs font-mono text-muted-foreground">SYSTEM ONLINE</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search threats, IOCs..." className="pl-9 w-64 h-8 bg-secondary border-border text-sm" />
            </div>
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
              <Bell className="h-4 w-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
            </Button>
            <div className="flex items-center gap-2 pl-3 border-l border-border">
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-xs font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
              </div>
              <div className="hidden md:block">
                <p className="text-xs font-medium leading-none">{displayName}</p>
                <p className="text-[10px] text-muted-foreground">{role}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive ml-1">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        <div className="glass-card rounded-xl p-6 mb-6 glow-border">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-1">Welcome back, {displayName}</h1>
              <p className="text-muted-foreground text-sm">
                Here's your security posture overview. <span className="text-primary font-mono text-xs">Last scan: 2 min ago</span>
              </p>
            </div>
            <div className="hidden md:flex gap-3">
              <Button size="sm" variant="outline" className="gap-2 border-border hover:bg-secondary">
                <FileText className="h-4 w-4" /> Generate Report
              </Button>
              <Button size="sm" className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <Zap className="h-4 w-4" /> Run Scan
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard icon={AlertTriangle} label="Active Threats" value="12" change="-3" trend="down" color="destructive" />
          <StatCard icon={ShieldCheck} label="Resolved Today" value="47" change="+8" trend="up" color="success" />
          <StatCard icon={Clock} label="Avg Response" value="4.2m" change="-12%" trend="down" color="primary" />
          <StatCard icon={Target} label="IOCs Matched" value="1,847" change="+124" trend="up" color="warning" />
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-4">
          <div className="lg:col-span-2"><ThreatOverview /></div>
          <div><SystemStatus /></div>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-4">
          <ActiveIncidents />
          <RecentAlerts />
          <AnalyzeAlert />
        </div>

        <div className="grid lg:grid-cols-2 gap-4 mb-4">
          <PolicyEditor />
          <FlowMlDetect />
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2"><AttackTimeline /></div>
          <div><MitreHeatmap /></div>
        </div>
      </main>
    </div>
  );
};

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  color: string;
}

const StatCard = ({ icon: Icon, label, value, change, trend, color }: StatCardProps) => {
  const colorMap: Record<string, string> = {
    destructive: "text-destructive",
    success: "text-success",
    primary: "text-primary",
    warning: "text-warning",
  };
  return (
    <div className="glass-card rounded-lg p-4 hover:glow-border transition-all">
      <div className="flex items-center justify-between mb-2">
        <Icon className={`h-5 w-5 ${colorMap[color]}`} />
        <div className="flex items-center gap-1 text-xs">
          {trend === "up" ? <TrendingUp className="h-3 w-3 text-success" /> : <TrendingDown className="h-3 w-3 text-primary" />}
          <span className={trend === "up" ? "text-success" : "text-primary"}>{change}</span>
        </div>
      </div>
      <p className={`text-2xl font-black font-mono ${colorMap[color]}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
};

export default Dashboard;
