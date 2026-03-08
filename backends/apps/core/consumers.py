"""
WebSocket consumers for real-time messaging.
"""
import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from asgiref.sync import sync_to_async


class MessagingConsumer(AsyncJsonWebsocketConsumer):
    """
    WebSocket consumer for real-time messaging.
    
    Each authenticated user joins a personal group: `user_{user_id}`.
    When a message is sent via REST API, a Celery task (or signal) broadcasts
    to participants' groups so their clients receive it instantly.
    
    Protocol (client → server):
        {"type": "ping"}
        {"type": "mark_read", "conversation_id": "..."}
    
    Protocol (server → client):
        {"type": "new_message", "message": {...}}
        {"type": "conversation_updated", "conversation": {...}}
        {"type": "pong"}
    """

    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close(code=4001)
            return

        self.user_group = f"user_{self.user.id}"
        await self.channel_layer.group_add(self.user_group, self.channel_name)
        await self.accept()
        await self.send_json({"type": "connected", "user_id": self.user.id})

    async def disconnect(self, close_code):
        if hasattr(self, "user_group"):
            await self.channel_layer.group_discard(self.user_group, self.channel_name)

    async def receive_json(self, content):
        msg_type = content.get("type", "")

        if msg_type == "ping":
            await self.send_json({"type": "pong"})

        elif msg_type == "mark_read":
            conversation_id = content.get("conversation_id")
            if conversation_id:
                await self._mark_read(conversation_id)
                await self.send_json({"type": "read_confirmed", "conversation_id": conversation_id})

    # ─── Handlers for group messages (sent from views/signals) ───

    async def new_message(self, event):
        """Broadcast new message to the user."""
        await self.send_json({
            "type": "new_message",
            "message": event["message"],
        })

    async def conversation_updated(self, event):
        """Broadcast conversation update (new message, participants change)."""
        await self.send_json({
            "type": "conversation_updated",
            "conversation": event["conversation"],
        })

    # ─── Database helpers ────────────────────────────────────────

    @database_sync_to_async
    def _mark_read(self, conversation_id):
        from .models import Message as MessageModel
        MessageModel.objects.filter(
            conversation_id=conversation_id,
            read=False,
        ).exclude(sender=self.user).update(read=True)
