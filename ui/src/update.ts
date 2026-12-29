import { door } from "./door";

let getting: Promise<void> | null = null;
/** Fetches the new version, and restarts the app only if one still waits for it: on another page something could be open that is saved nowhere, such as a conversation with the AI. */
export async function getUpdate(waiting: () => boolean) {
  await (getting ??= door.update().finally(() => (getting = null)));
  if (waiting()) await door.restart();
}
