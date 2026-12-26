import { door, listen, type Picture, type Piece } from "./door";

/** Asks the AI and reads its answer. An error says in plain words what went wrong. */
export async function ask<T>(task: string, text: string, pictures: Picture[] = []): Promise<T> {
  return JSON.parse(await door.ask({ task, text, pictures })) as T;
}
/** The same, but every piece of the thoughts and of the answer is told while it comes. */
export async function askAloud<T>(task: string, text: string, heard: (p: Piece) => void): Promise<T> {
  listen(heard);
  try {
    return JSON.parse(await door.ask({ task, text, watch: true })) as T;
  } finally {
    listen(null);
  }
}
export const stopped = (e: unknown) => (e as Error).message == "STOPPED";

const words = (s: string): string => {
  try {
    return JSON.parse(`"${s}"`);
  } catch {
    return "";
  }
};
/** What can already be read of a curriculum whose JSON is still being written: the words, and every group that is complete. */
export function soFar(t: string): { say: string; groups: { name: string; depth: number }[] } {
  const say = /"say"\s*:\s*"((?:[^"\\]|\\u[\da-f]{4}|\\[^u])*)/i.exec(t);
  return {
    say: words(say?.[1] ?? ""),
    // the innermost braces that are closed; a brace inside a name doesn't count
    groups: [...t.matchAll(/\{(?:[^{}"]|"(?:[^"\\]|\\.)*")*\}/g)].flatMap(([g]) => {
      try {
        const { name, depth } = JSON.parse(g);
        return typeof name == "string" && typeof depth == "number" ? [{ name, depth }] : [];
      } catch {
        return [];
      }
    }),
  };
}
