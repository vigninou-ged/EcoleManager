import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import {
  GraduationCap, Building2, MapPin, Phone, Mail, User, Lock, Eye, EyeOff,
  ArrowRight, ArrowLeft, CheckCircle2, FileText, Upload, School
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const schoolTypes = [
  { value: "primaire", label: "École Primaire" },
  { value: "college", label: "Collège" },
  { value: "lycee", label: "Lycée" },
  { value: "primaire_college", label: "Primaire + Collège" },
  { value: "college_lycee", label: "Collège + Lycée" },
  { value: "complet", label: "Primaire au Lycée" },
  { value: "universite", label: "Université / Institut" },
  { value: "formation", label: "Centre de Formation" },
];

const step1Schema = z.object({
  adminName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  adminEmail: z.string().email("Email invalide"),
  adminPhone: z.string().min(8, "Numéro de téléphone invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

const step2Schema = z.object({
  schoolName: z.string().min(3, "Le nom de l'établissement est requis"),
  schoolType: z.string().min(1, "Veuillez sélectionner un type d'établissement"),
  schoolEmail: z.string().email("Email de l'établissement invalide"),
  schoolPhone: z.string().min(8, "Numéro de téléphone invalide"),
});

const step3Schema = z.object({
  address: z.string().min(5, "L'adresse est requise"),
  city: z.string().min(2, "La ville est requise"),
  postalCode: z.string().optional(),
  country: z.string().min(2, "Le pays est requis"),
});

type FormData = {
  // Step 1 - Admin
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  password: string;
  confirmPassword: string;
  // Step 2 - School Info
  schoolName: string;
  schoolType: string;
  schoolEmail: string;
  schoolPhone: string;
  // Step 3 - Address
  address: string;
  city: string;
  postalCode: string;
  country: string;
  // Step 4 - Documents
  documents: File[];
  additionalInfo: string;
};

const steps = [
  { id: 1, title: "Compte Administrateur", icon: User },
  { id: 2, title: "Établissement", icon: Building2 },
  { id: 3, title: "Adresse", icon: MapPin },
  { id: 4, title: "Documents", icon: FileText },
];

export default function RegisterSchool() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState<FormData>({
    adminName: "",
    adminEmail: "",
    adminPhone: "",
    password: "",
    confirmPassword: "",
    schoolName: "",
    schoolType: "",
    schoolEmail: "",
    schoolPhone: "",
    address: "",
    city: "",
    postalCode: "",
    country: "Sénégal",
    documents: [],
    additionalInfo: "",
  });

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validateStep = (step: number): boolean => {
    try {
      setErrors({});
      if (step === 1) {
        step1Schema.parse(formData);
      } else if (step === 2) {
        step2Schema.parse(formData);
      } else if (step === 3) {
        step3Schema.parse(formData);
      }
      return true;
    } catch (err) {
      if (err instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        err.errors.forEach(e => {
          if (e.path[0]) newErrors[e.path[0] as string] = e.message;
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 4));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      updateField("documents", [...formData.documents, ...files]);
    }
  };

  const removeFile = (index: number) => {
    updateField("documents", formData.documents.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Simulate API call - in production, this would call the Django backend
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success("Votre demande d'inscription a été envoyée avec succès !");
      toast.info("Vous recevrez un email de confirmation sous 24-48h.");
      navigate("/login");
    } catch (error) {
      toast.error("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-foreground">ÉcoleManager</span>
          </Link>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Déjà inscrit ? Connexion
            </Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-10">
        <div className="max-w-3xl mx-auto">
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <School className="w-4 h-4" />
              Inscription Établissement
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Créez l'espace de votre école
            </h1>
            <p className="text-muted-foreground">
              Complétez les informations ci-dessous pour créer votre espace de gestion privé.
            </p>
          </motion.div>

          {/* Progress Steps */}
          <div className="mb-10">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                        currentStep > step.id
                          ? "bg-primary text-primary-foreground"
                          : currentStep === step.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {currentStep > step.id ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <step.icon className="w-5 h-5" />
                      )}
                    </div>
                    <span className={`text-xs mt-2 font-medium hidden sm:block ${
                      currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
                    }`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 rounded transition-colors ${
                        currentStep > step.id ? "bg-primary" : "bg-muted"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form Card */}
          <div className="rounded-xl border border-border bg-card p-8">
            <AnimatePresence mode="wait">
              {/* Step 1: Admin Account */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-foreground mb-1">Compte Administrateur</h2>
                    <p className="text-sm text-muted-foreground">
                      Ces informations serviront à créer le compte principal de votre établissement.
                    </p>
                  </div>

                  <div className="grid gap-5">
                    <div>
                      <Label htmlFor="adminName">Nom complet *</Label>
                      <div className="relative mt-1.5">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="adminName"
                          value={formData.adminName}
                          onChange={e => updateField("adminName", e.target.value)}
                          placeholder="Ex: Jean Dupont"
                          className="pl-9"
                        />
                      </div>
                      {errors.adminName && <p className="text-sm text-destructive mt-1">{errors.adminName}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="adminEmail">Email *</Label>
                        <div className="relative mt-1.5">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="adminEmail"
                            type="email"
                            value={formData.adminEmail}
                            onChange={e => updateField("adminEmail", e.target.value)}
                            placeholder="directeur@ecole.fr"
                            className="pl-9"
                          />
                        </div>
                        {errors.adminEmail && <p className="text-sm text-destructive mt-1">{errors.adminEmail}</p>}
                      </div>
                      <div>
                        <Label htmlFor="adminPhone">Téléphone *</Label>
                        <div className="relative mt-1.5">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="adminPhone"
                            value={formData.adminPhone}
                            onChange={e => updateField("adminPhone", e.target.value)}
                            placeholder="+221 77 123 45 67"
                            className="pl-9"
                          />
                        </div>
                        {errors.adminPhone && <p className="text-sm text-destructive mt-1">{errors.adminPhone}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="password">Mot de passe *</Label>
                        <div className="relative mt-1.5">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            value={formData.password}
                            onChange={e => updateField("password", e.target.value)}
                            placeholder="••••••••"
                            className="pl-9 pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {errors.password && <p className="text-sm text-destructive mt-1">{errors.password}</p>}
                      </div>
                      <div>
                        <Label htmlFor="confirmPassword">Confirmer le mot de passe *</Label>
                        <div className="relative mt-1.5">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="confirmPassword"
                            type={showConfirmPassword ? "text" : "password"}
                            value={formData.confirmPassword}
                            onChange={e => updateField("confirmPassword", e.target.value)}
                            placeholder="••••••••"
                            className="pl-9 pr-9"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {errors.confirmPassword && <p className="text-sm text-destructive mt-1">{errors.confirmPassword}</p>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: School Info */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-foreground mb-1">Informations de l'établissement</h2>
                    <p className="text-sm text-muted-foreground">
                      Renseignez les informations officielles de votre établissement.
                    </p>
                  </div>

                  <div className="grid gap-5">
                    <div>
                      <Label htmlFor="schoolName">Nom de l'établissement *</Label>
                      <div className="relative mt-1.5">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="schoolName"
                          value={formData.schoolName}
                          onChange={e => updateField("schoolName", e.target.value)}
                          placeholder="Ex: Lycée Blaise Diagne"
                          className="pl-9"
                        />
                      </div>
                      {errors.schoolName && <p className="text-sm text-destructive mt-1">{errors.schoolName}</p>}
                    </div>

                    <div>
                      <Label htmlFor="schoolType">Type d'établissement *</Label>
                      <Select
                        value={formData.schoolType}
                        onValueChange={value => updateField("schoolType", value)}
                      >
                        <SelectTrigger className="mt-1.5">
                          <SelectValue placeholder="Sélectionnez le type" />
                        </SelectTrigger>
                        <SelectContent>
                          {schoolTypes.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.schoolType && <p className="text-sm text-destructive mt-1">{errors.schoolType}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="schoolEmail">Email de l'établissement *</Label>
                        <div className="relative mt-1.5">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="schoolEmail"
                            type="email"
                            value={formData.schoolEmail}
                            onChange={e => updateField("schoolEmail", e.target.value)}
                            placeholder="contact@lycee.edu.sn"
                            className="pl-9"
                          />
                        </div>
                        {errors.schoolEmail && <p className="text-sm text-destructive mt-1">{errors.schoolEmail}</p>}
                      </div>
                      <div>
                        <Label htmlFor="schoolPhone">Téléphone de l'établissement *</Label>
                        <div className="relative mt-1.5">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="schoolPhone"
                            value={formData.schoolPhone}
                            onChange={e => updateField("schoolPhone", e.target.value)}
                            placeholder="+221 33 123 45 67"
                            className="pl-9"
                          />
                        </div>
                        {errors.schoolPhone && <p className="text-sm text-destructive mt-1">{errors.schoolPhone}</p>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Address */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-foreground mb-1">Adresse de l'établissement</h2>
                    <p className="text-sm text-muted-foreground">
                      Localisation géographique de votre établissement.
                    </p>
                  </div>

                  <div className="grid gap-5">
                    <div>
                      <Label htmlFor="address">Adresse complète *</Label>
                      <div className="relative mt-1.5">
                        <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                        <Textarea
                          id="address"
                          value={formData.address}
                          onChange={e => updateField("address", e.target.value)}
                          placeholder="Ex: Avenue Cheikh Anta Diop, Quartier Médina"
                          className="pl-9 min-h-[80px]"
                        />
                      </div>
                      {errors.address && <p className="text-sm text-destructive mt-1">{errors.address}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="city">Ville *</Label>
                        <Input
                          id="city"
                          value={formData.city}
                          onChange={e => updateField("city", e.target.value)}
                          placeholder="Ex: Dakar"
                          className="mt-1.5"
                        />
                        {errors.city && <p className="text-sm text-destructive mt-1">{errors.city}</p>}
                      </div>
                      <div>
                        <Label htmlFor="postalCode">Code postal</Label>
                        <Input
                          id="postalCode"
                          value={formData.postalCode}
                          onChange={e => updateField("postalCode", e.target.value)}
                          placeholder="Ex: 12000"
                          className="mt-1.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="country">Pays *</Label>
                        <Input
                          id="country"
                          value={formData.country}
                          onChange={e => updateField("country", e.target.value)}
                          placeholder="Ex: Sénégal"
                          className="mt-1.5"
                        />
                        {errors.country && <p className="text-sm text-destructive mt-1">{errors.country}</p>}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Documents */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold text-foreground mb-1">Documents & Finalisation</h2>
                    <p className="text-sm text-muted-foreground">
                      Ajoutez les documents d'autorisation et informations complémentaires (optionnel).
                    </p>
                  </div>

                  <div className="grid gap-5">
                    <div>
                      <Label>Documents d'autorisation (optionnel)</Label>
                      <div className="mt-1.5 border-2 border-dashed border-border rounded-lg p-6 text-center">
                        <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Glissez vos fichiers ici ou cliquez pour sélectionner
                        </p>
                        <p className="text-xs text-muted-foreground mb-4">
                          PDF, JPG, PNG (max 10 MB par fichier)
                        </p>
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={handleFileChange}
                          className="hidden"
                          id="file-upload"
                        />
                        <Button variant="outline" size="sm" asChild>
                          <label htmlFor="file-upload" className="cursor-pointer">
                            Parcourir les fichiers
                          </label>
                        </Button>
                      </div>
                      
                      {formData.documents.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {formData.documents.map((file, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border"
                            >
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm">{file.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                </span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFile(index)}
                                className="text-destructive hover:text-destructive"
                              >
                                Supprimer
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="additionalInfo">Informations complémentaires (optionnel)</Label>
                      <Textarea
                        id="additionalInfo"
                        value={formData.additionalInfo}
                        onChange={e => updateField("additionalInfo", e.target.value)}
                        placeholder="Numéro d'agrément, informations particulières..."
                        className="mt-1.5 min-h-[100px]"
                      />
                    </div>

                    {/* Summary */}
                    <div className="rounded-lg bg-muted/50 border border-border p-4 mt-4">
                      <h3 className="font-medium text-foreground mb-3">Récapitulatif de votre inscription</h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Administrateur:</span>
                          <p className="font-medium">{formData.adminName}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Email:</span>
                          <p className="font-medium">{formData.adminEmail}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Établissement:</span>
                          <p className="font-medium">{formData.schoolName}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Ville:</span>
                          <p className="font-medium">{formData.city}, {formData.country}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
              <Button
                variant="ghost"
                onClick={prevStep}
                disabled={currentStep === 1}
                className={currentStep === 1 ? "invisible" : ""}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Précédent
              </Button>
              
              {currentStep < 4 ? (
                <Button onClick={nextStep}>
                  Suivant
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? "Envoi en cours..." : "Soumettre l'inscription"}
                  <CheckCircle2 className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </div>

          {/* Help text */}
          <p className="text-center text-sm text-muted-foreground mt-6">
            Besoin d'aide ? Contactez-nous à{" "}
            <a href="mailto:support@ecolemanager.com" className="text-primary hover:underline">
              support@ecolemanager.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
