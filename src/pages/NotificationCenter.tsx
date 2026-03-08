import { useState, useMemo } from "react";
import { Bell, BellOff, Check, CheckCheck, ExternalLink, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { globalNotificationsApi } from "@/api/globalNotificationsApi";
import type { GlobalNotification } from "@/api/types";
import { toast } from "sonner";
import { Link } from "react-router-dom";

const TYPE_LABELS: Record<string, string> = {
  grade: "Note",
  absence: "Absence",
  bulletin: "Bulletin",
  announcement: "Annonce",
  devoir: "Devoir",
  payment: "Paiement",
};

const TYPE_COLORS: Record<string, string> = {
  grade: "bg-primary/10 text-primary",
  absence: "bg-destructive/10 text-destructive",
  bulletin: "bg-green-500/10 text-green-600",
  announcement: "bg-warning/10 text-warning",
  devoir: "bg-violet-500/10 text-violet-600",
  payment: "bg-orange-500/10 text-orange-600",
};

interface NotificationCenterProps {
  role?: "admin" | "teacher" | "parent" | "student";
  userId?: string;
}

export default function NotificationCenter({ role = "parent", userId = "p1" }: NotificationCenterProps) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["global-notifications", userId],
    queryFn: () => globalNotificationsApi.getAll({ user_id: userId }),
  });

  const markAsRead = useMutation({
    mutationFn: (id: string) => globalNotificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["global-notifications"] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: () => globalNotificationsApi.markAllAsRead(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["global-notifications"] });
      toast.success("Toutes les notifications ont été marquées comme lues");
    },
  });

  const filtered = useMemo(() => {
    let result = notifications;
    if (typeFilter !== "all") result = result.filter(n => n.type === typeFilter);
    if (readFilter === "unread") result = result.filter(n => !n.read);
    if (readFilter === "read") result = result.filter(n => n.read);
    return result;
  }, [notifications, typeFilter, readFilter]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffHours < 1) return "À l'instant";
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    return date.toLocaleDateString("fr-FR");
  };

  return (
    <DashboardLayout role={role}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header flex items-center gap-2">
              <Bell className="w-6 h-6" />
              Centre de notifications
            </h1>
            <p className="page-subtitle">
              {unreadCount > 0 ? `${unreadCount} notification${unreadCount > 1 ? "s" : ""} non lue${unreadCount > 1 ? "s" : ""}` : "Aucune notification non lue"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={() => markAllAsRead.mutate()} disabled={markAllAsRead.isPending}>
              <CheckCheck className="w-4 h-4 mr-2" />
              Tout marquer comme lu
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-40">
              <Filter className="w-3.5 h-3.5 mr-1" />
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les types</SelectItem>
              <SelectItem value="grade">Notes</SelectItem>
              <SelectItem value="absence">Absences</SelectItem>
              <SelectItem value="bulletin">Bulletins</SelectItem>
              <SelectItem value="announcement">Annonces</SelectItem>
              <SelectItem value="devoir">Devoirs</SelectItem>
              <SelectItem value="payment">Paiements</SelectItem>
            </SelectContent>
          </Select>
          <Select value={readFilter} onValueChange={setReadFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes</SelectItem>
              <SelectItem value="unread">Non lues</SelectItem>
              <SelectItem value="read">Lues</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Notification list */}
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <BellOff className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Aucune notification</p>
            </div>
          ) : (
            filtered.map(n => (
              <div
                key={n.id}
                className={`glass-card p-4 flex items-start gap-4 transition-all ${!n.read ? "border-l-4 border-l-primary bg-primary/5" : "opacity-75"}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${TYPE_COLORS[n.type] || ""}`}>
                      {TYPE_LABELS[n.type] || n.type}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(n.created_at)}</span>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                  </div>
                  <p className="font-medium text-sm text-foreground">{n.title}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {n.link && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                      <Link to={n.link}><ExternalLink className="w-3.5 h-3.5" /></Link>
                    </Button>
                  )}
                  {!n.read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => markAsRead.mutate(n.id)}
                      disabled={markAsRead.isPending}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
