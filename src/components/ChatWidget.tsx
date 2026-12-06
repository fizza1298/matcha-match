import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { Link } from "react-router-dom";
import { mockMatchaPlaces } from "@/data/mockMatcha";

const useBackend = import.meta.env.DEV || import.meta.env.VITE_USE_DJANGO_GUIDE === "true";
const apiBase = import.meta.env.VITE_API_BASE_URL || "/api";
const prompts = ["Quiet spot to study", "Budget-friendly matcha", "Dessert with friends"];

type Reply = { message: string; recommendations: { id: string; name: string }[] };

function demoReply(message: string): Reply {
  const words = message.toLowerCase();
  const preference = [
    { pattern: /quiet|study|work|calm|stressed/, tags: /quiet|wifi|work/ },
    { pattern: /cheap|budget|afford/, tags: /affordable|budget/ },
    { pattern: /dessert|sweet|friends|cake/, tags: /dessert|sweet|pastr/ },
    { pattern: /ceremon|traditional/, tags: /ceremon|authentic/ },
  ].find(({ pattern }) => pattern.test(words));
  const score = (place: (typeof mockMatchaPlaces)[number]) =>
    place.matchScore + (preference?.tags.test(place.tags.join(" ")) ? 30 : 0);

  return {
    message: preference ? "I ranked these sample cafés using the tags that best fit your request." : "Here are three top matches from the Sydney demo catalogue.",
    recommendations: [...mockMatchaPlaces].sort((a, b) => score(b) - score(a)).slice(0, 3),
  };
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [exchange, setExchange] = useState<{ prompt: string; reply?: Reply }[]>([]);
  const [pending, setPending] = useState(false);
  const session = useRef<string>();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("openChatWidget", show);
    return () => window.removeEventListener("openChatWidget", show);
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [exchange, open]);

  async function send(value: string) {
    const prompt = value.trim();
    if (!prompt || pending) return;
    setInput("");
    setPending(true);
    setExchange((previous) => [...previous, { prompt }]);
    let reply = demoReply(prompt);
    try {
      if (useBackend) {
        session.current ??= crypto.randomUUID();
        const response = await fetch(`${apiBase}/ai/chat/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: prompt, session_id: session.current }),
          signal: AbortSignal.timeout(12000),
        });
        if (response.ok) reply = await response.json();
      }
    } catch {
      // Keep the local recommendations when the server is unavailable.
    } finally {
      setExchange((previous) => [...previous.slice(0, -1), { prompt, reply }]);
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" aria-label={open ? "Close matcha guide" : "Open matcha guide"} aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 grid size-14 place-items-center rounded-full bg-[#284b34] text-white shadow-lg hover:bg-[#396245]">
        {open ? <X /> : <MessageCircle />}
      </button>
      {open && (
        <section aria-label="Matcha guide" className="fixed bottom-20 right-4 z-50 flex max-h-[calc(100dvh-6rem)] w-[min(27rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border bg-[#f7f8ef] text-[#253b2d] shadow-xl">
          <div className="bg-[#284b34] px-5 py-4 text-white">
            <h2 className="font-cute text-2xl font-semibold">Matcha guide</h2>
            <p className="text-sm text-[#e0ecd8]">Sydney demo catalogue</p>
          </div>
          <div role="log" className="min-h-0 space-y-4 overflow-y-auto p-4">
            <p>What kind of matcha spot are you looking for?</p>
            {exchange.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {prompts.map((prompt) => <button key={prompt} type="button" onClick={() => void send(prompt)} className="rounded-full border bg-white px-3 py-2 text-sm hover:bg-[#e2edd9]">{prompt}</button>)}
              </div>
            )}
            {exchange.map(({ prompt, reply }, index) => (
              <div key={index} className="space-y-2">
                <p className="ml-auto w-fit max-w-[90%] break-words rounded-2xl bg-[#dce9ce] px-4 py-2">{prompt}</p>
                {reply && (
                  <div className="rounded-2xl border bg-white p-4">
                    <p>{reply.message}</p>
                    <ul className="mt-2 space-y-1">
                      {reply.recommendations.map((place) => (
                        <li key={place.id}><Link onClick={() => setOpen(false)} to={`/home?q=${encodeURIComponent(place.name)}`} className="font-semibold underline">{place.name}</Link></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
            {pending && <p>Finding your matches…</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(event) => { event.preventDefault(); void send(input); }} className="flex gap-2 border-t bg-white p-3">
            <input aria-label="Your café preferences" value={input} onChange={(event) => setInput(event.target.value)} maxLength={500}
              className="min-w-0 flex-1 rounded-full border px-4 py-2" placeholder="Try ‘somewhere quiet’" />
            <button aria-label="Send message" disabled={pending || !input.trim()} className="rounded-full bg-[#284b34] p-3 text-white disabled:opacity-50"><Send size={18} /></button>
          </form>
        </section>
      )}
    </>
  );
}
