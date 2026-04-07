import { useEffect, useState } from "react";
import { Activity, CheckCircle, XCircle, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";

const SAMPLE = `{
  "Destination_Port": 80,
  "Flow_Duration": 120000,
  "Total_Fwd_Packets": 12,
  "Total_Backward_Packets": 10,
  "Total_Length_of_Fwd_Packets": 2048,
  "Total_Length_of_Bwd_Packets": 1536
}`;

type MlHealth = {
  reachable?: boolean;
  modelsLoaded?: boolean;
  serviceUrl?: string;
  error?: string;
  hint?: string;
};

export const FlowMlDetect = () => {
  const [jsonText, setJsonText] = useState(SAMPLE);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<MlHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const { session } = useAuth();

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setHealthLoading(true);
      try {
        const token = session?.access_token;
        const res = await fetch("/api/v1/ml-health", {
          headers: { Authorization: `Bearer ${token || ""}` },
        });
        const data = await res.json();
        if (!cancelled && data?.data) setHealth(data.data as MlHealth);
      } catch {
        if (!cancelled) setHealth({ reachable: false, error: "Could not query ML health endpoint." });
      } finally {
        if (!cancelled) setHealthLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [session?.access_token]);

  const runDetect = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      let features: Record<string, number>;
      try {
        const parsed = JSON.parse(jsonText);
        features = typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed : {};
      } catch {
        throw new Error("Invalid JSON. Provide an object of CICIDS-style feature names → numbers.");
      }

      const token = session?.access_token;
      const response = await fetch("/api/v1/ml-detect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || ""}`,
        },
        body: JSON.stringify({ features }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || "ML detection failed");
      }
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card rounded-lg p-5">
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> ML flow anomaly (hybrid)
          </h3>
          <p className="text-xs text-muted-foreground">
            Separate Python service (default port 8765; override with ML_SERVICE_PORT / ML_SERVICE_URL). CICIDS-style
            features → LOF + meta-classifier.
          </p>
        </div>
        <div
          className={`flex items-center gap-1.5 text-[10px] font-mono px-2 py-1 rounded border ${
            healthLoading
              ? "border-border text-muted-foreground"
              : health?.reachable && health?.modelsLoaded
                ? "border-success/40 text-success bg-success/5"
                : "border-destructive/30 text-destructive bg-destructive/5"
          }`}
        >
          {healthLoading ? (
            "Checking service…"
          ) : health?.reachable && health?.modelsLoaded ? (
            <>
              <Wifi className="h-3 w-3" /> ML online
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3" /> ML offline
            </>
          )}
        </div>
      </div>

      {!healthLoading && health && (!health.reachable || !health.modelsLoaded) && (
        <div className="mb-3 p-2.5 rounded-md bg-destructive/5 border border-destructive/20 text-[11px] text-muted-foreground leading-snug">
          <p className="font-medium text-destructive/90 mb-1">Python ML service not ready</p>
          <p>{health.error || "Unreachable or models missing."}</p>
          {health.hint && <p className="mt-1 text-[10px]">{health.hint}</p>}
          <p className="mt-1 text-[10px] font-mono opacity-80">Target: {health.serviceUrl ?? "—"}</p>
        </div>
      )}

      <Textarea
        value={jsonText}
        onChange={(e) => setJsonText(e.target.value)}
        className="font-mono text-xs min-h-[120px] bg-secondary border-border mb-3"
        spellCheck={false}
      />

      <Button
        className="w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
        onClick={runDetect}
        disabled={loading}
      >
        {loading ? "Running…" : "Run ML detection"}
      </Button>

      {error && (
        <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-md flex items-start gap-2">
          <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-4 space-y-2 text-xs font-mono">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-success shrink-0" />
            <span className="text-muted-foreground">Hybrid attack:</span>
            <span className={result.hybrid_attack ? "text-destructive font-bold" : "text-success"}>
              {String(result.hybrid_attack)}
            </span>
          </div>
          <p>
            <span className="text-muted-foreground">Risk:</span> {String(result.risk_level)}
          </p>
          <p>
            <span className="text-muted-foreground">LOF anomaly:</span> {String(result.lof_flags_anomaly)} ·{" "}
            <span className="text-muted-foreground">P(attack):</span>{" "}
            {typeof result.meta_probability_attack === "number"
              ? result.meta_probability_attack.toFixed(4)
              : "—"}
          </p>
          <p className="text-muted-foreground pt-1">{String(result.summary)}</p>
        </div>
      )}
    </div>
  );
};
