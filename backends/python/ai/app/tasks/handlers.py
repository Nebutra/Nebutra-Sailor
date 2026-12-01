"""Task-type handlers for the standard task envelope.

Each handler takes the stored task plus a progress callback and returns the result
dict. Raise TaskFailureError for a typed, terminal failure; anything else becomes
`task_handler_failed`.
"""

from __future__ import annotations

import os
from collections.abc import Awaitable, Callable
from typing import Any

from app.tasks.models import StoredTask
from providers.base import ChatCompletionRequest, ChatMessage
from providers.factory import get_default_provider

ProgressFn = Callable[[int], Awaitable[None]]


class TaskFailureError(RuntimeError):
    def __init__(self, code: str, message: str, *, retryable: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.retryable = retryable

    def as_error(self) -> dict[str, Any]:
        return {"code": self.code, "message": str(self), "retryable": self.retryable}


# ── llm.generate ──────────────────────────────────────────────────────────────


async def handle_llm_generate(task: StoredTask, progress: ProgressFn) -> dict[str, Any]:
    return await _llm_generate(task.payload)


async def _llm_generate(payload: dict[str, Any]) -> dict[str, Any]:
    provider = get_default_provider()
    messages = payload.get("messages")
    prompt = payload.get("prompt")
    if messages:
        chat_messages = [
            ChatMessage(role=item.get("role", "user"), content=item["content"])
            for item in messages
        ]
    elif prompt:
        chat_messages = [ChatMessage(role="user", content=prompt)]
    else:
        raise TaskFailureError(
            "invalid_payload", "Either messages or prompt is required"
        )

    chat_request = ChatCompletionRequest(
        model=payload.get("model")
        or os.environ.get("DEFAULT_MODEL", "Qwen/Qwen2.5-72B-Instruct"),
        messages=chat_messages,
        temperature=float(payload.get("temperature", 0.7)),
        max_tokens=int(payload.get("max_tokens", 2048)),
        stream=False,
    )
    response = await provider.chat(chat_request)
    return {
        "text": response.content or "",
        "model": response.model,
        "provider": provider.name,
        "usage": response.usage,
    }


HANDLERS: dict[str, Callable[[StoredTask, ProgressFn], Awaitable[dict[str, Any]]]] = {
    "llm.generate": handle_llm_generate,
}
