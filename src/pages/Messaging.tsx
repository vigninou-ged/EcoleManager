import { useState } from "react";
import { MessageSquarePlus, Wifi, WifiOff } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import ConversationList from "@/components/messaging/ConversationList";
import MessageThread from "@/components/messaging/MessageThread";
import NewConversationDialog from "@/components/messaging/NewConversationDialog";
import { useConversations, useMessages, useSendMessage, useCreateConversation, useMarkAsRead, useContacts } from "@/hooks/useMessaging";
import { useRealtimeMessaging } from "@/hooks/useRealtimeMessaging";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function Messaging() {
  const [selectedConvId, setSelectedConvId] = useState<string>("");

  const { data: conversations = [] } = useConversations();
  const { data: messages = [] } = useMessages(selectedConvId);
  const { data: contacts = [] } = useContacts();
  const sendMessage = useSendMessage();
  const createConversation = useCreateConversation();
  const markAsRead = useMarkAsRead();

  // Real-time WebSocket connection (falls back to polling if unavailable)
  const { isConnected, markReadViaWs } = useRealtimeMessaging(selectedConvId);

  const selectedConversation = conversations.find(c => c.id === selectedConvId);

  const handleSelectConversation = (id: string) => {
    setSelectedConvId(id);
    markAsRead.mutate(id);
    markReadViaWs(id);
  };

  const totalUnread = conversations.reduce((acc, c) => acc + c.unread_count, 0);

  return (
    <DashboardLayout role="admin">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-header flex items-center gap-2">
              <MessageSquarePlus className="w-6 h-6 text-primary" />
              Messagerie
              {totalUnread > 0 && (
                <span className="text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5">{totalUnread}</span>
              )}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="ml-1">
                      {isConnected ? (
                        <Wifi className="w-4 h-4 text-green-500" />
                      ) : (
                        <WifiOff className="w-4 h-4 text-muted-foreground" />
                      )}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isConnected ? "Connecté en temps réel" : "Mode polling (mise à jour toutes les 10s)"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </h1>
            <p className="page-subtitle">Échangez avec les enseignants, parents et l'administration</p>
          </div>
          <NewConversationDialog
            contacts={contacts}
            onSubmit={(ids, subject, msg) =>
              createConversation.mutate(
                { participant_ids: ids, subject, initial_message: msg },
                { onSuccess: (conv) => setSelectedConvId(conv.id) }
              )
            }
            isPending={createConversation.isPending}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 border border-border rounded-xl overflow-hidden bg-card h-[calc(100vh-220px)] min-h-[500px]">
          {/* Sidebar */}
          <div className="lg:col-span-1 border-r border-border overflow-y-auto">
            <ConversationList
              conversations={conversations}
              selectedId={selectedConvId}
              onSelect={handleSelectConversation}
            />
          </div>

          {/* Thread */}
          <div className="lg:col-span-2 flex flex-col">
            {selectedConversation ? (
              <MessageThread
                conversation={selectedConversation}
                messages={messages}
                onSend={content => sendMessage.mutate({ conversation_id: selectedConvId, content })}
                isSending={sendMessage.isPending}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageSquarePlus className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Sélectionnez une conversation ou créez-en une nouvelle</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}