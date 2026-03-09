import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle,
  MessageSquare,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { faqData } from "@/data/faqData";
import { loadFaqFeedback, recordFaqFeedback } from "@/lib/feedbackStorage";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

export default function Help() {
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState(() => loadFaqFeedback());

  useEffect(() => {
    setFeedback(loadFaqFeedback());
  }, []);

  // Filtrage des FAQ basé sur le terme de recherche
  const filteredFaqData = useMemo(() => {
    if (!searchTerm.trim()) return faqData;

    const search = searchTerm.toLowerCase();

    return faqData
      .map((category) => ({
        ...category,
        questions: category.questions.filter(
          (q) =>
            q.question.toLowerCase().includes(search) ||
            q.answer.toLowerCase().includes(search) ||
            q.keywords.some((keyword) => keyword.toLowerCase().includes(search)) ||
            category.categoryTitle.toLowerCase().includes(search),
        ),
      }))
      .filter((category) => category.questions.length > 0);
  }, [searchTerm]);

  const hasResults = filteredFaqData.length > 0;
  const totalResults = filteredFaqData.reduce((acc, cat) => acc + cat.questions.length, 0);

  // Fonction pour gérer le feedback
  const handleFeedback = (questionId: string, type: "helpful" | "notHelpful") => {
    const updated = recordFaqFeedback(questionId, type);
    setFeedback(updated);

    toast.success(type === "helpful" ? "Merci pour votre retour positif !" : "Merci, nous allons améliorer cette réponse");
  };

  // Fonction pour mettre en surbrillance le texte recherché
  const highlightText = (text: string, search: string) => {
    if (!search.trim()) return text;
    
    const regex = new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-primary/20 text-primary px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  // Composant de feedback
  const FeedbackButtons = ({ questionId }: { questionId: string }) => {
    const questionFeedback = feedback[questionId];
    const userVote = questionFeedback?.userVote;
    
    return (
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Cette réponse vous a-t-elle été utile ?</p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className={`h-8 px-2 text-xs ${userVote === 'helpful' ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}
              onClick={() => handleFeedback(questionId, 'helpful')}
            >
              <ThumbsUp className="w-3 h-3 mr-1" />
              Oui
              {questionFeedback?.helpful > 0 && (
                <span className="ml-1 text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                  {questionFeedback.helpful}
                </span>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={`h-8 px-2 text-xs ${userVote === 'notHelpful' ? 'bg-destructive/10 text-destructive' : 'text-muted-foreground'}`}
              onClick={() => handleFeedback(questionId, 'notHelpful')}
            >
              <ThumbsDown className="w-3 h-3 mr-1" />
              Non
              {questionFeedback?.notHelpful > 0 && (
                <span className="ml-1 text-[10px] bg-destructive/20 text-destructive px-1.5 py-0.5 rounded-full">
                  {questionFeedback.notHelpful}
                </span>
              )}
            </Button>
          </div>
        </div>
        {userVote && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 mt-2 text-xs text-muted-foreground"
          >
            <CheckCircle className="w-3 h-3 text-primary" />
            Merci pour votre retour !
          </motion.div>
        )}
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Retour à l'accueil
              </Button>
            </Link>
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              <span className="font-medium text-foreground">Centre d'aide</span>
            </div>
          </div>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Se connecter
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero + Search */}
      <section className="container mx-auto px-4 py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Centre d'aide ÉcoleManager
          </h1>
          <p className="text-lg text-muted-foreground mb-8">
            Trouvez rapidement les réponses à vos questions sur notre plateforme SaaS de gestion scolaire.
          </p>
          
          {/* Search Bar */}
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher dans les questions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                onClick={() => setSearchTerm("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          {/* Search Results Summary */}
          {searchTerm && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 text-sm text-muted-foreground"
            >
              {hasResults ? (
                <span>{totalResults} résultat{totalResults > 1 ? 's' : ''} trouvé{totalResults > 1 ? 's' : ''}</span>
              ) : (
                <span>Aucun résultat trouvé pour "{searchTerm}"</span>
              )}
            </motion.div>
          )}
        </motion.div>
      </section>

      {/* FAQ Categories */}
      <section className="container mx-auto px-4 pb-20">
        {hasResults ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
            {filteredFaqData.map((category, categoryIndex) => (
              <motion.div 
                key={category.category}
                custom={categoryIndex} 
                initial="hidden" 
                animate="visible" 
                variants={fadeUp}
              >
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <category.categoryIcon className="w-5 h-5 text-primary" />
                      {highlightText(category.categoryTitle, searchTerm)}
                    </CardTitle>
                    <CardDescription>
                      {category.categoryDescription}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      {category.questions.map((question, questionIndex) => (
                        <AccordionItem key={question.id} value={`${category.category}-${questionIndex}`}>
                          <AccordionTrigger>
                            {highlightText(question.question, searchTerm)}
                          </AccordionTrigger>
                          <AccordionContent>
                            <div>
                              {highlightText(question.answer, searchTerm)}
                              <FeedbackButtons questionId={question.id} />
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : searchTerm ? (
          /* No Results */
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Aucun résultat trouvé
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Essayez avec d'autres mots-clés comme "inscription", "notes", "parents", "sécurité"...
            </p>
            <Button variant="outline" onClick={() => setSearchTerm("")}>
              Effacer la recherche
            </Button>
          </motion.div>
        ) : (
          /* Default view - all categories */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
            {faqData.map((category, categoryIndex) => (
              <motion.div 
                key={category.category}
                custom={categoryIndex} 
                initial="hidden" 
                animate="visible" 
                variants={fadeUp}
              >
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <category.categoryIcon className="w-5 h-5 text-primary" />
                      {category.categoryTitle}
                    </CardTitle>
                    <CardDescription>
                      {category.categoryDescription}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      {category.questions.map((question, questionIndex) => (
                        <AccordionItem key={question.id} value={`${category.category}-${questionIndex}`}>
                          <AccordionTrigger>
                            {question.question}
                          </AccordionTrigger>
                          <AccordionContent>
                            <div>
                              {question.answer}
                              <FeedbackButtons questionId={question.id} />
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Contact Support */}
        <motion.div 
          custom={4} 
          initial="hidden" 
          animate="visible" 
          variants={fadeUp}
          className="mt-12 text-center"
        >
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                Besoin d'aide supplémentaire ?
              </CardTitle>
              <CardDescription>
                Notre équipe est là pour vous accompagner
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register-school">
                <Button>
                  <Building2 className="w-4 h-4 mr-2" />
                  Créer mon établissement
                </Button>
              </Link>
              <Button variant="outline">
                <MessageSquare className="w-4 h-4 mr-2" />
                Contacter le support
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </section>
    </div>
  );
}