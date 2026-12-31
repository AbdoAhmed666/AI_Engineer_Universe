/** Where the guide's recordings are. */
import { publicFile } from "@/lib/utils";
import type { Language } from "./script";

export async function voiceFile(language: Language, name: string): Promise<string> {
  return publicFile(`/city/voice/${language}/${name}.mp3`);
}
