import json
import asyncio
import base64
import structlog
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect
from app.services.personaplex import personaplex_service

logger = structlog.get_logger()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_sessions: Dict[str, dict] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        self.user_sessions[client_id] = {
            "audio_buffer": bytearray(),
            "persona_prompt": "You are a helpful assistant.",
            "voice_id": "EN-NAT-FEMALE-1",
            "is_recording": False,
        }
        logger.info("Client connected", client_id=client_id)

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        if client_id in self.user_sessions:
            del self.user_sessions[client_id]
        logger.info("Client disconnected", client_id=client_id)

    async def send_message(self, client_id: str, message: dict):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_json(message)

    async def broadcast(self, message: dict):
        for connection in self.active_connections.values():
            await connection.send_json(message)


manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message["type"] == "configure":
                session = manager.user_sessions[client_id]
                session["persona_prompt"] = message.get("persona_prompt", session["persona_prompt"])
                session["voice_id"] = message.get("voice_id", session["voice_id"])
                await manager.send_message(client_id, {
                    "type": "configured",
                    "voice_id": session["voice_id"],
                    "persona_prompt": session["persona_prompt"],
                })

            elif message["type"] == "audio_chunk":
                session = manager.user_sessions[client_id]
                audio_chunk = base64.b64decode(message["audio_data"])
                session["audio_buffer"].extend(audio_chunk)

            elif message["type"] == "end_speech":
                session = manager.user_sessions[client_id]
                audio_data = bytes(session["audio_buffer"])
                session["audio_buffer"] = bytearray()

                if len(audio_data) > 0:
                    await manager.send_message(client_id, {
                        "type": "processing",
                        "status": "Processing your speech...",
                    })

                    try:
                        response_audio, text_response = await personaplex_service.process_audio(
                            audio_data=audio_data,
                            persona_prompt=session["persona_prompt"],
                            voice_id=session["voice_id"],
                        )

                        audio_base64 = base64.b64encode(response_audio).decode("utf-8")

                        await manager.send_message(client_id, {
                            "type": "response",
                            "audio_data": audio_base64,
                            "text": text_response,
                            "voice_id": session["voice_id"],
                        })

                    except Exception as e:
                        logger.error("Error processing speech", error=str(e), client_id=client_id)
                        await manager.send_message(client_id, {
                            "type": "error",
                            "message": "Failed to process speech. Please try again.",
                        })

            elif message["type"] == "ping":
                await manager.send_message(client_id, {"type": "pong"})

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        logger.error("WebSocket error", error=str(e), client_id=client_id)
        manager.disconnect(client_id)
