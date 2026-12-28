import { openDB } from "idb";
import { Q, schema, clean, type Profile, type Session } from "./engine";
function available(profile: Profile) {
  function update(s: Session) {
    const ids = s.ids.filter((id) => Q[id]);
    return { ...s, ids, at: Math.max(0, Math.min(s.at, ids.length - 1)) };
  }
  const a = profile.active && update(profile.active);
  return {
    ...profile,
    saved: profile.saved.filter((id) => Q[id]),
    history: profile.history.map(update).filter((s) => s.ids.length),
    active: a?.ids.length ? a : null,
  };
}
export async function openProfile(user: string) {
  const db = await openDB("pagemark", 1, {
    upgrade(d) {
      d.createObjectStore("profiles");
    },
  });
  const local = await db.get("profiles", user);
  let revision = 0;
  const signed = user !== "guest";
  let initial = local?.data ?? clean,
    conflict = false,
    offline = false;
  if (signed) {
    try {
      const response = await fetch("/api/progress", { cache: "no-store" });
      if (!response.ok) throw Error();
      const remote = await response.json();
      if (remote.owner !== user) throw Error();
      revision = remote.revision;
      if (local?.pending) conflict = revision !== local.revision;
      else initial = remote.data ?? clean;
    } catch {
      offline = true;
      revision = local?.revision ?? 0;
    }
  }
  let pending = Promise.resolve(),
    tick = 0;
  return {
    data: available(schema.parse(initial)),
    state: conflict ? "conflict" : offline ? "offline" : local?.pending ? "pending" : "ok",
    save(profile: Profile, report: (message: string) => void) {
      const seq = ++tick;
      pending = pending
        .then(async () => {
          if (seq !== tick) return;
          await db.put("profiles", { data: profile, pending: signed, revision }, user);
          if (!signed || conflict || offline) return;
          try {
            const res = await fetch("/api/progress", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ owner: user, revision, data: profile }),
            });
            if (!res.ok) {
              conflict = res.status === 409;
              throw Error();
            }
            revision = (await res.json()).revision;
            if (seq === tick)
              await db.put("profiles", { data: profile, pending: false, revision }, user);
          } catch {
            report(conflict ? "conflict" : "offline");
          }
        })
        .catch(() => report("storage"));
    },
    async useCloud() {
      await pending;
      await db.delete("profiles", user);
      location.reload();
    },
  };
}
