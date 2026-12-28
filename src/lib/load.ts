import type { Question } from "./engine";
type Pack = Record<string, Partial<Question>>;
const pending = new Map<number, Promise<Pack>>();
export async function readItem(q: Question): Promise<Question> {
  if (q.part === undefined) return q;
  const part = q.part;
  if (!pending.has(part)) {
    const work = fetch("/qbank/" + part + ".json")
      .then((r) => {
        if (!r.ok) throw Error("Missing questions");
        return r.json() as Promise<Pack>;
      })
      .catch((e) => {
        pending.delete(part);
        throw e;
      });
    pending.set(part, work);
    if (pending.size > 64) pending.delete(pending.keys().next().value!);
  }
  const item = (await pending.get(part)!)[q.id];
  if (!item) throw Error("Missing record");
  return { ...q, ...item };
}
