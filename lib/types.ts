export type Role = "user" | "assistant" | "system";

export type Msg = { role: Role; content: string };

export type Mode = "story" | "chat";

export type LoreEntry = {
  key: string;
  triggers: string[];
  text: string;
};

export type StoryCharacter = {
  name: string;
  role: string;
  persona: string;
  color: string;
};

export type Story = {
  slug: string;
  title: string;
  tagline: string;
  genre: string[];
  rating: "16+" | "18+";
  world: string;
  playerRole: string;
  opening: string;
  characters: StoryCharacter[];
  lore: LoreEntry[];
  modes: Mode[];
  art: { from: string; via: string; to: string };
  cover?: { src: string; alt: string };
  chatWith?: string;
  chatOpening?: string;
};

export type StatBlock = {
  label: string;
  value: number;
  max: number;
};

export type Affinity = {
  name: string;
  value: number;
};

export type GameState = {
  scene?: string;
  playerCharacter?: string;
  edition?: "epub" | "epub-script";
  sourceCursor?: string;
  ending?: string;
  alternate?: boolean;
  chapter?: string;
  rank?: string;
  time: string;
  place: string;
  stats: StatBlock[];
  affinity: Affinity[];
  inventory: string[];
  flags: string[];
  log: string[];
};

export type TurnPayload = {
  state: Partial<GameState> & {
    stats?: { label: string; value?: number; max?: number }[];
    affinity?: { name: string; value?: number }[];
  };
  choices: string[];
};

export type SessionRow = {
  id: string;
  story_slug: string;
  mode: Mode;
  title: string;
  state_json: string;
  memory: string;
  head_id: string | null;
  turn: number;
  created_at: string;
  updated_at: string;
};

export type MessageRow = {
  id: string;
  session_id: string;
  parent_id: string | null;
  role: Role;
  content: string;
  choices_json: string | null;
  state_json: string | null;
  created_at: string;
  seq: number;
};

export const EMPTY_STATE: GameState = {
  time: "",
  place: "",
  stats: [],
  affinity: [],
  inventory: [],
  flags: [],
  log: [],
};
