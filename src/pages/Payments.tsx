import { useState, useMemo } from "react";
import {
  CreditCard, Plus, Receipt, TrendingUp, AlertTriangle, CheckCircle, Clock,
  Download, Eye, FileText, Users, Search, Filter, BarChart3, UserX
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DashboardLayout from "@/components/DashboardLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/api/paymentsApi";
import type { Payment, PaymentReceipt, PaymentStatus } from "@/api/types";
import { students, classes } from "@/data/mockData";
import { toast } from "sonner";
import { downloadReceipt, openReceiptPreview, type ReceiptData } from "@/lib/receiptPdf";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const STATUS_CONFIG: Record<PaymentStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  paid: { label: "Payé", variant: "default", icon: CheckCircle },
  partial: { label: "Partiel", variant: "secondary", icon: Clock },
  pending: { label: "En attente", variant: "outline", icon: Clock },
  overdue: { label: "En retard", variant: "destructive", icon: AlertTriangle },
};

const TYPE_LABELS: Record<string, string> = {
  tuition: "Scolarité", registration: "Inscription", transport: "Transport", canteen: "Cantine", other: "Autre",
};

const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";

const PIE_COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function Payments() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [receiptPreviewOpen, setReceiptPreviewOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  // Create form
  const [newStudentId, setNewStudentId] = useState("");
  const [newType, setNewType] = useState("tuition");
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [payAmount, setPayAmount] = useState("");

  const queryClient = useQueryClient();

  const { data: payments = [] } = useQuery({
    queryKey: ["payments", classFilter, statusFilter, typeFilter],
    queryFn: () => paymentsApi.getAll({ class_name: classFilter, status: statusFilter, type: typeFilter }),
  });

  const { data: stats } = useQuery({
    queryKey: ["payments-stats"],
    queryFn: () => paymentsApi.getStats(),
  });

  const { data: defaulters = [] } = useQuery({
    queryKey: ["payments-defaulters"],
    queryFn: () => paymentsApi.getDefaulters(),
  });

  const createPayment = useMutation({
    mutationFn: () => paymentsApi.create({
      student_id: newStudentId, type: newType as any, label: newLabel,
      amount: parseFloat(newAmount), due_date: newDueDate,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["payments-stats"] });
      toast.success("Frais créé avec succès");
      setCreateOpen(false);
      setNewStudentId(""); setNewLabel(""); setNewAmount(""); setNewDueDate("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const recordPayment = useMutation({
    mutationFn: () => paymentsApi.recordPayment({
      payment_id: selectedPayment!.id, amount: parseFloat(payAmount),
    }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["payments-stats"] });
      queryClient.invalidateQueries({ queryKey: ["payments-defaulters"] });
      toast.success("Paiement enregistré — Reçu généré", {
        description: "Un email avec le reçu a été envoyé automatiquement au parent.",
      });
      setPayOpen(false);
      setPayAmount("");

      // Auto-download receipt
      const receiptData: ReceiptData = {
        receipt: result.receipt,
        payment: result.payment,
        schoolName: "Lycée Excellence",
        schoolAddress: "Dakar, Sénégal",
      };
      downloadReceipt(receiptData);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    if (!search) return payments;
    const q = search.toLowerCase();
    return payments.filter(p => p.student_name.toLowerCase().includes(q) || p.label.toLowerCase().includes(q));
  }, [payments, search]);

  const handleOpenPay = (payment: Payment) => {
    setSelectedPayment(payment);
    setPayAmount(String(payment.amount - payment.amount_paid));
    setPayOpen(true);
  };

  const handleViewReceipts = async (payment: Payment) => {
    setSelectedPayment(payment);
    setReceiptPreviewOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <CreditCard className="w-6 h-6" />
              Gestion financière
            </h1>
            <p className="text-sm text-muted-foreground">Paiements, recouvrements et comptabilité sans erreur</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Nouveau frais</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Créer un frais scolaire</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Élève</Label>
                  <Select value={newStudentId} onValueChange={setNewStudentId}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {students.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.class})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Type</Label>
                  <Select value={newType} onValueChange={setNewType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Libellé</Label><Input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Ex: Scolarité T1" /></div>
                <div><Label>Montant (FCFA)</Label><Input type="number" min={0} value={newAmount} onChange={e => setNewAmount(e.target.value)} /></div>
                <div><Label>Date d'échéance</Label><Input type="date" value={newDueDate} onChange={e => setNewDueDate(e.target.value)} /></div>
                <Button onClick={() => createPayment.mutate()} className="w-full" disabled={createPayment.isPending || !newStudentId || !newLabel || !newAmount}>
                  Créer le frais
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="gap-1.5"><BarChart3 className="w-3.5 h-3.5" />Tableau de bord</TabsTrigger>
            <TabsTrigger value="records" className="gap-1.5"><FileText className="w-3.5 h-3.5" />Dossiers</TabsTrigger>
            <TabsTrigger value="defaulters" className="gap-1.5"><UserX className="w-3.5 h-3.5" />Défaillants</TabsTrigger>
            <TabsTrigger value="reports" className="gap-1.5"><TrendingUp className="w-3.5 h-3.5" />Rapports</TabsTrigger>
          </TabsList>

          {/* ═══ DASHBOARD TAB ═══ */}
          <TabsContent value="dashboard" className="space-y-6 mt-4">
            {stats && (
              <>
                {/* KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Total attendu</p>
                          <p className="text-sm font-bold text-foreground">{fmt(stats.total_expected)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-chart-2/10 flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 text-chart-2" />
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Collecté</p>
                          <p className="text-sm font-bold text-foreground">{fmt(stats.total_collected)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-chart-3/10 flex items-center justify-center">
                          <TrendingUp className="w-4 h-4 text-chart-3" />
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Taux recouvrement</p>
                          <p className="text-sm font-bold text-foreground">{stats.collection_rate}%</p>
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
                          <p className="text-[11px] text-muted-foreground">Impayés</p>
                          <p className="text-sm font-bold text-foreground">{stats.overdue_count}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-chart-4/10 flex items-center justify-center">
                          <Clock className="w-4 h-4 text-chart-4" />
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Reste à percevoir</p>
                          <p className="text-sm font-bold text-foreground">{fmt(stats.total_pending)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Card className="lg:col-span-2">
                    <CardHeader><CardTitle className="text-base">Recouvrement mensuel</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={stats.monthly}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={v => fmt(v).replace(" FCFA", "")} />
                          <Tooltip formatter={(v: number) => fmt(v)} />
                          <Bar dataKey="expected" fill="hsl(var(--muted))" name="Attendu" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="collected" fill="hsl(var(--primary))" name="Collecté" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader><CardTitle className="text-base">Répartition par type</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={stats.by_type} dataKey="amount" nameKey="label" cx="50%" cy="50%" outerRadius={75} label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                            {stats.by_type.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(v: number) => fmt(v)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* By class breakdown */}
                <Card>
                  <CardHeader><CardTitle className="text-base">Recouvrement par classe</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Classe</TableHead>
                          <TableHead className="text-right">Total attendu</TableHead>
                          <TableHead className="text-right">Collecté</TableHead>
                          <TableHead className="text-right">Taux</TableHead>
                          <TableHead className="text-right">Défaillants</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.by_class.map(c => (
                          <TableRow key={c.class_name}>
                            <TableCell className="font-medium">{c.class_name}</TableCell>
                            <TableCell className="text-right">{fmt(c.expected)}</TableCell>
                            <TableCell className="text-right text-chart-2">{fmt(c.collected)}</TableCell>
                            <TableCell className="text-right font-medium">
                              {c.expected > 0 ? Math.round((c.collected / c.expected) * 100) : 0}%
                            </TableCell>
                            <TableCell className="text-right">
                              {c.defaulters > 0 && <Badge variant="destructive">{c.defaulters}</Badge>}
                              {c.defaulters === 0 && <Badge variant="default">0</Badge>}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* ═══ RECORDS TAB ═══ */}
          <TabsContent value="records" className="space-y-4 mt-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <div className="relative w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Rechercher un élève..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Classe" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Statut" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="paid">Payé</SelectItem>
                  <SelectItem value="partial">Partiel</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="overdue">En retard</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-32"><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Élève</TableHead>
                      <TableHead>Classe</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Libellé</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                      <TableHead className="text-right">Payé</TableHead>
                      <TableHead className="text-right">Reste</TableHead>
                      <TableHead>Échéance</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">Aucun paiement trouvé</TableCell></TableRow>
                    ) : (
                      filtered.map(p => {
                        const config = STATUS_CONFIG[p.status];
                        const remaining = p.amount - p.amount_paid;
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{p.student_name}</TableCell>
                            <TableCell>{p.class_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px]">{TYPE_LABELS[p.type] || p.type}</Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{p.label}</TableCell>
                            <TableCell className="text-right font-medium">{fmt(p.amount)}</TableCell>
                            <TableCell className="text-right text-chart-2 font-medium">{fmt(p.amount_paid)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{fmt(remaining)}</TableCell>
                            <TableCell className="text-muted-foreground">{new Date(p.due_date).toLocaleDateString("fr-FR")}</TableCell>
                            <TableCell><Badge variant={config.variant}>{config.label}</Badge></TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {p.status !== "paid" && (
                                  <Button variant="outline" size="sm" onClick={() => handleOpenPay(p)} title="Encaisser">
                                    <Receipt className="w-3 h-3" />
                                  </Button>
                                )}
                                {p.amount_paid > 0 && (
                                  <Button variant="ghost" size="sm" onClick={() => handleViewReceipts(p)} title="Voir reçus">
                                    <Eye className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ DEFAULTERS TAB ═══ */}
          <TabsContent value="defaulters" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <UserX className="w-4 h-4 text-destructive" />
                  Élèves défaillants — {defaulters.length} élève(s)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {defaulters.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Aucun défaillant 🎉</p>
                ) : (
                  <div className="space-y-4">
                    {defaulters.map(d => (
                      <div key={d.student_id} className="border border-border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className="font-semibold text-foreground">{d.student_name}</p>
                            <p className="text-sm text-muted-foreground">{d.class_name}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-destructive font-bold">Reste: {fmt(d.total_remaining)}</p>
                            <p className="text-xs text-muted-foreground">Payé: {fmt(d.total_paid)} / {fmt(d.total_due)}</p>
                          </div>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2 mb-3">
                          <div
                            className="bg-destructive h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, (d.total_paid / d.total_due) * 100)}%` }}
                          />
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Frais</TableHead>
                              <TableHead className="text-xs text-right">Montant</TableHead>
                              <TableHead className="text-xs text-right">Payé</TableHead>
                              <TableHead className="text-xs">Échéance</TableHead>
                              <TableHead className="text-xs">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {d.overdue_items.map(item => (
                              <TableRow key={item.id}>
                                <TableCell className="text-xs">{item.label}</TableCell>
                                <TableCell className="text-xs text-right">{fmt(item.amount)}</TableCell>
                                <TableCell className="text-xs text-right">{fmt(item.amount_paid)}</TableCell>
                                <TableCell className="text-xs">{new Date(item.due_date).toLocaleDateString("fr-FR")}</TableCell>
                                <TableCell>
                                  <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => handleOpenPay(item)}>
                                    Encaisser
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ REPORTS TAB ═══ */}
          <TabsContent value="reports" className="space-y-4 mt-4">
            {stats && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-5 text-center">
                      <p className="text-3xl font-bold text-foreground">{stats.paid_count}</p>
                      <p className="text-sm text-muted-foreground mt-1">Paiements soldés</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-5 text-center">
                      <p className="text-3xl font-bold text-chart-3">{stats.partial_count}</p>
                      <p className="text-sm text-muted-foreground mt-1">Paiements partiels</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-5 text-center">
                      <p className="text-3xl font-bold text-destructive">{stats.overdue_count + stats.pending_count}</p>
                      <p className="text-sm text-muted-foreground mt-1">En attente / retard</p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader><CardTitle className="text-base">Détail par type de frais</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Total attendu</TableHead>
                          <TableHead className="text-right">Collecté</TableHead>
                          <TableHead className="text-right">Taux</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.by_type.map(t => (
                          <TableRow key={t.type}>
                            <TableCell className="font-medium">{t.label}</TableCell>
                            <TableCell className="text-right">{fmt(t.amount)}</TableCell>
                            <TableCell className="text-right text-chart-2">{fmt(t.collected)}</TableCell>
                            <TableCell className="text-right font-medium">
                              {t.amount > 0 ? Math.round((t.collected / t.amount) * 100) : 0}%
                            </TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="font-bold border-t-2">
                          <TableCell>Total</TableCell>
                          <TableCell className="text-right">{fmt(stats.total_expected)}</TableCell>
                          <TableCell className="text-right text-chart-2">{fmt(stats.total_collected)}</TableCell>
                          <TableCell className="text-right">{stats.collection_rate}%</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-base">Évolution mensuelle du recouvrement</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={stats.monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={v => fmt(v).replace(" FCFA", "")} />
                        <Tooltip formatter={(v: number) => fmt(v)} />
                        <Bar dataKey="expected" fill="hsl(var(--muted))" name="Attendu" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="collected" fill="hsl(var(--primary))" name="Collecté" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>

        {/* ═══ Record payment dialog ═══ */}
        <Dialog open={payOpen} onOpenChange={setPayOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Enregistrer un paiement</DialogTitle></DialogHeader>
            {selectedPayment && (
              <div className="space-y-4 mt-2">
                <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
                  <p><span className="text-muted-foreground">Élève:</span> <span className="font-medium">{selectedPayment.student_name}</span></p>
                  <p><span className="text-muted-foreground">Frais:</span> {selectedPayment.label}</p>
                  <p><span className="text-muted-foreground">Montant dû:</span> {fmt(selectedPayment.amount)}</p>
                  <p><span className="text-muted-foreground">Déjà payé:</span> {fmt(selectedPayment.amount_paid)}</p>
                  <p className="font-medium"><span className="text-muted-foreground">Reste:</span> <span className="text-destructive">{fmt(selectedPayment.amount - selectedPayment.amount_paid)}</span></p>
                </div>
                <div>
                  <Label>Montant reçu (FCFA)</Label>
                  <Input type="number" min={0} max={selectedPayment.amount - selectedPayment.amount_paid} value={payAmount} onChange={e => setPayAmount(e.target.value)} />
                </div>
                <p className="text-xs text-muted-foreground">Un reçu PDF sera généré et téléchargé automatiquement.</p>
                <Button onClick={() => recordPayment.mutate()} className="w-full" disabled={recordPayment.isPending || !payAmount || parseFloat(payAmount) <= 0}>
                  <Receipt className="w-4 h-4 mr-2" />
                  Enregistrer et générer le reçu
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* ═══ Receipt preview dialog ═══ */}
        <ReceiptViewerDialog
          open={receiptPreviewOpen}
          onOpenChange={setReceiptPreviewOpen}
          payment={selectedPayment}
        />
      </div>
    </DashboardLayout>
  );
}

function ReceiptViewerDialog({ open, onOpenChange, payment }: { open: boolean; onOpenChange: (v: boolean) => void; payment: Payment | null }) {
  const { data: receipts = [] } = useQuery({
    queryKey: ["receipts", payment?.id],
    queryFn: () => paymentsApi.getReceipts(payment!.id),
    enabled: !!payment && open,
  });

  if (!payment) return null;

  const handleDownload = (receipt: PaymentReceipt) => {
    downloadReceipt({ receipt, payment, schoolName: "Lycée Excellence", schoolAddress: "Dakar, Sénégal" });
  };

  const handlePreview = (receipt: PaymentReceipt) => {
    openReceiptPreview({ receipt, payment, schoolName: "Lycée Excellence", schoolAddress: "Dakar, Sénégal" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Reçus — {payment.student_name}</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          {receipts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Aucun reçu disponible</p>
          ) : (
            receipts.map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="text-sm font-medium">{r.receipt_number}</p>
                  <p className="text-xs text-muted-foreground">{new Date(r.generated_at).toLocaleDateString("fr-FR")} — {fmt(r.amount)}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handlePreview(r)} title="Aperçu">
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleDownload(r)} title="Télécharger">
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
