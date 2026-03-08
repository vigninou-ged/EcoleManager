import { useState, useMemo } from "react";
import { CreditCard, Plus, Receipt, TrendingUp, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/api/paymentsApi";
import type { PaymentStatus } from "@/api/types";
import { students, classes } from "@/data/mockData";
import { toast } from "sonner";

const STATUS_CONFIG: Record<PaymentStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  paid: { label: "Payé", variant: "default", icon: CheckCircle },
  partial: { label: "Partiel", variant: "secondary", icon: Clock },
  pending: { label: "En attente", variant: "outline", icon: Clock },
  overdue: { label: "En retard", variant: "destructive", icon: AlertTriangle },
};

const TYPE_LABELS: Record<string, string> = {
  tuition: "Scolarité",
  registration: "Inscription",
  transport: "Transport",
  canteen: "Cantine",
  other: "Autre",
};

export default function Payments() {
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState("");

  // Create form
  const [newStudentId, setNewStudentId] = useState("");
  const [newType, setNewType] = useState("tuition");
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDueDate, setNewDueDate] = useState("");

  // Record payment form
  const [payAmount, setPayAmount] = useState("");

  const queryClient = useQueryClient();

  const { data: payments = [] } = useQuery({
    queryKey: ["payments", classFilter, statusFilter],
    queryFn: () => paymentsApi.getAll({ class_name: classFilter, status: statusFilter }),
  });

  const { data: stats } = useQuery({
    queryKey: ["payments", "stats"],
    queryFn: () => paymentsApi.getStats(),
  });

  const createPayment = useMutation({
    mutationFn: () => paymentsApi.create({
      student_id: newStudentId,
      type: newType as any,
      label: newLabel,
      amount: parseFloat(newAmount),
      due_date: newDueDate,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      toast.success("Frais créé avec succès");
      setCreateOpen(false);
      setNewStudentId(""); setNewLabel(""); setNewAmount(""); setNewDueDate("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const recordPayment = useMutation({
    mutationFn: () => paymentsApi.recordPayment({
      payment_id: selectedPaymentId,
      amount: parseFloat(payAmount),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      toast.success("Paiement enregistré avec succès");
      setPayOpen(false);
      setPayAmount("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    if (!search) return payments;
    const q = search.toLowerCase();
    return payments.filter(p => p.student_name.toLowerCase().includes(q) || p.label.toLowerCase().includes(q));
  }, [payments, search]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("fr-FR").format(amount) + " FCFA";

  const handleOpenPay = (paymentId: string) => {
    setSelectedPaymentId(paymentId);
    const payment = payments.find(p => p.id === paymentId);
    if (payment) setPayAmount(String(payment.amount - payment.amount_paid));
    setPayOpen(true);
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header flex items-center gap-2">
              <CreditCard className="w-6 h-6" />
              Paiements scolaires
            </h1>
            <p className="page-subtitle">Gestion des frais de scolarité et paiements</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Nouveau frais</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer un frais scolaire</DialogTitle>
              </DialogHeader>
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
                      <SelectItem value="tuition">Scolarité</SelectItem>
                      <SelectItem value="registration">Inscription</SelectItem>
                      <SelectItem value="transport">Transport</SelectItem>
                      <SelectItem value="canteen">Cantine</SelectItem>
                      <SelectItem value="other">Autre</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Libellé</Label>
                  <Input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Ex: Scolarité T1" />
                </div>
                <div>
                  <Label>Montant (FCFA)</Label>
                  <Input type="number" min={0} value={newAmount} onChange={e => setNewAmount(e.target.value)} />
                </div>
                <div>
                  <Label>Date d'échéance</Label>
                  <Input type="date" value={newDueDate} onChange={e => setNewDueDate(e.target.value)} />
                </div>
                <Button onClick={() => createPayment.mutate()} className="w-full" disabled={createPayment.isPending || !newStudentId || !newLabel || !newAmount}>
                  Créer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total attendu" value={formatCurrency(stats.total_expected)} icon={TrendingUp} />
            <StatCard title="Total encaissé" value={formatCurrency(stats.total_collected)} icon={CheckCircle} trendUp />
            <StatCard title="Reste à percevoir" value={formatCurrency(stats.total_pending)} icon={Clock} />
            <StatCard title="Paiements en retard" value={stats.overdue_count} icon={AlertTriangle} trendUp={false} />
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Input className="w-60" placeholder="Rechercher un élève..." value={search} onChange={e => setSearch(e.target.value)} />
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Statut" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="paid">Payé</SelectItem>
              <SelectItem value="partial">Partiel</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="overdue">En retard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Élève</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classe</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Type</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Libellé</th>
                  <th className="text-right py-3 px-2 text-muted-foreground font-medium">Montant</th>
                  <th className="text-right py-3 px-2 text-muted-foreground font-medium">Payé</th>
                  <th className="text-right py-3 px-2 text-muted-foreground font-medium">Reste</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Échéance</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Statut</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={10} className="py-8 text-center text-muted-foreground">Aucun paiement</td></tr>
                ) : (
                  filtered.map(p => {
                    const config = STATUS_CONFIG[p.status];
                    const remaining = p.amount - p.amount_paid;
                    return (
                      <tr key={p.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                        <td className="py-3 px-2 font-medium text-foreground">{p.student_name}</td>
                        <td className="py-3 px-2 text-muted-foreground">{p.class_name}</td>
                        <td className="py-3 px-2">
                          <span className="px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs">
                            {TYPE_LABELS[p.type] || p.type}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground">{p.label}</td>
                        <td className="py-3 px-2 text-right font-medium text-foreground">{formatCurrency(p.amount)}</td>
                        <td className="py-3 px-2 text-right text-green-600 font-medium">{formatCurrency(p.amount_paid)}</td>
                        <td className="py-3 px-2 text-right text-muted-foreground">{formatCurrency(remaining)}</td>
                        <td className="py-3 px-2 text-muted-foreground">{new Date(p.due_date).toLocaleDateString("fr-FR")}</td>
                        <td className="py-3 px-2">
                          <Badge variant={config.variant} className="text-xs">
                            {config.label}
                          </Badge>
                        </td>
                        <td className="py-3 px-2">
                          {p.status !== "paid" && (
                            <Button variant="outline" size="sm" onClick={() => handleOpenPay(p.id)}>
                              <Receipt className="w-3 h-3 mr-1" />
                              Encaisser
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Record payment dialog */}
        <Dialog open={payOpen} onOpenChange={setPayOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enregistrer un paiement</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Montant reçu (FCFA)</Label>
                <Input type="number" min={0} value={payAmount} onChange={e => setPayAmount(e.target.value)} />
              </div>
              <Button onClick={() => recordPayment.mutate()} className="w-full" disabled={recordPayment.isPending || !payAmount}>
                Enregistrer le paiement
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
