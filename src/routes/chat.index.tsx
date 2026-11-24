import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useHydrated } from "@tanstack/react-router";
import { pageHead } from "@/lib/head";
import { uid, useChats } from "@/lib/store";

export const Route = createFileRoute("/chat/")({
  head: pageHead("Study Buddy chat", "Chat with an AI study buddy that answers questions and plans your study sessions."),
  component: ChatIndex,
});

function ChatIndex() {
  const [chats, setChats] = useChats();
  const hydrated = useHydrated();
  const navigate = useNavigate();
  useEffect(() => {
    if (!hydrated) return;
    const latest = [...chats].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (latest) { navigate({ to: "/chat/$threadId", params: { threadId: latest.id }, replace: true }); return; }
    const id = uid();
    setChats((prev) => prev.length ? prev : [{ id, title: "New chat", updatedAt: Date.now(), messages: [] }]);
    navigate({ to: "/chat/$threadId", params: { threadId: id }, replace: true });
  }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="p-10 text-center text-muted-foreground">Opening your chat…</div>;
}
