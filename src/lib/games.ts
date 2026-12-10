import { CirclesFour, HandFist, Hash, type Icon } from "@phosphor-icons/react";

export type Kind = "tictactoe" | "rps" | "connect4";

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

export const KINDS: Record<Kind, { title: string; icon: Icon; blurb: string; color: string }> = {
  tictactoe: { title: "Tic-Tac-Toe", icon: Hash, blurb: "Three in a row wins.", color: "#39ff88" },
  rps: { title: "Rock Paper Scissors", icon: HandFist, blurb: "First to 3 round wins.", color: "#f472b6" },
  connect4: { title: "Connect Four", icon: CirclesFour, blurb: "Drop discs, line up four.", color: "#fbbf24" },
};

export function initialState(kind: Kind) {
  if (kind === "tictactoe") return { board: Array(9).fill(""), turn: "X", winner: null, line: null };
  if (kind === "connect4") return { board: Array(42).fill(""), turn: "R", winner: null, line: null, last: null };
  return { scores: { host: 0, guest: 0 }, winner: null };
}

const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function tttResult(board: string[]): { winner: "X" | "O" | "draw" | null; line: number[] | null } {
  for (const l of TTT_LINES) {
    const [a, b, c] = l;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return { winner: board[a] as "X" | "O", line: l };
  }
  return { winner: board.every(Boolean) ? "draw" : null, line: null };
}

export const C4_COLS = 7;
export const C4_ROWS = 6;

export function c4Drop(board: string[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--) if (!board[r * C4_COLS + col]) return r * C4_COLS + col;
  return -1;
}

export function c4Result(board: string[]): { winner: "R" | "Y" | "draw" | null; line: number[] | null } {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const v = board[r * C4_COLS + c];
      if (!v) continue;
      for (const [dr, dc] of dirs) {
        const line = [r * C4_COLS + c];
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (rr < 0 || rr >= C4_ROWS || cc < 0 || cc >= C4_COLS || board[rr * C4_COLS + cc] !== v) break;
          line.push(rr * C4_COLS + cc);
        }
        if (line.length === 4) return { winner: v as "R" | "Y", line };
      }
    }
  }
  return { winner: board.every(Boolean) ? "draw" : null, line: null };
}

export const RPS = [
  { id: "rock", label: "Rock" },
  { id: "paper", label: "Paper" },
  { id: "scissors", label: "Scissors" },
];
const BEATS: Record<string, string> = { rock: "scissors", paper: "rock", scissors: "paper" };

export function rpsRound(host: string, guest: string): "host" | "guest" | "tie" {
  if (host === guest) return "tie";
  return BEATS[host] === guest ? "host" : "guest";
}
