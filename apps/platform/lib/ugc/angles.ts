/* Script angles. Client-safe: the editor lists them, the prompt explains them. */
export const ANGLES = {
  problem_solution: "Problem, then the fix: name a pain the audience feels, then show how the product removes it.",
  demo: "Show and tell: walk through the one thing the product does best, step by step.",
  myth: "Myth versus fact: state a belief the audience holds, then correct it with what the product shows.",
  reasons: "Three reasons: three short, concrete reasons to try it, each one line.",
  story: "A short story about the problem, told by the presenter as an observer, never as a customer.",
} as const;
export type Angle = keyof typeof ANGLES;
export const ANGLE_LABELS: Record<Angle, string> = { problem_solution: "Problem and fix", demo: "Show and tell", myth: "Myth versus fact", reasons: "Three reasons", story: "Short story" };
export const SCRIPT_SECONDS = [15, 30, 45] as const;
