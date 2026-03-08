import { useState, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Search, CreditCard, CheckCircle, XCircle, Clock, AlertTriangle,
  Download, RefreshCw, Camera, Eye, Users, ShieldCheck, Ban, Printer, ImagePlus,
} from "lucide-react";
import { students, classes } from "@/data/mockData";
import {
  studentCards, getStudentCard, getKycLabel, getCardStatusLabel,
  type StudentCardRecord, type KycStatus, type CardStatus,
} from "@/data/studentCardsData";
import StudentCardPreview from "@/components/student-cards/StudentCardPreview";
import PhotoUploadDialog from "@/components/student-cards/PhotoUploadDialog";
import { generateCardPdf, generateBatchCardsPdf, type SchoolInfo } from "@/components/student-cards/generateCardPdf";
import { useSchool } from "@/contexts/SchoolContext";

const KYC_BADGE: Record<KycStatus, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  verified: { variant: "default", icon: CheckCircle },
  pending: { variant: "secondary", icon: Clock },
  rejected: { variant: "destructive", icon: XCircle },
  none: { variant: "outline", icon: AlertTriangle },
};

const CARD_BADGE: Record<CardStatus, { variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { variant: "default" },
  lost: { variant: "destructive" },
  reissued: { variant: "secondary" },
  none: { variant: "outline" },
};

