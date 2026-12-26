import { door, type Picture } from "./door";

/** Asks the AI and reads its answer. An error says in plain words what went wrong. */
export async function ask<T>(task: string, text: string, pictures: Picture[] = []): Promise<T> {
  return JSON.parse(await door.ask({ task, text, pictures })) as T;
}
export const stopped = (e: unknown) => (e as Error).message == "STOPPED";
