// Masks objectionable words in user-written text before it is saved (App Store 1.2 UGC filter).
// Matches whole words, any case, stretched letters ("fuuuck") and common symbol swaps ("sh1t").
// ponytail: fixed denylist; move to a moderation API if abuse grows past what this catches.
const WORDS = [
  "fuck", "motherfucker", "shit", "bullshit", "bitch", "bastard", "asshole", "ass", "cunt", "dick",
  "cock", "pussy", "whore", "slut", "twat", "wanker", "prick", "porn", "cum", "rape", "rapist",
  "fag", "faggot", "dyke", "tranny", "nigger", "nigga", "retard", "chink", "kike",
  "kill yourself", "kys",
];
const SWAPS: Record<string, string> = { a: "[a@4]", e: "[e3]", i: "[i1!]", o: "[o0]", s: "[s$5]", t: "[t7]" };
const SUFFIX = "(?:s|es|ed|er|ers|ing|y)?";
const PATTERN = new RegExp(
  `(?<![a-z0-9])(?:${WORDS.map((w) => [...w].map((c) => (c === " " ? "\\s+" : `${SWAPS[c] ?? c}+`)).join("")).join("|")})${SUFFIX}(?![a-z0-9])`,
  "gi",
);

export function filterText<T extends string | null | undefined>(text: T): T {
  return (typeof text === "string" ? text.replace(PATTERN, (m) => "*".repeat(m.length)) : text) as T;
}
