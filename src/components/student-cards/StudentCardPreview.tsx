import { QRCodeSVG } from "qrcode.react";
import { GraduationCap } from "lucide-react";
import type { StudentCardRecord } from "@/data/studentCardsData";
import type { Student } from "@/data/mockData";

interface StudentCardPreviewProps {
  student: Student;
  card: StudentCardRecord;
}

export default function StudentCardPreview({ student, card }: StudentCardPreviewProps) {
  const qrData = JSON.stringify({
    id: card.cardNumber,
    student: card.studentNumber,
    name: student.name,
    class: student.class,
  });

  return (
    <div className="w-[360px] h-[220px] rounded-2xl overflow-hidden shadow-lg relative bg-gradient-to-br from-primary to-primary/70 text-primary-foreground">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 right-4 w-32 h-32 rounded-full border-2 border-primary-foreground/30" />
        <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full border-2 border-primary-foreground/20" />
      </div>

      <div className="relative p-5 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-md bg-primary-foreground/20 flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-wider uppercase">ÉcoleManager</p>
            <p className="text-[10px] opacity-80">Carte d'identité étudiant</p>
          </div>
        </div>

        {/* Body */}
        <div className="flex gap-4 flex-1">
          {/* Photo */}
          <div className="w-16 h-20 rounded-lg bg-primary-foreground/20 flex items-center justify-center overflow-hidden flex-shrink-0">
            {card.photo ? (
              <img src={card.photo} alt={student.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold opacity-60">{student.name.charAt(0)}</span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-1">
            <p className="font-bold text-sm truncate">{student.name}</p>
            <p className="text-[11px] opacity-90">N° {card.studentNumber}</p>
            <p className="text-[11px] opacity-90">Classe : {student.class}</p>
            <p className="text-[11px] opacity-90">Né(e) le {new Date(card.dateOfBirth).toLocaleDateString("fr-FR")}</p>
          </div>

          {/* QR Code */}
          <div className="flex-shrink-0 bg-white rounded-lg p-1.5">
            <QRCodeSVG value={qrData} size={64} level="M" />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center mt-2 pt-2 border-t border-primary-foreground/20">
          <p className="text-[10px] opacity-70">Carte N° {card.cardNumber}</p>
          <div className="flex gap-1">
            {card.cardUsages.map(u => (
              <span key={u} className="text-[9px] px-1.5 py-0.5 rounded bg-primary-foreground/20 uppercase tracking-wider">
                {u === "access" ? "Accès" : u === "library" ? "Biblio" : u === "canteen" ? "Cantine" : "ID"}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
