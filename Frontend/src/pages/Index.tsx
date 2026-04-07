import { Link } from "react-router-dom";
import { Shield, Activity, Clock, FileText, Zap, Globe, ChevronRight, Eye, Brain, Target } from "lucide-react";
import { Button } from "@/components/ui/button";

const stats = [
  { label: "AVG MTTR REDUCTION", value: "60%", color: "text-primary" },
  { label: "DETECTION TIME", value: "5 min", color: "text-success" },
  { label: "AVG BREACH COST SAVED", value: "$4.45M", color: "text-warning" },
  { label: "GLOBAL TALENT GAP", value: "3.4M", color: "text-destructive" },
];

const features = [
  { icon: Clock, title: "Interactive Timeline", desc: "AI reconstructs the attack story chronologically, highlighting lateral movement and dwell time." },
  { icon: Shield, title: "Auto-Chain of Custody", desc: "Every artifact is hashed, timestamped, and logged in a tamper-proof ledger." },
  { icon: Target, title: "MITRE ATT&CK Mapping", desc: "Automatically maps observed behaviors to TTPs for adversary context." },
  { icon: FileText, title: "One-Click Reporting", desc: "Generate regulator-ready executive summaries and technical forensic reports instantly." },
  { icon: Globe, title: "Open Integrations", desc: "Ingests data from any EDR, SIEM, or Cloud Log with API support." },
  { icon: Zap, title: "Flexible Deployment", desc: "Available as secure SaaS, On-Premise, or Air-Gapped environments." },
];

const aiCapabilities = [
  { icon: Brain, title: "Anomaly Detection", desc: "Isolation Forests and Autoencoders establish baselines and catch zero-day behaviors." },
  { icon: Activity, title: "Temporal Modeling", desc: "Analyzes event sequences to reconstruct attack paths and identify slow attacks." },
  { icon: Eye, title: "LLM Analyst Copilot", desc: "Natural language queries and auto-drafted incident narratives." },
  { icon: Target, title: "IOC Enrichment", desc: "Auto-enriches hashes, IPs, and domains with threat intel and sandbox verdicts." },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background cyber-grid">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass-card border-b border-border/50">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold tracking-tight">
              FOREN<span className="text-primary">SIGHT</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                Sign In
              </Button>
            </Link>
            <Link to="/auth?tab=signup">
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute inset-0" style={{ background: "var(--gradient-glow)" }} />
        <div className="container mx-auto relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/5 mb-6 animate-fade-in">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs font-mono text-primary">SYSTEM ONLINE — V 2.0.4</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-4 animate-slide-up">
              FOREN<span className="text-gradient">SIGHT</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-2 animate-slide-up" style={{ animationDelay: "0.1s" }}>
              AI-Powered Digital Forensics & Incident Response
            </p>
            <div className="space-y-1 my-6 border-l-2 border-primary pl-4 animate-slide-up" style={{ animationDelay: "0.2s" }}>
              <p className="text-foreground font-medium">See the breach.</p>
              <p className="text-primary font-medium">Reconstruct the truth.</p>
              <p className="text-primary font-medium">Respond with AI speed.</p>
            </div>
            <div className="flex gap-3 animate-slide-up" style={{ animationDelay: "0.3s" }}>
              <Link to="/auth?tab=signup">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
                  Start Free Trial <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth">
                <Button size="lg" variant="outline" className="border-border hover:bg-secondary">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 px-6 border-y border-border/50">
        <div className="container mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className={`text-3xl md:text-4xl font-black font-mono ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground font-mono mt-1 tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="container mx-auto">
          <p className="text-xs font-mono text-primary tracking-widest mb-2">SOLUTION OVERVIEW</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">The First Unified DFIR Platform</h2>
          <p className="text-muted-foreground max-w-2xl mb-12">
            Shatter the silos between detection and response. ForenSight unifies real-time monitoring with deep-dive forensics in a single pane of glass.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => (
              <div key={f.title} className="glass-card rounded-lg p-6 hover:glow-border transition-all duration-300 group">
                <f.icon className="h-8 w-8 text-primary mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Engine */}
      <section className="py-20 px-6 border-t border-border/50">
        <div className="container mx-auto">
          <p className="text-xs font-mono text-primary tracking-widest mb-2">INTELLIGENCE ENGINE V2.0</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">AI Capabilities That Accelerate DFIR</h2>
          <p className="text-muted-foreground max-w-2xl mb-12">
            Machine learning models tuned for security telemetry to reduce noise and automate expert workflows.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {aiCapabilities.map((c) => (
              <div key={c.title} className="glass-card rounded-lg p-6 hover:glow-border transition-all duration-300">
                <c.icon className="h-6 w-6 text-primary mb-3" />
                <h3 className="font-semibold mb-1">{c.title}</h3>
                <p className="text-sm text-muted-foreground">{c.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-8 mt-8 text-center">
            <div className="glass-card rounded-lg px-6 py-4">
              <p className="text-xs text-muted-foreground font-mono">MODELS TRAINING</p>
              <p className="text-primary font-bold font-mono">CONTINUOUS</p>
            </div>
            <div className="glass-card rounded-lg px-6 py-4">
              <p className="text-xs text-muted-foreground font-mono">INFERENCE LATENCY</p>
              <p className="text-primary font-bold font-mono">&lt;50ms</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 border-t border-border/50">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to transform your DFIR operations?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Deploy ForenSight and slash your MTTA/MTTR by 60%. Move from detection to remediation in minutes, not days.
          </p>
          <Link to="/auth?tab=signup">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
              Get Started Now <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8 px-6">
        <div className="container mx-auto flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <span className="font-mono">FORENSIGHT v2.0.4</span>
          </div>
          <p className="font-mono text-xs">SECURE CONNECTION • E2E ENCRYPTED</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
