import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface PhotoUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentName: string;
  onPhotoValidated: (photoUrl: string, kycPassed: boolean) => void;
}

export default function PhotoUploadDialog({ open, onOpenChange, studentName, onPhotoValidated }: PhotoUploadDialogProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<"success" | "fail" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPreview(null);
    setVerifying(false);
    setResult(null);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner une image");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVerify = async () => {
    if (!preview) return;
    setVerifying(true);
    setResult(null);
    // Simulate KYC face detection (1.5s delay, 85% success rate)
    await new Promise(r => setTimeout(r, 1500));
    const passed = Math.random() > 0.15;
    setResult(passed ? "success" : "fail");
    setVerifying(false);
    if (passed) {
      toast.success("Vérification faciale réussie ✓");
    } else {
      toast.error("Vérification échouée — visage non détecté ou photo floue");
    }
  };

  const handleConfirm = () => {
    if (preview && result === "success") {
      onPhotoValidated(preview, true);
      onOpenChange(false);
      reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Photo & vérification KYC — {studentName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Upload zone */}
          <div
            className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-32 h-32 rounded-xl mx-auto object-cover" />
            ) : (
              <>
                <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Cliquez pour ajouter une photo</p>
                <p className="text-xs text-muted-foreground mt-1">JPG, PNG — Photo d'identité claire</p>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </div>

          {/* Verification result */}
          {verifying && (
            <div className="flex items-center gap-2 justify-center p-3 rounded-lg bg-accent/50">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-sm text-foreground">Vérification faciale en cours...</span>
            </div>
          )}
          {result === "success" && (
            <div className="flex items-center gap-2 justify-center p-3 rounded-lg bg-chart-2/10">
              <CheckCircle className="w-5 h-5 text-chart-2" />
              <span className="text-sm font-medium text-chart-2">Visage détecté — KYC validé</span>
            </div>
          )}
          {result === "fail" && (
            <div className="flex items-center gap-2 justify-center p-3 rounded-lg bg-destructive/10">
              <XCircle className="w-5 h-5 text-destructive" />
              <span className="text-sm font-medium text-destructive">Échec — Veuillez réessayer avec une meilleure photo</span>
            </div>
          )}

          {/* Requirements */}
          <div className="text-xs text-muted-foreground space-y-1 bg-accent/30 rounded-lg p-3">
            <p className="font-medium text-foreground text-sm mb-1">Exigences photo :</p>
            <p>• Fond uni clair</p>
            <p>• Visage bien visible, de face</p>
            <p>• Pas de lunettes de soleil ni chapeau</p>
            <p>• Résolution minimale 300×300 px</p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => { onOpenChange(false); reset(); }}>Annuler</Button>
          {preview && !result && (
            <Button onClick={handleVerify} disabled={verifying}>
              {verifying ? "Vérification..." : "Lancer la vérification KYC"}
            </Button>
          )}
          {result === "fail" && (
            <Button variant="secondary" onClick={() => { setPreview(null); setResult(null); }}>
              Nouvelle photo
            </Button>
          )}
          {result === "success" && (
            <Button onClick={handleConfirm}>Confirmer</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
