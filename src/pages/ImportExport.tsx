import { useState, useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Upload, Download, FileText, Users, GraduationCap, CreditCard,
  CheckCircle, XCircle,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ─── CSV Utilities ─────────────────────────────────────────
function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = lines[0].split(";").map(h => h.trim());
  const rows = lines.slice(1).map(l => l.split(";").map(c => c.trim()));
  return { headers, rows };
}

function toCSV(headers: string[], rows: string[][]): string {
  return [headers.join(";"), ...rows.map(r => r.join(";"))].join("\n");
}

function downloadCSV(filename: string, content: string) {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPDF(filename: string, title: string, headers: string[], rows: string[][]) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(title, 14, 20);
  doc.setFontSize(10);
  doc.text(`Exporté le ${new Date().toLocaleDateString("fr-FR")}`, 14, 28);
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 34,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [59, 130, 246] },
  });
  doc.save(filename);
}

// ─── Validation schemas (grades & payments only) ───────────
interface ValidationResult {
  valid: boolean;
  errors: { row: number; field: string; message: string }[];
  data: string[][];
}

const SCHEMAS: Record<string, { headers: string[]; validate: (row: string[], idx: number) => { field: string; message: string }[] }> = {
  grades: {
    headers: ["student_email", "matiere", "note", "trimestre", "type"],
    validate: (row) => {
      const errors: { field: string; message: string }[] = [];
      if (!row[0]?.trim()) errors.push({ field: "student_email", message: "Email requis" });
      if (!row[1]?.trim()) errors.push({ field: "matiere", message: "Matière requise" });
      const grade = parseFloat(row[2]);
      if (isNaN(grade) || grade < 0 || grade > 20) errors.push({ field: "note", message: "Note entre 0 et 20" });
      const term = parseInt(row[3]);
      if (![1, 2, 3].includes(term)) errors.push({ field: "trimestre", message: "Trimestre 1, 2 ou 3" });
      if (!["interrogation", "devoir"].includes(row[4]?.trim())) errors.push({ field: "type", message: "Type: interrogation ou devoir" });
      return errors;
    },
  },
  payments: {
    headers: ["student_email", "type", "label", "montant", "date_echeance"],
    validate: (row) => {
      const errors: { field: string; message: string }[] = [];
      if (!row[0]?.trim()) errors.push({ field: "student_email", message: "Email requis" });
      if (!["tuition", "registration", "transport", "canteen", "other"].includes(row[1]?.trim())) errors.push({ field: "type", message: "Type invalide" });
      if (!row[2]?.trim()) errors.push({ field: "label", message: "Libellé requis" });
      const amount = parseFloat(row[3]);
      if (isNaN(amount) || amount <= 0) errors.push({ field: "montant", message: "Montant positif requis" });
      if (!row[4]?.match(/^\d{4}-\d{2}-\d{2}$/)) errors.push({ field: "date_echeance", message: "Format YYYY-MM-DD" });
      return errors;
    },
  },
};

// ─── Mock export data ──────────────────────────────────────
const MOCK_EXPORTS: Record<string, { headers: string[]; rows: string[][] }> = {
  students: {
    headers: ["nom", "prenom", "email", "classe", "parent_email"],
    rows: [
      ["Diallo", "Aminata", "aminata@ecole.fr", "6ème A", "fatou@parent.fr"],
      ["Sow", "Moussa", "moussa@ecole.fr", "5ème B", "aissatou@parent.fr"],
      ["Ndiaye", "Fatou", "fatou.n@ecole.fr", "4ème A", "ibra@parent.fr"],
      ["Bâ", "Ibrahim", "ibrahim@ecole.fr", "3ème A", "mariama@parent.fr"],
      ["Sy", "Awa", "awa@ecole.fr", "6ème B", "ousmane@parent.fr"],
    ],
  },
  grades: {
    headers: ["student_email", "matiere", "note", "trimestre", "type"],
    rows: [
      ["aminata@ecole.fr", "Mathématiques", "15", "1", "devoir"],
      ["aminata@ecole.fr", "Français", "17", "1", "interrogation"],
      ["moussa@ecole.fr", "Mathématiques", "12", "1", "devoir"],
      ["fatou.n@ecole.fr", "Physique", "14", "1", "interrogation"],
      ["ibrahim@ecole.fr", "SVT", "16", "1", "devoir"],
    ],
  },
  payments: {
    headers: ["student_email", "type", "label", "montant", "date_echeance"],
    rows: [
      ["aminata@ecole.fr", "tuition", "Scolarité T1", "150000", "2024-11-30"],
      ["moussa@ecole.fr", "tuition", "Scolarité T1", "150000", "2024-11-30"],
      ["fatou.n@ecole.fr", "transport", "Transport Oct-Déc", "25000", "2024-10-15"],
      ["ibrahim@ecole.fr", "canteen", "Cantine Oct", "15000", "2024-10-31"],
      ["awa@ecole.fr", "registration", "Inscription 2024", "50000", "2024-09-15"],
    ],
  },
};

