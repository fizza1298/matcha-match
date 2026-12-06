import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";

function savedName() {
  try {
    return String(JSON.parse(localStorage.getItem("mm_user") ?? "{}")?.name ?? "");
  } catch {
    return "";
  }
}

export default function Auth() {
  const [name, setName] = useState(savedName);
  const [saved, setSaved] = useState(() => Boolean(savedName()));
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-lg px-5 py-10">
        <h1 className="font-cute text-4xl font-semibold">Your local profile</h1>
        <p className="mt-2 text-muted-foreground">Choose a name for this demo. Your preferences and favorites stay on this device.</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          localStorage.setItem("mm_user", JSON.stringify({ name: name.trim() }));
          navigate("/preferences");
        }} className="mt-6 space-y-4 rounded-3xl border bg-card p-5">
          <label className="block font-medium">Display name
            <input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 block w-full rounded-lg border px-3 py-2" />
          </label>
          <button className="rounded-full bg-[#284b34] px-5 py-2.5 font-semibold text-white">Save profile</button>
          {saved && <button type="button" className="ml-3 underline" onClick={() => {
            localStorage.removeItem("mm_user");
            setName("");
            setSaved(false);
          }}>Clear profile</button>}
        </form>
        <Link to="/preferences" className="mt-5 inline-block underline">Edit taste preferences</Link>
      </main>
    </div>
  );
}
