"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AVATAR_ART, AVATAR_PRESETS, Avatar, writeAvatarPick, type AvatarPick } from "./avatars";

// THE PROFILE (owner, 2026-11-30: "having a profile picture could be good as well. The profile needs to be an actual profile").
// The top of /profile: the member's picture (one of our drawings or their Google or Discord photo; lib/avatars.ts), their name,
// when they joined, a few figures and badges, and "Edit profile" for the picture. The same profile the other card sites draw.
// Nothing opens by itself: the picker shows only when the member presses Edit.

type Badge = { key: string; label: string; how: string; got: boolean };

const sinceLine = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-AU", { month: "long", year: "numeric" });
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-ink-800 px-3 py-2.5 text-center">
      <div className="font-display text-lg font-extrabold tabular-nums leading-tight text-white sm:text-xl">{value}</div>
      <div className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-400 sm:text-[11px]">{label}</div>
    </div>
  );
}

export function ProfileHeader({
  name,
  email,
  photo,
  pick: initialPick,
  memberSince,
  activeDays,
  watching,
  plan,
  premium,
  actions,
}: {
  name: string;
  email: string;
  photo: string | null;
  pick: AvatarPick;
  memberSince: string | null;
  activeDays: number;
  watching: number | null;
  plan: string;
  premium: boolean;
  actions?: ReactNode;
}) {
  const [saved, setSaved] = useState<AvatarPick>(initialPick);
  const [pick, setPick] = useState<AvatarPick>(initialPick);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // The header's avatar menu reads the pick from this browser.
  useEffect(() => writeAvatarPick(email, saved), [email, saved]);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/profile/avatar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pick: pick ?? "" }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; avatarPick?: string | null; error?: string };
      if (!r.ok || !j.ok) return setMsg({ ok: false, text: j.error ?? "Couldn't save. Try again." });
      setSaved((j.avatarPick ?? null) as AvatarPick);
      setEditing(false);
      setMsg({ ok: true, text: "Saved." });
    } catch {
      setMsg({ ok: false, text: "Couldn't save. Try again." });
    } finally {
      setBusy(false);
    }
  }

  const since = sinceLine(memberSince);
  const joined = memberSince ? new Date(memberSince).getTime() : NaN;
  const badges: Badge[] = [
    { key: "founder", label: "Founding member", how: "Joined before 2027", got: joined < Date.UTC(2027, 0, 1) },
    { key: "watcher", label: "Watcher", how: "Watch a card's price", got: (watching ?? 0) >= 1 },
    { key: "regular", label: "Regular", how: "Visit on 7 different days", got: activeDays >= 7 },
    { key: "premium", label: "Member", how: "Join Silver, Gold or Diamond", got: premium },
  ];
  const shown = editing ? pick : saved;
  const ring = (on: boolean) => `rounded-[30%] p-0.5 ring-2 ring-offset-2 ring-offset-ink-900 transition ${on ? "ring-brand-500" : "ring-transparent hover:ring-ink-600"}`;

  return (
    <section id="profile" className="card-surface scroll-mt-24 overflow-hidden p-0" aria-labelledby="profile-h">
      <div aria-hidden className="profile-band h-20 sm:h-24" />
      <div className="-mt-10 flex flex-col items-start gap-3 px-5 sm:flex-row sm:items-end sm:gap-4">
        <button type="button" onClick={() => setEditing(true)} className="group relative shrink-0 rounded-[28%] border-4 border-ink-900 shadow-xl" aria-label="Change your profile picture">
          <Avatar pick={shown} photo={photo} who={name} size={80} />
          <span aria-hidden className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-ink-900 bg-brand-500 text-xs text-white transition group-hover:scale-110">✎</span>
        </button>
        <div className="w-full min-w-0 flex-1 pb-1">
          <h1 id="profile-h" className="truncate font-display text-2xl font-extrabold text-white">{name}</h1>
          <p className="text-sm text-slate-400">
            {email}
            {since ? ` · Member since ${since}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <span className={`chip ${premium ? "bg-brand-500/15 text-brand-400" : "bg-ink-800 text-slate-300"}`}>{premium ? `★ ${plan}` : "Free account"}</span>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="btn-ghost">
              Edit profile
            </button>
          )}
          {actions}
        </div>
      </div>

      {editing && (
        <div className="mx-5 mt-4 rounded-xl border border-ink-700 p-4">
          <p className="text-sm font-semibold text-white">Picture</p>
          <p className="text-xs text-slate-400">Our own drawings, or the photo your Google or Discord account gave us.</p>
          <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-7" role="radiogroup" aria-label="Profile picture">
            <button type="button" role="radio" aria-checked={pick === null || pick === "photo"} onClick={() => setPick(photo ? "photo" : null)} className={ring(pick === null || pick === "photo")} title={photo ? "Your account photo" : "Your initial"}>
              <Avatar pick={photo ? "photo" : null} photo={photo} who={name} size={48} fluid />
            </button>
            {AVATAR_PRESETS.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={pick === id} onClick={() => setPick(id)} title={AVATAR_ART[id].label} className={ring(pick === id)}>
                <Avatar pick={id} who="" size={48} fluid />
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save profile"}</button>
            <button type="button" onClick={() => { setEditing(false); setPick(saved); setMsg(null); }} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}
      <p role="status" aria-live="polite" className={`px-5 text-sm ${msg ? "mt-3" : ""} ${msg?.ok ? "text-emerald-400" : "text-red-400"}`}>{msg?.text ?? ""}</p>

      <div className="mt-4 grid grid-cols-3 gap-2 px-5">
        <Stat value={watching == null ? "–" : watching.toLocaleString("en-AU")} label="Cards watched" />
        <Stat value={activeDays.toLocaleString("en-AU")} label="Days active" />
        <Stat value={since ? since.split(" ")[1] ?? since : "–"} label="Joined" />
      </div>
      <div className="px-5 pb-5 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Badges</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.key} title={b.got ? b.label : `${b.label}: ${b.how}`} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${b.got ? "border-brand-500/40 bg-brand-500/15 text-brand-400" : "border-dashed border-ink-700 text-slate-500"}`}>
              <span aria-hidden>{b.got ? "★" : "○"}</span>
              {b.label}
              {!b.got && <span className="sr-only">: not yet. {b.how}</span>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
