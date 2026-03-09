import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Bell, Eye, FileText, GraduationCap, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, Users, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import { useTenantData } from "@/hooks/useTenantData";
import { cn } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import ParentPayments from "@/components/payments/ParentPayments";

// Mock: parent p1 has child st1. We also add p2, p6 for demo multi-child
const parentId = "p1";

export default function ParentDashboard() {
  const { students, grades, absences, notifications, evaluations, subjects, getStudentAverage } = useTenantData();
  
  // Helper functions using tenant data
  const getStudentAbsences = (studentId: string) => absences.filter(a => a.studentId === studentId);
  const getSubjectName = (subjectId: string) => subjects.find(s => s.id === subjectId)?.name || "Inconnu";
  
  // Filter students by parent ID matching current tenant
  const children = students.filter(s => s.parentId?.startsWith("p"));
  const [selectedChildId, setSelectedChildId] = useState(children[0]?.id || "");
  const parentNotifs = notifications.filter(n => n.parentId?.startsWith("p"));

  const selectedChild = children.find(c => c.id === selectedChildId);

  // Performance data for selected child
  const childGrades = useMemo(() => grades.filter(g => g.studentId === selectedChildId), [selectedChildId, grades]);
  const childAbsences = useMemo(() => getStudentAbsences(selectedChildId), [selectedChildId, absences]);
  const childEvaluations = useMemo(() => evaluations.filter(e => e.student_id === selectedChildId), [selectedChildId, evaluations]);

  // Average per term
  const termAverages = useMemo(() => {
    return [1, 2, 3].map(term => {
      const termGrades = childGrades.filter(g => g.term === term);
      const avg = termGrades.length ? Math.round((termGrades.reduce((s, g) => s + g.grade, 0) / termGrades.length) * 100) / 100 : 0;
      return { trimestre: `Trimestre ${term}`, moyenne: avg, notes: termGrades.length };
    }).filter(t => t.notes > 0);
  }, [childGrades]);

  // Average per subject (radar chart)
  const subjectAverages = useMemo(() => {
    const map = new Map<string, number[]>();
    childEvaluations.forEach(e => {
      if (!map.has(e.subject_id)) map.set(e.subject_id, []);
      map.get(e.subject_id)!.push(e.grade);
    });
    return Array.from(map.entries()).map(([subId, g]) => ({
      subject: getSubjectName(subId),
      moyenne: Math.round((g.reduce((s, v) => s + v, 0) / g.length) * 100) / 100,
    }));
  }, [childEvaluations, subjects]);

  // Recent evaluations
  const recentEvals = useMemo(() =>
    childEvaluations
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6),
    [childEvaluations]
  );

  // Trend: compare last 2 terms
  const trend = useMemo(() => {
    if (termAverages.length < 2) return null;
    const last = termAverages[termAverages.length - 1].moyenne;
    const prev = termAverages[termAverages.length - 2].moyenne;
    return { diff: Math.round((last - prev) * 100) / 100, up: last >= prev };
  }, [termAverages]);

  const currentAvg = getStudentAverage(selectedChildId);

  return (
    <DashboardLayout role="parent">
      <div className="space-y-8">
        <div>
          <h1 className="page-header flex items-center gap-2">
            <Users className="w-6 h-6" />
            Suivi de vos enfants
          </h1>
          <p className="page-subtitle">Bienvenue, {children[0]?.parentName || "Parent"}</p>
        </div>

        {/* Child selector (if multiple) */}
        {children.length > 1 ? (
          <Tabs value={selectedChildId} onValueChange={setSelectedChildId}>
            <TabsList>
              {children.map(c => (
                <TabsTrigger key={c.id} value={c.id} className="gap-2">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {c.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : children.length === 1 ? (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1.5">
              <GraduationCap className="w-3.5 h-3.5 mr-1.5" />
              {children[0].name} — {children[0].class}
            </Badge>
          </div>
        ) : null}

        {selectedChild && (
          <>
            {/* Stats row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Moyenne générale"
                value={`${currentAvg}/20`}
                icon={GraduationCap}
                trend={trend ? `${trend.diff > 0 ? "+" : ""}${trend.diff}` : undefined}
                trendUp={trend?.up}
              />
              <StatCard title="Absences" value={childAbsences.length} icon={AlertTriangle} />
              <StatCard title="Évaluations" value={childEvaluations.length} icon={FileText} />
              <StatCard title="Classe" value={selectedChild.class} icon={GraduationCap} />
            </div>

            {/* Trend indicator */}
            {trend && (
              <div className={cn(
                "glass-card p-4 flex items-center gap-3",
                trend.up ? "border-l-4 border-l-green-500" : "border-l-4 border-l-destructive"
              )}>
                {trend.up ? (
                  <TrendingUp className="w-5 h-5 text-green-500" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-destructive" />
                )}
                <p className="text-sm text-foreground">
                  {trend.up
                    ? `${selectedChild.name} progresse ! Moyenne en hausse de +${trend.diff} points.`
                    : `Attention, la moyenne de ${selectedChild.name} a baissé de ${Math.abs(trend.diff)} points.`
                  }
                </p>
              </div>
            )}

            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Evolution line chart */}
              <div className="glass-card p-6">
                <h3 className="font-semibold text-foreground mb-4">Évolution de la moyenne</h3>
                {termAverages.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={termAverages}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="trimestre" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip />
                      <Line type="monotone" dataKey="moyenne" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground text-sm text-center py-8">Pas assez de données</p>
                )}
              </div>

              {/* Radar chart by subject */}
              <div className="glass-card p-6">
                <h3 className="font-semibold text-foreground mb-4">Performance par matière</h3>
                {subjectAverages.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <RadarChart data={subjectAverages}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                      <PolarRadiusAxis domain={[0, 20]} tick={{ fontSize: 9 }} />
                      <Radar dataKey="moyenne" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground text-sm text-center py-8">Pas assez de données</p>
                )}
              </div>
            </div>

            {/* Recent evaluations + notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent evaluations */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground">Dernières évaluations</h3>
                  <Link to={`/student/${selectedChild.id}`}>
                    <Button variant="ghost" size="sm"><Eye className="w-4 h-4 mr-1" /> Voir tout</Button>
                  </Link>
                </div>
                {recentEvals.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Aucune évaluation disponible</p>
                ) : (
                  <div className="space-y-2">
                    {recentEvals.map(e => (
                      <div key={e.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">
                            {e.type === "interrogation" ? "Interro" : "Devoir"}
                          </Badge>
                          <span className="text-sm text-foreground">{getSubjectName(e.subject_id)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "font-semibold text-sm",
                            e.grade >= 10 ? "text-green-600" : "text-destructive"
                          )}>{e.grade}/20</span>
                          <span className="text-xs text-muted-foreground">T{e.term}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Bell className="w-4 h-4" /> Notifications
                  </h3>
                  <Link to="/notifications">
                    <Button variant="ghost" size="sm">Voir toutes</Button>
                  </Link>
                </div>
                {parentNotifs.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Aucune notification</p>
                ) : (
                  <div className="space-y-2">
                    {parentNotifs.slice(0, 5).map(n => (
                      <div key={n.id} className={cn(
                        "flex items-start gap-3 p-3 rounded-lg",
                        n.read ? "bg-background" : "bg-primary/5"
                      )}>
                        {n.type === "absence" && <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />}
                        {n.type === "grade" && <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />}
                        {n.type === "bulletin" && <FileText className="w-4 h-4 text-primary shrink-0 mt-0.5" />}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground truncate">{n.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">{n.createdAt}</p>
                        </div>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Subject breakdown bar chart */}
            {subjectAverages.length > 0 && (
              <div className="glass-card p-6">
                <h3 className="font-semibold text-foreground mb-4">Moyennes par matière</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={subjectAverages} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" domain={[0, 20]} stroke="hsl(var(--muted-foreground))" />
                    <YAxis dataKey="subject" type="category" width={100} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Bar dataKey="moyenne" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <Link to={`/student/${selectedChild.id}`}>
                <Button variant="outline"><Eye className="w-4 h-4 mr-2" /> Profil complet</Button>
              </Link>
              <Link to={`/report/${selectedChild.id}`}>
                <Button variant="outline"><FileText className="w-4 h-4 mr-2" /> Bulletin</Button>
              </Link>
              <Link to="/rankings">
                <Button variant="outline"><TrendingUp className="w-4 h-4 mr-2" /> Classement</Button>
              </Link>
            </div>

            {/* Payments section */}
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Paiements & Frais scolaires
              </h2>
              <ParentPayments studentId={selectedChild.id} studentName={selectedChild.name} />
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
