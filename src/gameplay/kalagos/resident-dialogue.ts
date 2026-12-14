import { protagonists } from "../characters/protagonist-definitions";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import type { CitizenMemory, Topic } from "./citizen-store";
import type { CitizenDefinition, ResidentId } from "./residents";

export interface SpokenLine { original: string; plain?: string }

export interface Conversation {
  id: ResidentId;
  name: string;
  occupation: string;
  line: SpokenLine;
  choices: typeof dialogueChoices;
  saving: boolean;
  saveNote?: string;
}

export const dialogueChoices = [
  { id: "introduce", label: "Introduce yourself" },
  { id: "work", label: "Ask about work" },
  { id: "directions", label: "Ask for a local tip" },
  { id: "help", label: "Offer to lend a hand" },
] as const satisfies ReadonlyArray<{ id: Topic; label: string }>;

export function greeting(person: CitizenDefinition, actor: ProtagonistId, memories: readonly CitizenMemory[]): SpokenLine {
  const { name } = protagonists[actor];
  if (memories.some((memory) => memory.topic === "help")) {
    return { original: `${name}, I remember you offered to lend me a hand. Good to see you again.` };
  }
  if (memories.length) return { original: `Good to see you again, ${name}. How’s the quarter treating you?` };
  switch (person.personality) {
    case "observant": return {
      original: "How far? You dey find somewhere around here?",
      plain: "Hello. Are you looking for somewhere around here?",
    };
    case "sociable": return { original: "Hello. I’m between recordings. Have you got a minute?" };
    case "practical": return { original: "Morning. I’ve got a minute before the next delivery." };
    case "patient": return { original: "Hello. Mind the new seedlings along the edge of the path." };
    case "careful": return { original: "Hello there. Give me a moment to check this delivery slip." };
    case "direct": return { original: "Hello. Are you waiting for somebody or just passing through?" };
  }
}

export function reply(person: CitizenDefinition, actor: ProtagonistId, topic: Topic, alreadyKnown: boolean): SpokenLine {
  switch (topic) {
    case "help": return { original: alreadyKnown ? "I remember your offer. Thank you for checking in again." : person.helpLine };
    case "directions": return { original: person.tip };
    case "work": return { original: person.workLine };
    case "introduce": return { original: `I’m ${person.name}. Good to meet you, ${protagonists[actor].name}.` };
  }
}

export const overheardExchanges = [
  {
    id: "morning-delivery", people: ["tomi-adebayo", "halima-ibrahim"], lines: [
      { original: "Tomi: The delivery hasn’t come yet. I’m giving it another ten minutes." },
      { original: "Halima: That’s enough time to finish my notes. Do you have a spare pen?" },
      { original: "Tomi: Take this one. The clip broke, but it still writes." },
    ],
  },
  {
    id: "garden-break", people: ["sade-okafor", "fati-danladi"], lines: [
      { original: "Fati: Abeg, this seat free?", plain: "Fati: Excuse me, is this seat free?" },
      { original: "Sade: It is. Let me move these seed trays out of your way." },
    ],
  },
] as const satisfies ReadonlyArray<{ id: string; people: readonly [ResidentId, ResidentId]; lines: readonly SpokenLine[] }>;
