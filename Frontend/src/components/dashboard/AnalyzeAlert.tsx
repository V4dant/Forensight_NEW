import { useState } from "react";
import { Brain, FileCode, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";

/** Parses API error bodies from errorHandler.js: { error: { message } } or legacy shapes. */
function messageFromApiError(data: unknown): string {
  if (!data || typeof data !== "object") return "Failed to analyze alert";
  const d = data as Record<string, unknown>;
  if (typeof d.message === "string" && d.message) return d.message;
  const err = d.error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
    return (err as { message: string }).message;
  }
  return "Failed to analyze alert";
}

export const AnalyzeAlert = () => {
  const [alertData, setAlertData] = useState("");
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { session } = useAuth(); // or user if session is not available

  const handleAnalyze = async () => {
    if (!alertData.trim()) return;
    setLoading(true);
    setError(null);
    setAnalysisResult(null);

    try {
      // Get auth token from local storage or context if possible
      // Let's assume standard supabase auth usage
      const token = session?.access_token || localStorage.getItem('supabase.auth.token'); // Fallbacks

      const response = await fetch("/api/v1/analyze-alert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Adding dummy auth header if we couldn't find token, to let backend middleware process or fail
          "Authorization": `Bearer ${token || "dummy-token-replace-me"}`
        },
        body: JSON.stringify({ message: alertData }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(messageFromApiError(data));
      }

      setAnalysisResult(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" /> ML Alert Analysis
          </h3>
          <p className="text-xs text-muted-foreground">Paste raw alert logs or ML model output for analysis</p>
        </div>
      </div>
      
      <div className="space-y-4">
        <Textarea 
          placeholder="Paste JSON or raw text here..." 
          className="font-mono text-xs min-h-[100px] bg-secondary border-border"
          value={alertData}
          onChange={(e) => setAlertData(e.target.value)}
        />
        
        <Button 
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2" 
          onClick={handleAnalyze}
          disabled={loading || !alertData.trim()}
        >
          {loading ? "Analyzing..." : "Analyze with ForenSight AI"}
        </Button>
        
        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md flex items-start gap-2">
            <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-xs text-destructive">{error}</p>
          </div>
        )}
        
        {analysisResult && (
          <div className="p-3 bg-secondary/50 rounded-md border border-border">
            <h4 className="text-xs font-semibold mb-2 flex items-center gap-1 text-success">
              <CheckCircle className="h-3 w-3" /> Analysis Complete
            </h4>
            <div className="text-xs font-mono whitespace-pre-wrap overflow-auto max-h-[200px]">
              {JSON.stringify(analysisResult, null, 2)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
