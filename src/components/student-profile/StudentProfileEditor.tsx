import { useState } from "react";
import { Camera, Edit2, Save, CheckCircle, Clock, XCircle, AlertTriangle, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getKycLabel, type KycStatus } from "@/data/studentCardsData";
import type { StudentCardRecord } from "@/data/studentCardsData";
import type { Student } from "@/data/mockData";
import PhotoUploadDialog from "@/components/student-cards/PhotoUploadDialog";
import StudentCardPreview from "@/components/student-cards/StudentCardPreview";
import { generateCardPdf, type SchoolInfo } from "@/components/student-cards/generateCardPdf";
import { toast } from "sonner";

interface Props {
  student: Student;
  localCard: StudentCardRecord | null;
  setLocalCard: React.Dispatch<React.SetStateAction<StudentCardRecord | null>>;
  schoolInfo: SchoolInfo;
}

export default function StudentProfileEditor({ student, localCard, setLocalCard, schoolInfo }: Props) {
  const [editing, setEditing] = useState(false);
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false);
  const [editName, setEditName] = useState(student.name);
  const [editEmail, setEditEmail] = useState(student.email);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Mon profil</CardTitle>
            {!editing ? (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Edit2 className="w-4 h-4 mr-2" /> Modifier
              </Button>
            ) : (
              <Button size="sm" onClick={() => { setEditing(false); toast.success("Informations mises à jour (simulation)"); }}>
                <Save className="w-4 h-4 mr-2" /> Enregistrer
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-6">
            {/* Photo + KYC */}
            <div className="flex flex-col items-center gap-3">
              <div
                className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                onClick={() => setPhotoDialogOpen(true)}
              >
                {localCard?.photo ? (
                  <img src={localCard.photo} alt="Photo" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-8 h-8 text-muted-foreground" />
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => setPhotoDialogOpen(true)} className="gap-1.5">
                <Camera className="w-3.5 h-3.5" />
                {localCard?.photo ? "Changer la photo" : "Ajouter une photo"}
              </Button>
              {localCard && (
                <Badge
                  variant={
                    localCard.kycStatus === "verified" ? "default" :
                    localCard.kycStatus === "pending" ? "secondary" :
                    localCard.kycStatus === "rejected" ? "destructive" : "outline"
                  }
                  className="gap-1"
                >
                  {localCard.kycStatus === "verified" && <CheckCircle className="w-3 h-3" />}
                  {localCard.kycStatus === "pending" && <Clock className="w-3 h-3" />}
                  {localCard.kycStatus === "rejected" && <XCircle className="w-3 h-3" />}
                  {localCard.kycStatus === "none" && <AlertTriangle className="w-3 h-3" />}
                  KYC : {getKycLabel(localCard.kycStatus)}
                </Badge>
              )}
            </div>

            {/* Info fields */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Nom complet</label>
                {editing ? <Input value={editName} onChange={e => setEditName(e.target.value)} /> : <p className="text-sm font-medium text-foreground">{editName}</p>}
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Email</label>
                {editing ? <Input value={editEmail} onChange={e => setEditEmail(e.target.value)} /> : <p className="text-sm font-medium text-foreground">{editEmail}</p>}
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Classe</label>
                <p className="text-sm font-medium text-foreground">{student.class}</p>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">N° Étudiant</label>
                <p className="text-sm font-medium text-foreground font-mono">{localCard?.studentNumber || "—"}</p>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Date de naissance</label>
                <p className="text-sm font-medium text-foreground">
                  {localCard?.dateOfBirth ? new Date(localCard.dateOfBirth).toLocaleDateString("fr-FR") : "—"}
                </p>
              </div>
              <div>
                <label className="text-xs text-muted-foreground font-medium mb-1 block">Parent</label>
                <p className="text-sm font-medium text-foreground">{student.parentName}</p>
              </div>
            </div>

            {/* Card preview */}
            {localCard && (localCard.cardStatus === "active" || localCard.cardStatus === "reissued") && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-xs text-muted-foreground font-medium">Ma carte</p>
                <div className="transform scale-75 origin-top">
                  <StudentCardPreview student={student} card={localCard} />
                </div>
                <Button size="sm" className="gap-2" onClick={() => { generateCardPdf(student, localCard, schoolInfo); toast.success("Carte téléchargée en PDF"); }}>
                  <CreditCard className="w-4 h-4" /> Télécharger ma carte
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <PhotoUploadDialog
        open={photoDialogOpen}
        onOpenChange={setPhotoDialogOpen}
        studentName={student.name}
        onPhotoValidated={(photoUrl, kycPassed) => {
          setLocalCard(prev => prev ? { ...prev, photo: photoUrl, kycStatus: kycPassed ? "verified" as KycStatus : "pending" as KycStatus } : prev);
          toast.success(kycPassed ? "Photo validée — KYC vérifié ✓" : "Photo soumise — en attente de validation");
        }}
      />
    </>
  );
}
