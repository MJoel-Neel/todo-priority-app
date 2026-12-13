import { normalize } from "./actions";
import type { Priority } from "./types";

const PRIORITY_WORDS: Record<string, Priority> = {
  urgent: "Urgente",
  urgente: "Urgente",
  moyenne: "Moyenne",
  basse: "Basse",
};

/**
 * Saisie rapide : « Lait #courses !urgent ».
 * Seuls les mots-clés reconnus sont retirés ; « C# » ou « ticket #42 » restent intacts.
 */
export function parseQuickAdd(input: string, categories: string[]) {
  let priority: Priority | undefined;
  let category: string | undefined;
  const words = input.split(/\s+/).filter((word) => {
    const value = normalize(word.slice(1));
    if (word.startsWith("!") && Object.hasOwn(PRIORITY_WORDS, value)) {
      priority = PRIORITY_WORDS[value];
      return false;
    }
    if (word.startsWith("#") && value) {
      const match = categories.find((c) => normalize(c).replace(/\s+/g, "-") === value);
      if (match) {
        category = match;
        return false;
      }
    }
    return true;
  });
  return { text: words.join(" ").trim(), priority, category };
}
