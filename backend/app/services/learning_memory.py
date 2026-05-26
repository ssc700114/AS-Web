"""
Adaptive learning memory for conversational LLM behavior.
Stores lightweight, user-approved preferences/facts locally so the assistant can
respond more freely while preserving factory-domain grounding.
"""
from __future__ import annotations

import json
import os
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.core.config import settings


class LearningMemory:
    """Small JSON-backed memory store for local adaptive learning."""

    def __init__(self, path: Optional[str] = None):
        self.path = path or os.path.join(settings.DATA_DIR, "learning_memory.json")
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        self._data = self._load()

    def _load(self) -> Dict[str, Any]:
        if not os.path.exists(self.path):
            return {"sessions": {}, "global": {"feedback": [], "created_at": datetime.now().isoformat()}}
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {"sessions": {}, "global": {"feedback": [], "created_at": datetime.now().isoformat()}}

    def _save(self) -> None:
        tmp_path = f"{self.path}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(self._data, f, ensure_ascii=False, indent=2)
        os.replace(tmp_path, self.path)

    def _session(self, session_id: str) -> Dict[str, Any]:
        sessions = self._data.setdefault("sessions", {})
        if session_id not in sessions:
            sessions[session_id] = {
                "preferences": [],
                "facts": [],
                "corrections": [],
                "topics": {},
                "last_updated": datetime.now().isoformat(),
            }
        return sessions[session_id]

    @staticmethod
    def _keyword_score(text: str, query: str) -> int:
        text_l = text.lower()
        query_l = query.lower()
        score = 0
        for token in set(re.findall(r"[가-힣A-Za-z0-9-]{2,}", query_l)):
            if token in text_l:
                score += 1
        for eq_id in re.findall(r"EQ-\d{3}", query.upper()):
            if eq_id in text.upper():
                score += 3
        return score

    def learn_from_interaction(self, session_id: str, user_message: str, assistant_response: str = "") -> List[Dict[str, str]]:
        """Extract explicit learnable signals from the latest user turn."""
        session = self._session(session_id)
        learned: List[Dict[str, str]] = []
        now = datetime.now().isoformat()
        message = user_message.strip()

        explicit_patterns = [
            ("preferences", r"(?:앞으로|다음부터|항상|선호|좋아해|원해|원합니다)\s*(.+)"),
            ("facts", r"(?:기억해|기억해줘|메모해|알아둬|참고해)[:\s]*(.+)"),
            ("corrections", r"(?:아니야|정정|수정|틀렸어)[:\s]*(.+)"),
        ]

        for bucket, pattern in explicit_patterns:
            for match in re.findall(pattern, message, flags=re.IGNORECASE):
                content = match.strip(" .。")
                if len(content) < 3:
                    continue
                item = {"content": content, "source": "explicit", "created_at": now}
                if not any(existing.get("content") == content for existing in session[bucket]):
                    session[bucket].append(item)
                    learned.append({"type": bucket, "content": content})

        # Track repeated domain topics without pretending to fine-tune the model.
        topic_tokens = re.findall(r"EQ-\d{3}|온도|진동|전류|압축기|펌프|모터|컨베이어|보고서|정비|이상|알람|차트", message.upper())
        for topic in topic_tokens:
            topic_key = topic.upper()
            session["topics"][topic_key] = session["topics"].get(topic_key, 0) + 1

        # Keep memory compact.
        for bucket in ("preferences", "facts", "corrections"):
            session[bucket] = session[bucket][-30:]
        session["last_updated"] = now
        self._save()
        return learned

    def get_relevant_context(self, session_id: str, query: str, limit: int = 8) -> Dict[str, Any]:
        session = self._session(session_id)
        candidates: List[Dict[str, Any]] = []
        for bucket in ("preferences", "facts", "corrections"):
            for item in session.get(bucket, []):
                score = self._keyword_score(item.get("content", ""), query)
                if score or bucket == "preferences":
                    candidates.append({"type": bucket, "score": score, **item})

        candidates.sort(key=lambda item: (item.get("score", 0), item.get("created_at", "")), reverse=True)
        topics = sorted(session.get("topics", {}).items(), key=lambda kv: kv[1], reverse=True)[:6]
        return {
            "memories": candidates[:limit],
            "top_topics": [{"topic": topic, "count": count} for topic, count in topics],
            "memory_count": sum(len(session.get(bucket, [])) for bucket in ("preferences", "facts", "corrections")),
            "last_updated": session.get("last_updated"),
        }

    def build_prompt_context(self, session_id: str, query: str) -> str:
        context = self.get_relevant_context(session_id, query)
        lines = []
        if context["memories"]:
            lines.append("## 사용자 학습 메모리")
            for memory in context["memories"]:
                label = {"preferences": "선호", "facts": "사실", "corrections": "정정"}.get(memory["type"], memory["type"])
                lines.append(f"- [{label}] {memory['content']}")
        if context["top_topics"]:
            topics = ", ".join(f"{t['topic']}({t['count']})" for t in context["top_topics"])
            lines.append(f"## 반복 관심 주제: {topics}")
        return "\n".join(lines)

    def add_feedback(self, session_id: str, message: str, response: str, rating: str, note: str = "") -> Dict[str, Any]:
        item = {
            "session_id": session_id,
            "message": message,
            "response": response[:1000],
            "rating": rating,
            "note": note,
            "created_at": datetime.now().isoformat(),
        }
        self._data.setdefault("global", {}).setdefault("feedback", []).append(item)
        self._data["global"]["feedback"] = self._data["global"]["feedback"][-200:]
        if rating == "down" and note:
            session = self._session(session_id)
            session["corrections"].append({"content": note, "source": "feedback", "created_at": item["created_at"]})
        self._save()
        return item

    def clear_session(self, session_id: str) -> None:
        self._data.setdefault("sessions", {}).pop(session_id, None)
        self._save()

    def export_session(self, session_id: str) -> Dict[str, Any]:
        session = self._session(session_id)
        memory_count = sum(len(session.get(bucket, [])) for bucket in ("preferences", "facts", "corrections"))
        top_topics = sorted(session.get("topics", {}).items(), key=lambda kv: kv[1], reverse=True)[:6]
        return {
            **session,
            "memory_count": memory_count,
            "top_topics": [{"topic": topic, "count": count} for topic, count in top_topics],
        }


learning_memory = LearningMemory()
