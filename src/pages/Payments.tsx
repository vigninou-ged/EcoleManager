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
import type { Payment, PaymentReceipt, PaymentStatus, PaymentType } from "@/api/types";
import { useTenantData } from "@/hooks/useTenantData";
import { toast } from "sonner";
import { downloadReceipt, openReceiptPreview, type ReceiptData } from "@/lib/receiptPdf";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useSchool } from "@/contexts/SchoolContext";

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
  const { students, classes } = useTenantData();
  const { currentSchool } = useSchool();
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
      student_id: newStudentId, type: newType as PaymentType, label: newLabel,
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
        schoolName: currentSchool?.name || "Établissement",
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

            {/* Payments table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Élève</TableHead>
                      <TableHead>Libellé</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                      <TableHead className="text-right">Payé</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Échéance</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Aucun paiement trouvé</TableCell></TableRow>
                    ) : filtered.map(p => {
                      const cfg = STATUS_CONFIG[p.status];
                      const Icon = cfg.icon;
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.student_name}</TableCell>
                          <TableCell>{p.label}</TableCell>
                          <TableCell><Badge variant="outline" className="text-xs">{TYPE_LABELS[p.type]}</Badge></TableCell>
                          <TableCell className="text-right">{fmt(p.amount)}</TableCell>
                          <TableCell className="text-right">{fmt(p.amount_paid)}</TableCell>
                          <TableCell>
                            <Badge variant={cfg.variant} className="gap-1 text-xs">
                              <Icon className="w-3 h-3" />{cfg.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">{p.due_date}</TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              {p.status !== "paid" && (
                                <Button variant="ghost" size="sm" onClick={() => handleOpenPay(p)}>
                                  <CreditCard className="w-4 h-4 mr-1" />Payer
                                </Button>
                              )}
                              <Button variant="ghost" size="sm" onClick={() => handleViewReceipts(p)}>
                                <Receipt className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
                  <UserX className="w-5 h-5 text-destructive" />
                  Élèves défaillants
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Élève</TableHead>
                      <TableHead>Classe</TableHead>
                      <TableHead className="text-right">Total dû</TableHead>
                      <TableHead className="text-right">Montant payé</TableHead>
                      <TableHead className="text-right">Reste à payer</TableHead>
                      <TableHead>Jours de retard</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {defaulters.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Aucun défaillant</TableCell></TableRow>
                    ) : defaulters.map(d => (
                      <TableRow key={d.student_id}>
                        <TableCell className="font-medium">{d.student_name}</TableCell>
                        <TableCell><Badge variant="outline">{d.class_name}</Badge></TableCell>
                        <TableCell className="text-right">{fmt(d.total_due)}</TableCell>
                        <TableCell className="text-right">{fmt(d.total_paid)}</TableCell>
                        <TableCell className="text-right font-semibold text-destructive">{fmt(d.total_remaining)}</TableCell>
                        <TableCell>
                          <Badge variant="destructive">En retard</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ REPORTS TAB ═══ */}
          <TabsContent value="reports" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rapports financiers</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                Les rapports détaillés seront disponibles prochainement.
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Pay dialog */}
        <Dialog open={payOpen} onOpenChange={setPayOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Enregistrer un paiement</DialogTitle></DialogHeader>
            {selectedPayment && (
              <div className="space-y-4 mt-4">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-sm"><strong>{selectedPayment.student_name}</strong> — {selectedPayment.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Reste à payer: <strong>{fmt(selectedPayment.amount - selectedPayment.amount_paid)}</strong>
                  </p>
                </div>
                <div>
                  <Label>Montant du paiement (FCFA)</Label>
                  <Input type="number" min={0} max={selectedPayment.amount - selectedPayment.amount_paid} value={payAmount} onChange={e => setPayAmount(e.target.value)} />
                </div>
                <Button onClick={() => recordPayment.mutate()} className="w-full" disabled={recordPayment.isPending || !payAmount}>
                  <CreditCard className="w-4 h-4 mr-2" />Enregistrer le paiement
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Receipt preview dialog */}
        <Dialog open={receiptPreviewOpen} onOpenChange={setReceiptPreviewOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Reçus de paiement</DialogTitle></DialogHeader>
            {selectedPayment && (
              <div className="space-y-3 mt-4">
                <div className="p-3 rounded-lg bg-secondary/50 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Reçu #{selectedPayment.id}</p>
                    <p className="text-xs text-muted-foreground">{selectedPayment.created_at} — {fmt(selectedPayment.amount_paid)}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