// ─── Component ─────────────────────────────────────────────
type DataType = "students" | "grades" | "payments";

const DATA_TYPE_META: Record<DataType, { label: string; icon: React.ElementType; desc: string; canImport: boolean }> = {
  students: { label: "Élèves", icon: Users, desc: "Exporter la liste des élèves", canImport: false },
  grades: { label: "Notes", icon: GraduationCap, desc: "Importer ou exporter les notes et évaluations", canImport: true },
  payments: { label: "Paiements", icon: CreditCard, desc: "Importer ou exporter les données de paiement", canImport: true },
};

export default function ImportExport() {
  const [activeTab, setActiveTab] = useState<DataType>("students");
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importType, setImportType] = useState<DataType>("grades");
  const [parsedData, setParsedData] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Export CSV ──
  const handleExportCSV = (type: DataType) => {
    const data = MOCK_EXPORTS[type];
    const csv = toCSV(data.headers, data.rows);
    downloadCSV(`export_${type}_${new Date().toISOString().slice(0, 10)}.csv`, csv);
    toast.success(`Export CSV ${DATA_TYPE_META[type].label} téléchargé`);
  };

  // ── Export PDF ──
  const handleExportPDF = (type: DataType) => {
    const data = MOCK_EXPORTS[type];
    downloadPDF(
      `export_${type}_${new Date().toISOString().slice(0, 10)}.pdf`,
      `Export ${DATA_TYPE_META[type].label}`,
      data.headers,
      data.rows
    );
    toast.success(`Export PDF ${DATA_TYPE_META[type].label} téléchargé`);
  };

  // ── Import ──
  const openImportDialog = (type: DataType) => {
    setImportType(type);
    setParsedData(null);
    setValidation(null);
    setImportDialogOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCSV(text);
      setParsedData(parsed);
      const schema = SCHEMAS[importType];
      const errors: ValidationResult["errors"] = [];
      parsed.rows.forEach((row, idx) => {
        const rowErrors = schema.validate(row, idx);
        rowErrors.forEach(e => errors.push({ row: idx + 2, ...e }));
      });
      setValidation({ valid: errors.length === 0, errors, data: parsed.rows });
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleImport = async () => {
    if (!validation?.valid) return;
    setImporting(true);
    await new Promise(r => setTimeout(r, 1500));
    setImporting(false);
    setImportDialogOpen(false);
    toast.success(`${parsedData?.rows.length} ${DATA_TYPE_META[importType].label.toLowerCase()} importé(e)s avec succès`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Import / Export</h1>
          <p className="text-muted-foreground text-sm">Gérez vos données en masse (CSV & PDF)</p>
        </div>

        <Tabs value={activeTab} onValueChange={v => setActiveTab(v as DataType)}>
          <TabsList>
            {(Object.entries(DATA_TYPE_META) as [DataType, typeof DATA_TYPE_META["students"]][]).map(([key, meta]) => (
              <TabsTrigger key={key} value={key} className="gap-2">
                <meta.icon className="w-4 h-4" />
                {meta.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {(Object.entries(DATA_TYPE_META) as [DataType, typeof DATA_TYPE_META["students"]][]).map(([key, meta]) => (
            <TabsContent key={key} value={key} className="space-y-4">
              {/* Actions */}
              <div className={`grid grid-cols-1 gap-4 ${meta.canImport ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
                {meta.canImport && (
                  <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => openImportDialog(key)}>
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Upload className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">Importer {meta.label}</p>
                        <p className="text-xs text-muted-foreground">Charger un fichier CSV</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
                <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => handleExportCSV(key)}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
                      <Download className="w-5 h-5 text-chart-2" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">Exporter CSV</p>
                      <p className="text-xs text-muted-foreground">Télécharger en CSV</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => handleExportPDF(key)}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-destructive" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">Exporter PDF</p>
                      <p className="text-xs text-muted-foreground">Télécharger en PDF</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Preview of existing data */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Aperçu des données actuelles</CardTitle>
                  <CardDescription>{MOCK_EXPORTS[key].rows.length} enregistrements</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {MOCK_EXPORTS[key].headers.map(h => (
                          <TableHead key={h}>{h}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MOCK_EXPORTS[key].rows.map((row, i) => (
                        <TableRow key={i}>
                          {row.map((cell, j) => (
                            <TableCell key={j} className="text-sm">{cell}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Format info for importable types */}
              {meta.canImport && SCHEMAS[key] && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Format d'import attendu</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">Séparateur : <strong>point-virgule (;)</strong> — Encodage : <strong>UTF-8</strong></p>
                      <div className="flex flex-wrap gap-2">
                        {SCHEMAS[key].headers.map(h => (
                          <Badge key={h} variant="outline" className="text-xs">{h}</Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Import Dialog (grades & payments only) */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Importer {DATA_TYPE_META[importType].label}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-foreground font-medium">Cliquez pour sélectionner un fichier CSV</p>
              <p className="text-xs text-muted-foreground mt-1">Séparateur : point-virgule (;)</p>
              <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleFileSelect} />
            </div>

            {validation && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {validation.valid ? (
                    <><CheckCircle className="w-5 h-5 text-chart-2" /><span className="text-sm font-medium text-chart-2">Validation réussie — {parsedData?.rows.length} lignes</span></>
                  ) : (
                    <><XCircle className="w-5 h-5 text-destructive" /><span className="text-sm font-medium text-destructive">{validation.errors.length} erreur(s) détectée(s)</span></>
                  )}
                </div>

                {validation.errors.length > 0 && (
                  <div className="max-h-40 overflow-auto bg-destructive/5 rounded-lg p-3 space-y-1">
                    {validation.errors.slice(0, 20).map((err, i) => (
                      <p key={i} className="text-xs text-destructive">
                        Ligne {err.row} — <strong>{err.field}</strong> : {err.message}
                      </p>
                    ))}
                    {validation.errors.length > 20 && (
                      <p className="text-xs text-muted-foreground">... et {validation.errors.length - 20} autres erreurs</p>
                    )}
                  </div>
                )}

                {parsedData && parsedData.rows.length > 0 && (
                  <div className="max-h-60 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">#</TableHead>
                          {parsedData.headers.map(h => <TableHead key={h}>{h}</TableHead>)}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedData.rows.slice(0, 10).map((row, i) => {
                          const rowErrors = validation.errors.filter(e => e.row === i + 2);
                          return (
                            <TableRow key={i} className={rowErrors.length > 0 ? "bg-destructive/5" : ""}>
                              <TableCell className="text-xs text-muted-foreground">{i + 2}</TableCell>
                              {row.map((cell, j) => (
                                <TableCell key={j} className="text-sm">{cell}</TableCell>
                              ))}
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    {parsedData.rows.length > 10 && (
                      <p className="text-xs text-muted-foreground text-center mt-2">Aperçu limité à 10 lignes sur {parsedData.rows.length}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleImport} disabled={!validation?.valid || importing}>
              {importing ? "Importation..." : `Importer ${parsedData?.rows.length || 0} lignes`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
