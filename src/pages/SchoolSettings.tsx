import { useState, useRef, useCallback, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Building2, Save, ImagePlus, Trash2, PenLine, Eraser } from "lucide-react";
import { useSchool } from "@/contexts/SchoolContext";
import { toast } from "sonner";

// ─── Signature Pad Component ───────────────────────────────
function SignaturePad({ initialValue, onChange }: { initialValue?: string; onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    ctx.scale(2, 2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2;
    ctx.strokeStyle = "hsl(222 47% 11%)";

    if (initialValue) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.offsetWidth, canvas.offsetHeight);
      };
      img.src = initialValue;
    }
  }, []);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    const ctx = canvasRef.current!.getContext("2d")!;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const ctx = canvasRef.current!.getContext("2d")!;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current!;
    onChange(canvas.toDataURL("image/png"));
  };

  const clear = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onChange("");
  };

  return (
    <div className="space-y-2">
      <div className="relative border border-border rounded-lg overflow-hidden bg-card">
        <canvas
          ref={canvasRef}
          className="w-full h-32 cursor-crosshair touch-none"
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
        <div className="absolute bottom-2 left-3 text-xs text-muted-foreground pointer-events-none">
          Signez ici ✍️
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={clear} className="gap-2 text-muted-foreground">
        <Eraser className="w-3 h-3" />
        Effacer la signature
      </Button>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────
export default function SchoolSettings() {
  const { currentSchool, updateSchool, updateSchoolLogo } = useSchool();

  const [name, setName] = useState(currentSchool?.name || "");
  const [directorName, setDirectorName] = useState(currentSchool?.directorName || "");
  const [directorTitle, setDirectorTitle] = useState(currentSchool?.directorTitle || "");
  const [contactEmail, setContactEmail] = useState(currentSchool?.contactEmail || "");
  const [contactPhone, setContactPhone] = useState(currentSchool?.contactPhone || "");
  const [signatureUrl, setSignatureUrl] = useState(currentSchool?.signatureUrl || "");

  const handleSave = () => {
    if (!currentSchool) return;
    updateSchool(currentSchool.id, { name, directorName, directorTitle, contactEmail, contactPhone, signatureUrl });
    if (signatureUrl) {
      localStorage.setItem(`school_signature_${currentSchool.id}`, signatureUrl);
    } else {
      localStorage.removeItem(`school_signature_${currentSchool.id}`);
    }
    toast.success("Paramètres de l'école enregistrés !");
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
        updateSchoolLogo(currentSchool.id, reader.result as string);
        toast.success("Logo mis à jour !");
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleRemoveLogo = () => {
    if (!currentSchool) return;
    updateSchoolLogo(currentSchool.id, "");
    toast.success("Logo supprimé");
  };

  if (!currentSchool) return null;

  return (
    <DashboardLayout role="directeur">
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Paramètres de l'école</h1>
          <p className="text-muted-foreground text-sm">Configurez les informations de votre établissement</p>
        </div>

        {/* Logo */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Logo de l'établissement</CardTitle>
            <CardDescription>Ce logo apparaîtra sur les cartes étudiants et documents officiels</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20 rounded-lg">
                {currentSchool.logoUrl ? (
                  <AvatarImage src={currentSchool.logoUrl} alt="Logo" />
                ) : null}
                <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-xl">
                  <Building2 className="w-8 h-8" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" onClick={handleLogoUpload} className="gap-2">
                  <ImagePlus className="w-4 h-4" />
                  {currentSchool.logoUrl ? "Changer le logo" : "Ajouter un logo"}
                </Button>
                {currentSchool.logoUrl && (
                  <Button variant="ghost" size="sm" onClick={handleRemoveLogo} className="gap-2 text-destructive hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                    Supprimer
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Infos générales */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Informations générales</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="school-name">Nom de l'établissement</Label>
              <Input id="school-name" value={name} onChange={e => setName(e.target.value)} placeholder="Lycée Excellence" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact-email">Email de contact</Label>
                <Input id="contact-email" type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="direction@lycee.sn" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-phone">Téléphone</Label>
                <Input id="contact-phone" value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="+221 33 800 00 00" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Directeur */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Direction</CardTitle>
            <CardDescription>Ces informations apparaissent sur le verso des cartes étudiants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="director-name">Nom du directeur</Label>
              <Input id="director-name" value={directorName} onChange={e => setDirectorName(e.target.value)} placeholder="M. Abdoulaye Ndiaye" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="director-title">Titre / Fonction</Label>
              <Input id="director-title" value={directorTitle} onChange={e => setDirectorTitle(e.target.value)} placeholder="Directeur d'Établissement" />
            </div>
          </CardContent>
        </Card>

        {/* Signature */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PenLine className="w-4 h-4" />
              Signature du directeur
            </CardTitle>
            <CardDescription>Dessinez la signature qui apparaîtra sur les cartes étudiants et documents officiels</CardDescription>
          </CardHeader>
          <CardContent>
            {currentSchool.signatureUrl && (
              <div className="mb-3">
                <p className="text-xs text-muted-foreground mb-1">Signature actuelle :</p>
                <img src={currentSchool.signatureUrl} alt="Signature" className="h-12 border border-border rounded p-1 bg-card" />
              </div>
            )}
            <SignaturePad initialValue={currentSchool.signatureUrl} onChange={setSignatureUrl} />
          </CardContent>
        </Card>

        <Button onClick={handleSave} className="gap-2">
          <Save className="w-4 h-4" />
          Enregistrer les modifications
        </Button>
      </div>
    </DashboardLayout>
  );
}