export default function StudentCards() {
  const { currentSchool, updateSchoolLogo } = useSchool();
  const schoolInfo: SchoolInfo = {
    name: currentSchool?.name || "ÉcoleManager",
    directorName: currentSchool?.directorName || "",
    directorTitle: currentSchool?.directorTitle || "Directeur d'Établissement",
    contactEmail: currentSchool?.contactEmail || "",
    contactPhone: currentSchool?.contactPhone || "",
    logoUrl: currentSchool?.logoUrl,
    signatureUrl: currentSchool?.signatureUrl,
  };

  const handleLogoUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !currentSchool) return;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        updateSchoolLogo(currentSchool.id, base64);
        toast.success("Logo de l'école mis à jour !");
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [kycFilter, setKycFilter] = useState("all");
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Local mutable copy for demo
  const [cards, setCards] = useState<StudentCardRecord[]>([...studentCards]);

  const enriched = useMemo(() => {
    return students.map(s => ({
      student: s,
      card: cards.find(c => c.studentId === s.id) || null,
    })).filter(({ student, card }) => {
      const matchSearch = student.name.toLowerCase().includes(search.toLowerCase());
      const matchClass = classFilter === "all" || student.class === classFilter;
      const matchKyc = kycFilter === "all" || (card?.kycStatus || "none") === kycFilter;
      return matchSearch && matchClass && matchKyc;
    });
  }, [search, classFilter, kycFilter, cards]);

  const stats = useMemo(() => ({
    total: students.length,
    verified: cards.filter(c => c.kycStatus === "verified").length,
    activeCards: cards.filter(c => c.cardStatus === "active").length,
    pending: cards.filter(c => c.kycStatus === "pending").length,
  }), [cards]);

  // Printable = has active or reissued card
  const printableSelected = useMemo(() => {
    return enriched.filter(({ student, card }) =>
      selectedIds.has(student.id) && card && (card.cardStatus === "active" || card.cardStatus === "reissued")
    );
  }, [selectedIds, enriched]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === enriched.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(enriched.map(e => e.student.id)));
    }
  };

  const handleBatchPrint = () => {
    if (printableSelected.length === 0) {
      toast.error("Aucune carte active sélectionnée pour l'impression");
      return;
    }
    generateBatchCardsPdf(
      printableSelected.map(({ student, card }) => ({ student, card: card! })),
      schoolInfo
    );
    toast.success(`${printableSelected.length} carte(s) générée(s) dans un seul PDF`);
  };

  // Actions
  const openPhotoUpload = (studentId: string) => {
    setSelectedStudentId(studentId);
    setPhotoDialogOpen(true);
  };

  const handlePhotoValidated = (photoUrl: string, kycPassed: boolean) => {
    if (!selectedStudentId) return;
    setCards(prev => prev.map(c =>
      c.studentId === selectedStudentId
        ? { ...c, photo: photoUrl, kycStatus: kycPassed ? "verified" as KycStatus : "pending" as KycStatus }
        : c
    ));
  };

  const handleGenerateCard = (studentId: string) => {
    const card = cards.find(c => c.studentId === studentId);
    if (!card || card.kycStatus !== "verified") {
      toast.error("La vérification KYC doit être validée avant de générer la carte");
      return;
    }
    const newCardNumber = `CARD-${card.studentNumber.split("-")[2]}-2025`;
    setCards(prev => prev.map(c =>
      c.studentId === studentId
        ? {
            ...c,
            cardStatus: "active" as CardStatus,
            cardNumber: newCardNumber,
            issuedAt: new Date().toISOString().slice(0, 10),
            cardUsages: ["access" as const, "library" as const, "canteen" as const, "identity" as const],
          }
        : c
    ));
    toast.success("Carte générée avec succès");
  };

  const handleDownloadCard = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    const card = cards.find(c => c.studentId === studentId);
    if (!student || !card || card.cardStatus === "none") return;
    generateCardPdf(student, card, schoolInfo);
    toast.success("Carte téléchargée en PDF");
  };

  const handleReissueCard = (studentId: string) => {
    const card = cards.find(c => c.studentId === studentId);
    if (!card) return;
    const suffix = card.cardNumber?.includes("-R") ? parseInt(card.cardNumber.split("-R")[1]) + 1 : 1;
    const newNumber = `CARD-${card.studentNumber.split("-")[2]}-2025-R${suffix}`;
    setCards(prev => prev.map(c =>
      c.studentId === studentId
        ? {
            ...c,
            cardStatus: "reissued" as CardStatus,
            cardNumber: newNumber,
            issuedAt: new Date().toISOString().slice(0, 10),
          }
        : c
    ));
    toast.success("Carte rééditée — l'ancienne carte a été désactivée");
  };

  const handleMarkLost = (studentId: string) => {
    setCards(prev => prev.map(c =>
      c.studentId === studentId ? { ...c, cardStatus: "lost" as CardStatus } : c
    ));
    toast.warning("Carte signalée comme perdue");
  };

  const openPreview = (studentId: string) => {
    setPreviewStudentId(studentId);
    setPreviewDialogOpen(true);
  };

  const previewStudent = previewStudentId ? students.find(s => s.id === previewStudentId) : null;
  const previewCard = previewStudentId ? cards.find(c => c.studentId === previewStudentId) : null;

  return (
    <DashboardLayout role="directeur">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Gestion des cartes étudiants</h1>
            <p className="text-muted-foreground text-sm">Vérification KYC, génération et gestion des cartes d'identité</p>
          </div>
          <div className="flex items-center gap-3">
            {currentSchool?.logoUrl && (
              <Avatar className="w-10 h-10">
                <AvatarImage src={currentSchool.logoUrl} alt="Logo école" />
                <AvatarFallback>{currentSchool.name.charAt(0)}</AvatarFallback>
              </Avatar>
            )}
            <Button variant="outline" size="sm" onClick={handleLogoUpload} className="gap-2">
              <ImagePlus className="w-4 h-4" />
              {currentSchool?.logoUrl ? "Changer le logo" : "Ajouter un logo"}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total élèves", value: stats.total, icon: Users, color: "text-primary" },
            { label: "KYC vérifiés", value: stats.verified, icon: ShieldCheck, color: "text-chart-2" },
            { label: "Cartes actives", value: stats.activeCards, icon: CreditCard, color: "text-chart-4" },
            { label: "En attente KYC", value: stats.pending, icon: Clock, color: "text-chart-5" },
          ].map((s, i) => (
            <Card key={i}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher un élève..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Classe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les classes</SelectItem>
              {classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={kycFilter} onValueChange={setKycFilter}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Statut KYC" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="verified">Vérifié</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="rejected">Rejeté</SelectItem>
              <SelectItem value="none">Non soumis</SelectItem>
            </SelectContent>
          </Select>
          {selectedIds.size > 0 && (
            <Button onClick={handleBatchPrint} className="gap-2">
              <Printer className="w-4 h-4" />
              Imprimer {printableSelected.length} carte(s)
            </Button>
          )}
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Liste des étudiants</CardTitle>
            <CardDescription>{enriched.length} résultat(s)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={selectedIds.size === enriched.length && enriched.length > 0}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Élève</TableHead>
                    <TableHead>N° Étudiant</TableHead>
                    <TableHead>Classe</TableHead>
                    <TableHead>Statut KYC</TableHead>
                    <TableHead>Carte</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enriched.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Aucun élève trouvé</TableCell>
                    </TableRow>
                  ) : enriched.map(({ student, card }) => {
                    const kyc = card?.kycStatus || "none";
                    const cardSt = card?.cardStatus || "none";
                    const KycIcon = KYC_BADGE[kyc].icon;
                    return (
                      <TableRow key={student.id} className={selectedIds.has(student.id) ? "bg-primary/5" : ""}>
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(student.id)}
                            onCheckedChange={() => toggleSelect(student.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                              {card?.photo ? (
                                <img src={card.photo} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-xs font-bold text-primary">{student.name.split(" ").map(n => n[0]).join("")}</span>
                              )}
                            </div>
                            <span className="font-medium text-sm text-foreground">{student.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground font-mono">{card?.studentNumber || "—"}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{student.class}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={KYC_BADGE[kyc].variant} className="gap-1 text-xs">
                            <KycIcon className="w-3 h-3" />
                            {getKycLabel(kyc)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={CARD_BADGE[cardSt].variant} className="text-xs">
                            {getCardStatusLabel(cardSt)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" title="Photo & KYC" onClick={() => openPhotoUpload(student.id)}>
                              <Camera className="w-4 h-4" />
                            </Button>
                            {kyc === "verified" && cardSt === "none" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8" title="Générer carte" onClick={() => handleGenerateCard(student.id)}>
                                <CreditCard className="w-4 h-4" />
                              </Button>
                            )}
                            {(cardSt === "active" || cardSt === "reissued") && (
                              <>
                                <Button variant="ghost" size="icon" className="h-8 w-8" title="Aperçu carte" onClick={() => openPreview(student.id)}>
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" title="Télécharger PDF" onClick={() => handleDownloadCard(student.id)}>
                                  <Download className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" title="Signaler perdue" onClick={() => handleMarkLost(student.id)}>
                                  <Ban className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                            {cardSt === "lost" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8" title="Réémettre carte" onClick={() => handleReissueCard(student.id)}>
                                <RefreshCw className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Photo Upload Dialog */}
      {selectedStudentId && (
        <PhotoUploadDialog
          open={photoDialogOpen}
          onOpenChange={setPhotoDialogOpen}
          studentName={students.find(s => s.id === selectedStudentId)?.name || ""}
          onPhotoValidated={handlePhotoValidated}
        />
      )}

      {/* Card Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Aperçu de la carte</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center py-4">
            {previewStudent && previewCard && (
              <StudentCardPreview student={previewStudent} card={previewCard} />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPreviewDialogOpen(false)}>Fermer</Button>
            {previewStudentId && (
              <Button onClick={() => handleDownloadCard(previewStudentId!)}>
                <Download className="w-4 h-4 mr-2" /> Télécharger PDF
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
