import { useState, useMemo } from "react";
import { Shield, AlertTriangle, RefreshCw, Trash2, Filter, Activity, Building2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { auditLogger, type AuditLogEntry, type AuditEventType } from "@/lib/auditLogger";
import { toast } from "sonner";

const EVENT_CONFIG: Record<AuditEventType, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  TENANT_DATA_ACCESS: { label: "Accès données", variant: "default", icon: Activity },
  SCHOOL_SWITCH: { label: "Changement école", variant: "secondary", icon: Building2 },
  UNAUTHORIZED_ACCESS: { label: "Accès non autorisé", variant: "destructive", icon: AlertTriangle },
  API_REQUEST_BLOCKED: { label: "Requête bloquée", variant: "destructive", icon: Shield },
  API_NO_TENANT: { label: "Sans tenant", variant: "outline", icon: Shield },
  LOGOUT: { label: "Déconnexion", variant: "outline", icon: Clock },
};

export default function AuditLog() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [typeFilter, setTypeFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");

  const logs = useMemo(() => auditLogger.getAll(), [refreshKey]);
  const stats = useMemo(() => auditLogger.getStats(), [refreshKey]);

  const schools = useMemo(() => {
    const set = new Set<string>();
    logs.forEach(l => { if (l.schoolName) set.add(l.schoolName); });
    return Array.from(set);
  }, [logs]);

  const filtered = useMemo(() => {
    let result = [...logs].reverse(); // Most recent first
    if (typeFilter !== "all") result = result.filter(l => l.eventType === typeFilter);
    if (schoolFilter !== "all") result = result.filter(l => l.schoolName === schoolFilter);
    return result;
  }, [logs, typeFilter, schoolFilter]);

  const handleClear = () => {
    auditLogger.clear();
    setRefreshKey(k => k + 1);
    toast.success("Journal d'audit vidé");
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) +
      " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Shield className="w-6 h-6" />
              Journal d'audit de sécurité
            </h1>
            <p className="text-sm text-muted-foreground">Traçabilité complète des accès multi-tenant</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setRefreshKey(k => k + 1)}>
              <RefreshCw className="w-4 h-4 mr-2" />Actualiser
            </Button>
            <Button variant="destructive" size="sm" onClick={handleClear}>
              <Trash2 className="w-4 h-4 mr-2" />Vider
            </Button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Activity className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Total événements</p>
                  <p className="text-lg font-bold text-foreground">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Alertes sécurité</p>
                  <p className="text-lg font-bold text-foreground">{stats.alertCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-secondary-foreground" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Écoles tracées</p>
                  <p className="text-lg font-bold text-foreground">{Object.keys(stats.bySchool).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                  <Shield className="w-4 h-4 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Types d'événements</p>
                  <p className="text-lg font-bold text-foreground">{Object.keys(stats.byType).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Breakdown by school */}
        {Object.keys(stats.bySchool).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(stats.bySchool).map(([name, count]) => (
              <Card key={name}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{name}</p>
                    <p className="text-xs text-muted-foreground">Accès enregistrés</p>
                  </div>
                  <Badge variant="secondary" className="text-lg px-3">{count}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Type d'événement" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les types</SelectItem>
              {Object.entries(EVENT_CONFIG).map(([key, cfg]) => (
                <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={schoolFilter} onValueChange={setSchoolFilter}>
            <SelectTrigger className="w-48"><SelectValue placeholder="École" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les écoles</SelectItem>
              {schools.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground ml-2">{filtered.length} entrées</span>
        </div>

        {/* Log table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Horodatage</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Type</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">École</th>
                    <th className="text-left py-3 px-4 text-muted-foreground font-medium">Détails</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-muted-foreground">
                        <Shield className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        Aucun événement enregistré
                      </td>
                    </tr>
                  ) : (
                    filtered.slice(0, 100).map(log => {
                      const cfg = EVENT_CONFIG[log.eventType];
                      const Icon = cfg.icon;
                      return (
                        <tr key={log.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                          <td className="py-3 px-4 text-muted-foreground font-mono text-xs whitespace-nowrap">
                            {formatTime(log.timestamp)}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={cfg.variant} className="gap-1 text-xs">
                              <Icon className="w-3 h-3" />{cfg.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-foreground">
                            {log.schoolName || <span className="text-muted-foreground italic">—</span>}
                          </td>
                          <td className="py-3 px-4 text-foreground max-w-md truncate">
                            {log.details}
                            {log.metadata && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                {Object.entries(log.metadata).map(([k, v]) => `${k}: ${v}`).join(", ")}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filtered.length > 100 && (
              <div className="p-3 text-center text-xs text-muted-foreground border-t border-border">
                Affichage des 100 derniers événements sur {filtered.length}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
