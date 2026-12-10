// --- STORY TIME CONTENT (Version A) ---
export const STORIES = [
  [
    { text: "The Dragon's Picnic", color: "bg-orange-50", emoji: "🐲" },
    { text: "He packed a giant blanket for the sunny hill.", color: "bg-yellow-50", emoji: "🧺" },
    { text: "Then he found a giant cupcake waiting there.", color: "bg-pink-50", emoji: "🧁" },
    { text: "He shared it with his new friends and everyone cheered!", color: "bg-green-50", emoji: "🥳" }
  ],
  [
    { text: "Astronaut Annie", color: "bg-slate-900", emoji: "👩‍🚀", dark: true },
    { text: "She zoomed through the stars in her sparkly rocket.", color: "bg-indigo-950", emoji: "🚀", dark: true },
    { text: "She landed on a moon made of cheese.", color: "bg-yellow-50", emoji: "🧀" },
    { text: "The moon aliens loved to dance all night long.", color: "bg-purple-50", emoji: "👽" }
  ],
  [
    { text: "Benny the Bunny", color: "bg-pink-50", emoji: "🐰" },
    { text: "Benny bounced into a garden full of carrots.", color: "bg-orange-50", emoji: "🥕" },
    { text: "One carrot glowed with rainbow sparkles.", color: "bg-cyan-50", emoji: "🌈" },
    { text: "Benny made a wish and the flowers sang hello.", color: "bg-lime-50", emoji: "🌸" }
  ],
  [
    { text: "Tina the Turtle", color: "bg-green-50", emoji: "🐢" },
    { text: "Tina found a tiny map near the pond.", color: "bg-blue-50", emoji: "🗺️" },
    { text: "It led her to a hidden shell treasure.", color: "bg-amber-50", emoji: "🐚" },
    { text: "She smiled and shared the treasure with her friends.", color: "bg-emerald-50", emoji: "💖" }
  ],
  [
    { text: "Leo the Lion", color: "bg-yellow-50", emoji: "🦁" },
    { text: "Leo heard giggles coming from the jungle trees.", color: "bg-green-50", emoji: "🌴" },
    { text: "A baby monkey was planning a surprise dance party.", color: "bg-orange-50", emoji: "🐵" },
    { text: "Soon the whole jungle was dancing together.", color: "bg-rose-50", emoji: "💃" }
  ],
  [
    { text: "Mila the Mermaid", color: "bg-cyan-50", emoji: "🧜‍♀️" },
    { text: "Mila swam past glowing coral castles.", color: "bg-sky-50", emoji: "🪸" },
    { text: "She found a pearl that hummed a sleepy song.", color: "bg-violet-50", emoji: "🫧" },
    { text: "Everyone in the ocean drifted into sweet dreams.", color: "bg-blue-100", emoji: "🌙" }
  ],
  [
    { text: "Dino Day", color: "bg-lime-50", emoji: "🦖" },
    { text: "Daisy the dino stomped into a muddy field.", color: "bg-amber-50", emoji: "🌋" },
    { text: "She discovered a puddle that splashed like a drum.", color: "bg-cyan-50", emoji: "🥁" },
    { text: "Soon every dino was making music together.", color: "bg-fuchsia-50", emoji: "🎶" }
  ],
  [
    { text: "Oliver the Owl", color: "bg-slate-100", emoji: "🦉" },
    { text: "Oliver flew under a sky full of twinkling stars.", color: "bg-indigo-100", emoji: "✨" },
    { text: "He found a tiny lantern hanging from a cloud.", color: "bg-yellow-100", emoji: "🏮" },
    { text: "Its glow guided everyone safely home.", color: "bg-blue-50", emoji: "🏡" }
  ]
];

// --- CO-OP SILLY STORY BUILDER OPTIONS ---
export const HERO_OPTIONS = [
  { emoji: "💩", label: "Silly Poop" },
  { emoji: "🦧", label: "Fun Monkey" },
  { emoji: "🦖", label: "Baby T-Rex" },
  { emoji: "🧦", label: "Stinky Sock" }
];

export const SETTING_OPTIONS = [
  { emoji: "🛀", label: "Flying Bathtub", text: "inside a flying bathtub" },
  { emoji: "🛸", label: "Alien Rocket", text: "on a spinning UFO spaceship" },
  { emoji: "🚽", label: "Giant Toilet", text: "inside a magical rainbow toilet" },
  { emoji: "🍕", label: "Space Pizza", text: "on top of a giant flying pepperoni pizza" }
];

export const CONFLICT_OPTIONS = [
  { emoji: "🌋", label: "Popcorn Volcano", text: "it started spitting out hot, buttery popcorn everywhere!" },
  { emoji: "🪐", label: "Bubble Slime", text: "it got trapped in a giant sticky purple bubblegum cloud!" },
  { emoji: "💨", label: "Super Fart", text: "it accidentally blasted off with a loud super-sonic toot!" },
  { emoji: "🕺", label: "Tickle Monster", text: "a group of dancing tickle monsters tried to steal its underpants!" }
];

export const PEEKABOO_ANIMALS = ["🐻", "🦁", "🐘", "🦒", "🐼", "🦊", "🐰", "🐵"];

export const DRAW_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#000000",
  "#ffffff"
];

export const RACE_CHARACTERS = ["🐰", "🐢"];

/**
 * Modular game registry used by the menu and room navigation.
 * Designed so future games (such as Puppy's Phonics Adventure) can be
 * registered cleanly without modifying player identity or seat logic.
 */
export const GAME_REGISTRY = [
  {
    id: "hideReveal",
    title: "Peekaboo Game",
    icon: "ghost",
    cardClass: "bg-orange-400 text-white shadow-xl",
    titleClass: "text-xl font-black italic",
    iconClass: "mb-1"
  },
  {
    id: "raceTap",
    title: "Race Tap",
    icon: "zap",
    cardClass: "bg-green-500 text-white shadow-xl",
    titleClass: "text-xl font-black italic",
    iconClass: "mb-1"
  },
  {
    id: "tictactoe",
    title: "Tic Tac Toe",
    icon: "sparkles",
    cardClass: "bg-purple-600 text-white shadow-xl",
    titleClass: "text-xl font-black italic",
    iconClass: "mb-1"
  },
  {
    id: "drawing",
    title: "Drawing Pad",
    icon: "palette",
    cardClass: "bg-white text-slate-900 shadow-xl border-4 border-blue-50 text-left",
    titleClass: "text-xl font-black",
    iconClass: "text-blue-500 mb-1"
  },
  {
    id: "storyTime",
    title: "Story Time",
    icon: "bookOpen",
    cardClass: "bg-white text-slate-900 shadow-xl border-4 border-orange-50 text-left",
    titleClass: "text-xl font-black",
    iconClass: "text-orange-500 mb-1"
  },
  {
    id: "storyBuilder",
    title: "Silly Story Builder",
    icon: "wand",
    cardClass: "bg-white text-slate-900 shadow-xl border-4 border-amber-100 text-left",
    titleClass: "text-xl font-black",
    iconClass: "text-amber-500 mb-1"
  }
];

export const VALID_GAME_VIEWS = new Set(GAME_REGISTRY.map((g) => g.id));
