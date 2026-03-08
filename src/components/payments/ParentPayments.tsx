import { useState } from "react";
import { CreditCard, Receipt, Download, Eye, CheckCircle, Clock, AlertTriangle, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "@/api/paymentsApi";
import type { Payment, PaymentReceipt, PaymentStatus } from "@/api/types";
import { toast } from "sonner";
import { downloadReceipt, openReceiptPreview } from "@/lib/receiptPdf";

const STATUS_CONFIG: Record<PaymentStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  paid: { label: "Payé", variant: "default" },
  partial: { label: "Partiel", variant: "secondary" },
  pending: { label: "En attente", variant: "outline" },
  overdue: { label: "En retard", variant: "destructive" },
};

const TYPE_LABELS: Record<string, string> = {
  tuition: "Scolarité", registration: "Inscription", transport: "Transport", canteen: "Cantine", other: "Autre",
};

const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";

interface Props {
  studentId: string;
  studentName: string;
}

export default function ParentPayments({ studentId, studentName }: Props) {
  const [payOpen, setPayOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("card");
  const [receiptViewOpen, setReceiptViewOpen] = useState(false);
  const [viewPayment, setViewPayment] = useState<Payment | null>(null);

  const queryClient = useQueryClient();

  const { data: summary } = useQuery({
    queryKey: ["student-fees", studentId],
    queryFn: () => paymentsApi.getStudentFeesSummary(studentId),
  });

  const payOnline = useMutation({
    mutationFn: () => paymentsApi.payOnline({
      payment_id: selectedPayment!.id,
      amount: parseFloat(payAmount),
      method: payMethod,
    }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["student-fees"] });
      toast.success("Paiement effectué avec succès !", {
        description: `Reçu ${result.receipt.receipt_number} téléchargé. Un email de confirmation a été envoyé au parent.`,
      });
      setPayOpen(false);
      setPayAmount("");
      downloadReceipt({
        receipt: result.receipt,
        payment: result.payment,
        schoolName: "Lycée Excellence",
        schoolAddress: "Dakar, Sénégal",
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!summary) return null;

  const progress = summary.total_due > 0 ? Math.round((summary.total_paid / summary.total_due) * 100) : 0;

  const handlePay = (payment: Payment) => {
    setSelectedPayment(payment);
    setPayAmount(String(payment.amount - payment.amount_paid));
    setPayOpen(true);
  };

  const handleViewReceipts = (payment: Payment) => {
    setViewPayment(payment);
    setReceiptViewOpen(true);
  };

  const unpaidItems = summary.payments.filter(p => p.status !== "paid");
  const paidItems = summary.payments.filter(p => p.status === "paid");

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Total des frais</p>
                <p className="text-sm font-bold text-foreground">{fmt(summary.total_due)}</p>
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
                <p className="text-[11px] text-muted-foreground">Déjà payé</p>
                <p className="text-sm font-bold text-foreground">{fmt(summary.total_paid)}</p>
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
                <p className="text-[11px] text-muted-foreground">Reste à payer</p>
                <p className="text-sm font-bold text-destructive">{fmt(summary.total_remaining)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-foreground">Progression des paiements</p>
            <p className="text-sm font-bold text-primary">{progress}%</p>
          </div>
          <Progress value={progress} className="h-3" />
        </CardContent>
      </Card>

      {/* Unpaid fees */}
      {unpaidItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Frais à régler ({unpaidItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {unpaidItems.map(p => {
                const remaining = p.amount - p.amount_paid;
                const config = STATUS_CONFIG[p.status];
                return (
                  <div key={p.id} className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-accent/50 transition-colors">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm text-foreground">{p.label}</p>
                        <Badge variant="outline" className="text-[10px]">{TYPE_LABELS[p.type]}</Badge>
                        <Badge variant={config.variant} className="text-[10px]">{config.label}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Échéance: {new Date(p.due_date).toLocaleDateString("fr-FR")}
                        {p.amount_paid > 0 && ` • Déjà payé: ${fmt(p.amount_paid)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-bold text-destructive">{fmt(remaining)}</p>
                        <p className="text-[10px] text-muted-foreground">sur {fmt(p.amount)}</p>
                      </div>
                      <Button size="sm" onClick={() => handlePay(p)}>
                        <Wallet className="w-3.5 h-3.5 mr-1.5" />
                        Payer
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Paid fees & receipts */}
      {paidItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-chart-2" />
              Frais réglés ({paidItems.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Frais</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>Payé le</TableHead>
                  <TableHead>Reçu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paidItems.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.label}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{TYPE_LABELS[p.type]}</Badge></TableCell>
                    <TableCell className="text-right font-medium">{fmt(p.amount)}</TableCell>
                    <TableCell className="text-muted-foreground">{p.paid_at ? new Date(p.paid_at).toLocaleDateString("fr-FR") : "—"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleViewReceipts(p)}>
                        <Receipt className="w-3.5 h-3.5 mr-1" />Reçu
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Online payment dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Paiement en ligne</DialogTitle></DialogHeader>
          {selectedPayment && (
            <div className="space-y-4 mt-2">
              <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
                <p className="font-medium text-foreground">{selectedPayment.label}</p>
                <p className="text-muted-foreground">Montant dû: {fmt(selectedPayment.amount)}</p>
                {selectedPayment.amount_paid > 0 && <p className="text-muted-foreground">Déjà payé: {fmt(selectedPayment.amount_paid)}</p>}
                <p className="font-semibold text-destructive">Reste à payer: {fmt(selectedPayment.amount - selectedPayment.amount_paid)}</p>
              </div>

              <div>
                <Label>Mode de paiement</Label>
                <Select value={payMethod} onValueChange={setPayMethod}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="card">💳 Carte bancaire</SelectItem>
                    <SelectItem value="mobile">📱 Mobile Money</SelectItem>
                    <SelectItem value="transfer">🏦 Virement bancaire</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Montant à payer (FCFA)</Label>
                <Input type="number" min={0} max={selectedPayment.amount - selectedPayment.amount_paid} value={payAmount} onChange={e => setPayAmount(e.target.value)} />
              </div>

              <p className="text-xs text-muted-foreground">
                Un reçu de paiement sera généré et téléchargé automatiquement après la transaction.
              </p>

              <Button onClick={() => payOnline.mutate()} className="w-full" disabled={payOnline.isPending || !payAmount || parseFloat(payAmount) <= 0}>
                {payOnline.isPending ? "Traitement..." : (
                  <>
                    <Wallet className="w-4 h-4 mr-2" />
                    Payer {payAmount ? fmt(parseFloat(payAmount)) : ""}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Receipt viewer */}
      <ReceiptViewerDialog open={receiptViewOpen} onOpenChange={setReceiptViewOpen} payment={viewPayment} />
    </div>
  );
}

function ReceiptViewerDialog({ open, onOpenChange, payment }: { open: boolean; onOpenChange: (v: boolean) => void; payment: Payment | null }) {
  const { data: receipts = [] } = useQuery({
    queryKey: ["receipts", payment?.id],
    queryFn: () => paymentsApi.getReceipts(payment!.id),
    enabled: !!payment && open,
  });

  if (!payment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Reçus — {payment.label}</DialogTitle></DialogHeader>
        <div className="space-y-3 mt-2">
          {receipts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Aucun reçu</p>
          ) : (
            receipts.map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="text-sm font-medium">{r.receipt_number}</p>
                  <p className="text-xs text-muted-foreground">{new Date(r.generated_at).toLocaleDateString("fr-FR")} — {fmt(r.amount)}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openReceiptPreview({ receipt: r, payment, schoolName: "Lycée Excellence", schoolAddress: "Dakar, Sénégal" })}>
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadReceipt({ receipt: r, payment, schoolName: "Lycée Excellence", schoolAddress: "Dakar, Sénégal" })}>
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
