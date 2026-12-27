import { door, listen, type Picture, type Piece } from "./door";

/** Asks the AI and reads its answer. An error says in plain words what went wrong. */
export async function ask<T>(task: string, text: string, pictures: Picture[] = []): Promise<T> {
  return JSON.parse(await door.ask({ task, text, pictures })) as T;
}
/** The same, but every piece of the thoughts and of the answer is told while it comes. */
export async function askAloud<T>(task: string, text: string, pictures: Picture[], heard: (p: Piece) => void): Promise<T> {
  listen(heard);
  try {
    return JSON.parse(await door.ask({ task, text, pictures, watch: true })) as T;
  } finally {
    listen(null);
  }
}
export const stopped = (e: unknown) => (e as Error).message == "STOPPED";

/** What can already be read of an answer whose JSON is still being written: it is closed where it ends, or a little before. */
export function soFar<A>(all: string): Partial<A> {
  const t = all.slice(Math.max(0, all.indexOf("{"))),
    // what would have to follow the first n letters
    ends = [""];
  let open = "",
    inside = false,
    slash = false;
  for (const c of t) {
    if (slash) slash = false;
    else if (inside) {
      if (c == "\\") slash = true;
      else if (c == '"') inside = false;
    } else if (c == '"') inside = true;
    else if (c == "{" || c == "[") open = (c == "{" ? "}" : "]") + open;
    else if (c == "}" || c == "]") open = open.slice(1);
    for (let i = 0; i < c.length; i++) ends.push((inside ? '"' : "") + open);
  }
  // no name of a field is longer than this
  for (let n = t.length; n > 0 && n > t.length - 40; n--)
    try {
      return JSON.parse(t.slice(0, n) + ends[n]);
    } catch {
      // a little shorter, then
    }
  return {};
}
