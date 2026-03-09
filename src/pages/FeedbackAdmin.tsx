import { useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import StatCard from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { faqData } from "@/data/faqData";
import {
  getQuestionSatisfaction,
  loadFaqFeedback,
  resetAllFaqFeedback,
  resetFaqQuestion,
} from "@/lib/feedbackStorage";
import { AlertTriangle, BarChart3, RotateCcw, ThumbsUp } from "lucide-react";

type Row = {
  id: string;
  categoryTitle: string;
  question: string;
  helpful: number;
  notHelpful: number;
  total: number;
  satisfaction: number;
};

export default function FeedbackAdmin() {
  const [feedback, setFeedback] = useState(() => loadFaqFeedback());

  const rows = useMemo<Row[]>(() => {
    return faqData.flatMap((category) =>
      category.questions.map((q) => {
        const stats = getQuestionSatisfaction(feedback[q.id]);
        return {
          id: q.id,
          categoryTitle: category.categoryTitle,
          question: q.question,
          ...stats,
        };
      }),
    );
  }, [feedback]);

  const totals = useMemo(() => {
    const totalVotes = rows.reduce((acc, r) => acc + r.total, 0);
    const helpfulVotes = rows.reduce((acc, r) => acc + r.helpful, 0);
    const questionsWithFeedback = rows.filter((r) => r.total > 0).length;
    const overallSatisfaction = totalVotes > 0 ? Math.round((helpfulVotes / totalVotes) * 100) : 0;

    return { totalVotes, helpfulVotes, questionsWithFeedback, overallSatisfaction };
  }, [rows]);

  const needsAttention = useMemo(() => {
    return rows
      .filter((r) => r.total >= 3 && r.satisfaction < 60)
      .sort((a, b) => a.satisfaction - b.satisfaction);
  }, [rows]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Feedback FAQ</h1>
            <p className="text-sm text-muted-foreground">
              Suivi des votes sur le Centre d'aide, pour identifier les réponses à clarifier.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={() => {
              resetAllFaqFeedback();
              setFeedback(loadFaqFeedback());
            }}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Réinitialiser tout
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard title="Votes total" value={totals.totalVotes} icon={BarChart3} />
          <StatCard title="Questions avec feedback" value={totals.questionsWithFeedback} icon={ThumbsUp} />
          <StatCard title="Satisfaction globale" value={`${totals.overallSatisfaction}%`} icon={AlertTriangle} />
        </div>

        {needsAttention.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Questions à améliorer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Critères : au moins 3 votes et moins de 60% de satisfaction.
              </p>

              <div className="space-y-3">
                {needsAttention.slice(0, 8).map((r) => (
                  <div key={r.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{r.categoryTitle}</p>
                        <p className="font-medium text-foreground truncate">{r.question}</p>
                      </div>
                      <Badge variant="destructive">{r.satisfaction}%</Badge>
                    </div>
                    <div className="mt-3">
                      <Progress value={r.satisfaction} />
                      <p className="mt-2 text-xs text-muted-foreground">
                        {r.helpful} oui / {r.notHelpful} non ({r.total} votes)
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Détails par question</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Catégorie</TableHead>
                  <TableHead>Question</TableHead>
                  <TableHead className="w-[220px]">Satisfaction</TableHead>
                  <TableHead className="w-[140px] text-right">Votes</TableHead>
                  <TableHead className="w-[140px]">Statut</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows
                  .slice()
                  .sort((a, b) => b.total - a.total)
                  .map((r) => {
                    const status =
                      r.total < 3 ? (
                        <Badge variant="secondary">Insuffisant</Badge>
                      ) : r.satisfaction < 60 ? (
                        <Badge variant="destructive">À améliorer</Badge>
                      ) : (
                        <Badge>OK</Badge>
                      );

                    return (
                      <TableRow key={r.id}>
                        <TableCell className="text-muted-foreground">{r.categoryTitle}</TableCell>
                        <TableCell className="font-medium text-foreground">{r.question}</TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>{r.satisfaction}%</span>
                              <span>
                                {r.helpful} / {r.total}
                              </span>
                            </div>
                            <Progress value={r.satisfaction} />
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{r.total}</TableCell>
                        <TableCell>{status}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                            onClick={() => setFeedback(resetFaqQuestion(r.id))}
                            disabled={r.total === 0}
                          >
                            Réinitialiser
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
