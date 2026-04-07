import { useCallback, useEffect, useState } from "react";
import { ListChecks, Plus, RefreshCw, RotateCcw, Save, Trash2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";

type PolicySeverity = "low" | "medium" | "high";

type Policy = {
  id: string;
  name: string;
  description: string;
  conditions: Record<string, unknown>;
  severity: PolicySeverity;
  score: number;
  enabled: boolean;
};

function messageFromApiError(data: unknown): string {
  if (!data || typeof data !== "object") return "Request failed";
  const d = data as Record<string, unknown>;
  if (typeof d.message === "string" && d.message) return d.message;
  const err = d.error;
  if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
    return (err as { message: string }).message;
  }
  return "Request failed";
}

function draftsToPolicies(policies: Policy[], drafts: string[]): Policy[] {
  return policies.map((p, i) => {
    const raw = drafts[i]?.trim() ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`Policy ${i + 1}: conditions JSON is invalid.`);
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error(`Policy ${i + 1}: conditions must be a JSON object.`);
    }
    return { ...p, conditions: parsed as Record<string, unknown> };
  });
}

export const PolicyEditor = () => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [conditionDrafts, setConditionDrafts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingIndex, setSavingIndex] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [persisted, setPersisted] = useState(false);
  const [envOverride, setEnvOverride] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const { session } = useAuth();

  const authHeaders = useCallback(() => {
    const token = session?.access_token;
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token || ""}`,
    };
  }, [session?.access_token]);

  const syncDraftsFromPolicies = useCallback((list: Policy[]) => {
    setConditionDrafts(list.map((p) => JSON.stringify(p.conditions, null, 2)));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    setOk(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/policies", { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(messageFromApiError(data));
      const d = data.data as {
        policies: Policy[];
        storagePath: string;
        persisted: boolean;
        envOverride: boolean;
      };
      setPolicies(d.policies);
      syncDraftsFromPolicies(d.policies);
      setStoragePath(d.storagePath);
      setPersisted(d.persisted);
      setEnvOverride(d.envOverride);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [authHeaders, syncDraftsFromPolicies]);

  useEffect(() => {
    load();
  }, [load]);

  const putPolicies = async (merged: Policy[]) => {
    const ids = merged.map((p) => p.id.trim());
    if (ids.some((id) => !id)) throw new Error("Each policy needs a non-empty id.");
    if (new Set(ids).size !== ids.length) throw new Error("Policy ids must be unique.");

    const res = await fetch("/api/v1/policies", {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ policies: merged }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(messageFromApiError(data));
    const d = data.data as { policies: Policy[]; storagePath: string; persisted: boolean; envOverride: boolean };
    setPolicies(d.policies);
    syncDraftsFromPolicies(d.policies);
    setStoragePath(d.storagePath);
    setPersisted(d.persisted);
    setEnvOverride(d.envOverride);
  };

  const patchPolicy = (index: number, partial: Partial<Policy>) => {
    setPolicies((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...partial };
      return next;
    });
  };

  const updateConditionDraft = (index: number, text: string) => {
    setConditionDrafts((prev) => {
      const next = [...prev];
      next[index] = text;
      return next;
    });
  };

  const savePolicy = async (index: number) => {
    setSavingIndex(index);
    setError(null);
    setOk(null);
    try {
      const merged = draftsToPolicies(policies, conditionDrafts);
      await putPolicies(merged);
      setOk(`Policy ${index + 1} saved (all policies written to the server).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingIndex(null);
    }
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const i = deleteIndex;
    setDeleting(true);
    setError(null);
    setOk(null);
    try {
      const nextP = policies.filter((_, j) => j !== i);
      const nextD = conditionDrafts.filter((_, j) => j !== i);
      setPolicies(nextP);
      setConditionDrafts(nextD);
      await putPolicies(draftsToPolicies(nextP, nextD));
      setOk(nextP.length === 0 ? "All policies removed (empty list saved)." : `Policy ${i + 1} deleted.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
      await load();
    } finally {
      setDeleting(false);
      setDeleteIndex(null);
    }
  };

  const addPolicy = () => {
    setError(null);
    setOk(null);
    const id = `POLICY_${Date.now()}`;
    const p: Policy = {
      id,
      name: "New policy",
      description: "",
      conditions: {},
      severity: "low",
      score: 1,
      enabled: true,
    };
    setPolicies((prev) => [...prev, p]);
    setConditionDrafts((prev) => [...prev, "{\n  \n}"]);
  };

  const reset = async () => {
    setSavingIndex(-1);
    setError(null);
    setOk(null);
    try {
      const res = await fetch("/api/v1/policies/reset", {
        method: "POST",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(messageFromApiError(data));
      setOk((data.data as { message?: string }).message || "Reset to built-in defaults.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setSavingIndex(null);
    }
  };

  return (
    <div className="glass-card rounded-lg p-5">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <div>
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-primary" /> Detection policies
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Rule-based SIEM-style policies (saved on the server). Used by Analyze Alert before ML + AI. Each card is one
            policy — save or delete independently.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-1 h-8" onClick={addPolicy} disabled={loading}>
            <Plus className="h-3.5 w-3.5" />
            Add policy
          </Button>
          <Button variant="outline" size="sm" className="gap-1 h-8" onClick={() => load()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Reload
          </Button>
        </div>
      </div>

      {storagePath && (
        <p className="text-[10px] font-mono text-muted-foreground mb-3 break-all">
          File: {storagePath}
          {persisted ? " · custom file" : " · built-in defaults (no file)"}
          {envOverride ? " · POLICIES_JSON_PATH set" : ""}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground py-6">Loading policies…</p>
      ) : policies.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">
          No policies yet. Click <span className="font-medium text-foreground">Add policy</span> to create Policy 1.
        </p>
      ) : (
        <div className="space-y-4">
          {policies.map((policy, index) => (
            <Card key={`${policy.id}-${index}`} className="bg-secondary/40 border-border">
              <CardHeader className="py-3 px-4 space-y-0">
                <CardTitle className="text-base">Policy {index + 1}</CardTitle>
                <CardDescription className="text-xs">Id: {policy.id}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 px-4 pb-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`pid-${index}`} className="text-xs">
                      Policy id
                    </Label>
                    <Input
                      id={`pid-${index}`}
                      className="font-mono text-xs h-9"
                      value={policy.id}
                      onChange={(e) => patchPolicy(index, { id: e.target.value })}
                      spellCheck={false}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`pname-${index}`} className="text-xs">
                      Name
                    </Label>
                    <Input
                      id={`pname-${index}`}
                      className="text-xs h-9"
                      value={policy.name}
                      onChange={(e) => patchPolicy(index, { name: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`pdesc-${index}`} className="text-xs">
                    Description
                  </Label>
                  <Input
                    id={`pdesc-${index}`}
                    className="text-xs h-9"
                    value={policy.description}
                    onChange={(e) => patchPolicy(index, { description: e.target.value })}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Severity</Label>
                    <Select
                      value={policy.severity}
                      onValueChange={(v) => patchPolicy(index, { severity: v as PolicySeverity })}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">low</SelectItem>
                        <SelectItem value="medium">medium</SelectItem>
                        <SelectItem value="high">high</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`pscore-${index}`} className="text-xs">
                      Score
                    </Label>
                    <Input
                      id={`pscore-${index}`}
                      type="number"
                      min={0}
                      step={0.1}
                      className="text-xs h-9"
                      value={Number.isFinite(policy.score) ? policy.score : 0}
                      onChange={(e) => patchPolicy(index, { score: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <Checkbox
                      id={`pen-${index}`}
                      checked={policy.enabled}
                      onCheckedChange={(c) => patchPolicy(index, { enabled: c === true })}
                    />
                    <Label htmlFor={`pen-${index}`} className="text-xs font-normal cursor-pointer">
                      Enabled
                    </Label>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`pcond-${index}`} className="text-xs">
                    Conditions (JSON object)
                  </Label>
                  <Textarea
                    id={`pcond-${index}`}
                    value={conditionDrafts[index] ?? ""}
                    onChange={(e) => updateConditionDraft(index, e.target.value)}
                    className="font-mono text-xs min-h-[120px] bg-background border-border"
                    spellCheck={false}
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() => savePolicy(index)}
                    disabled={savingIndex !== null}
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingIndex === index ? "Saving…" : "Save"}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="gap-1.5"
                    onClick={() => setDeleteIndex(index)}
                    disabled={savingIndex !== null || deleting}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border/60">
        <Button variant="secondary" size="sm" className="gap-2" onClick={reset} disabled={loading || savingIndex !== null}>
          <RotateCcw className="h-4 w-4" />
          Reset all to defaults
        </Button>
      </div>

      <AlertDialog open={deleteIndex !== null} onOpenChange={(open) => !open && setDeleteIndex(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this policy?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteIndex !== null
                ? `Policy ${deleteIndex + 1} will be removed and the updated list will be saved to the server.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error && (
        <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-md flex items-start gap-2">
          <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {ok && (
        <div className="mt-3 p-3 bg-success/10 border border-success/20 rounded-md flex items-start gap-2">
          <CheckCircle className="h-4 w-4 text-success shrink-0 mt-0.5" />
          <p className="text-xs text-success">{ok}</p>
        </div>
      )}
    </div>
  );
};
