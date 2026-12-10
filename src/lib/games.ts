export type Kind = "tictactoe" | "rps";

export type Game = {
  id: string;
  kind: Kind;
  host_id: string;
  guest_id: string | null;
  host_name: string;
  guest_name: string | null;
  status: "waiting" | "playing" | "finished";
  state: Record<string, unknown>;
  host_move: string | null;
  guest_move: string | null;
  round_no: number;
  created_at: string;
};

export const KINDS: Record<Kind, { title: string; icon: string; blurb: string }> = {
  tictactoe: { title: "Tic-Tac-Toe", icon: "❌", blurb: "Three in a row wins." },
  rps: { title: "Rock Paper Scissors", icon: "✂️", blurb: "First to 3 round wins." },
};

export function initialState(kind: Kind) {
  return kind === "tictactoe"
    ? { board: Array(9).fill(""), turn: "X", winner: null }
    : { scores: { host: 0, guest: 0 }, winner: null };
}

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function tttWinner(board: string[]): "X" | "O" | "draw" | null {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a] as "X" | "O";
  }
  return board.every(Boolean) ? "draw" : null;
}

export const RPS = [
  { id: "rock", icon: "🪨" },
  { id: "paper", icon: "📄" },
  { id: "scissors", icon: "✂️" },
];
const BEATS: Record<string, string> = { rock: "scissors", paper: "rock", scissors: "paper" };

export function rpsRound(host: string, guest: string): "host" | "guest" | "tie" {
  if (host === guest) return "tie";
  return BEATS[host] === guest ? "host" : "guest";
}
