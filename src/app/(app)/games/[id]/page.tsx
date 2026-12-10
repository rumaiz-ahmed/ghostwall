"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { getSupabase } from "@/lib/supabase";
import { KINDS, RPS, rpsRound, tttWinner, type Game } from "@/lib/games";

type Role = "host" | "guest" | null;

export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const { ghost } = useGhostCtx();
  const [game, setGame] = useState<Game | null>(null);
  const [missing, setMissing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    supabase.from("games").select("*").eq("id", id).maybeSingle()
      .then(({ data }) => (data ? setGame(data as Game) : setMissing(true)));
    const ch = supabase
      .channel(`game-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${id}` },
        (p) => setGame(p.new as Game),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, id]);

  const update = useCallback(
    async (patch: Record<string, unknown>, guard?: { round_no: number }) => {
      setErr(null);
      let q = getSupabase().from("games").update(patch).eq("id", id);
      if (guard) q = q.eq("round_no", guard.round_no);
      const { data, error } = await q.select().maybeSingle();
      if (error) setErr(error.message);
      else if (data) setGame(data as Game);
    },
    [id],
  );

  if (missing) return <><PageHeader title="Game" back="/games" /><p className="p-8 text-center text-zinc-500">Game not found.</p></>;
  if (!game || !ghost) return <PageHeader title="Game" back="/games" />;

  const role: Role = game.host_id === ghost.id ? "host" : game.guest_id === ghost.id ? "guest" : null;
  const meta = KINDS[game.kind];

  async function join() {
    if (!ghost) return;
    setErr(null);
    const { data, error } = await getSupabase()
      .from("games")
      .update({ guest_id: ghost.id, guest_name: ghost.name, status: "playing" })
      .eq("id", id)
      .is("guest_id", null)
      .select()
      .maybeSingle();
    if (error) setErr(error.message);
    else if (data) setGame(data as Game);
    else setErr("Someone else just joined.");
  }

  return (
    <>
      <PageHeader title={`${meta.icon} ${meta.title}`} back="/games" />
      <div className="mx-auto max-w-md space-y-6 p-6 text-center">
        <div className="flex items-center justify-center gap-4 text-lg font-bold">
          <span className={role === "host" ? "text-accent" : "text-white"}>{game.host_name}</span>
          <span className="text-zinc-600">vs</span>
          <span className={role === "guest" ? "text-accent" : "text-white"}>
            {game.guest_name ?? "???"}
          </span>
        </div>

        {game.status === "waiting" && role === "host" && (
          <div className="rounded-3xl border border-white/10 p-8">
            <div className="animate-pulse text-5xl">⏳</div>
            <p className="mt-3 text-lg text-white">Waiting for an opponent…</p>
            <p className="text-sm text-zinc-500">They&apos;ll see this game under Open games.</p>
          </div>
        )}
        {game.status === "waiting" && role === null && (
          <button onClick={join} className="rounded-full bg-accent px-8 py-3 text-lg font-black text-black active:scale-95">
            Join game
          </button>
        )}
        {game.status !== "waiting" && game.kind === "tictactoe" && (
          <TicTacToe game={game} role={role} update={update} />
        )}
        {game.status !== "waiting" && game.kind === "rps" && (
          <Rps game={game} role={role} update={update} />
        )}
        {err && <p className="text-sm text-red-400">{err}</p>}
      </div>
    </>
  );
}

type Props = {
  game: Game;
  role: Role;
  update: (patch: Record<string, unknown>, guard?: { round_no: number }) => Promise<void>;
};

function TicTacToe({ game, role, update }: Props) {
  const s = game.state as { board: string[]; turn: "X" | "O"; winner: "X" | "O" | "draw" | null };
  const mySym = role === "host" ? "X" : role === "guest" ? "O" : null;
  const myTurn = game.status === "playing" && mySym === s.turn;

  function play(i: number) {
    if (!myTurn || s.board[i]) return;
    const board = [...s.board];
    board[i] = s.turn;
    const winner = tttWinner(board);
    update({
      state: { board, turn: s.turn === "X" ? "O" : "X", winner },
      status: winner ? "finished" : "playing",
    });
  }

  let banner = "";
  if (s.winner === "draw") banner = "It's a draw 🤝";
  else if (s.winner) banner = mySym ? (s.winner === mySym ? "You win! 🎉" : "You lose 💀") : `${s.winner} wins`;
  else if (mySym) banner = myTurn ? "Your turn" : "Opponent's turn…";
  else banner = `${s.turn}'s turn`;

  return (
    <div className="space-y-4">
      <p className="text-xl font-black text-white">{banner}</p>
      {mySym && <p className="text-sm text-zinc-500">You are {mySym}</p>}
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
        {s.board.map((c, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            disabled={!myTurn || !!c}
            className={`aspect-square rounded-2xl border border-white/15 bg-white/[0.04] text-5xl font-black transition enabled:hover:border-accent enabled:active:scale-95 ${
              c === "X" ? "text-accent" : "text-fuchsia-400"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function Rps({ game, role, update }: Props) {
  const s = game.state as { scores: { host: number; guest: number }; winner: "host" | "guest" | null };
  const mine = role === "host" ? game.host_move : role === "guest" ? game.guest_move : null;
  const both = !!game.host_move && !!game.guest_move;
  const result = both ? rpsRound(game.host_move!, game.guest_move!) : null;
  const icon = (m: string | null) => RPS.find((r) => r.id === m)?.icon ?? "❔";

  function pick(choice: string) {
    if (!role || mine || game.status !== "playing") return;
    update({ [role === "host" ? "host_move" : "guest_move"]: choice });
  }

  function next() {
    if (!result) return;
    const scores = { ...s.scores };
    if (result !== "tie") scores[result]++;
    const winner = scores.host >= 3 ? "host" : scores.guest >= 3 ? "guest" : null;
    update(
      {
        host_move: null,
        guest_move: null,
        round_no: game.round_no + 1,
        state: { scores, winner },
        status: winner ? "finished" : "playing",
      },
      { round_no: game.round_no },
    );
  }

  let banner = `Round ${game.round_no}`;
  if (s.winner) banner = role ? (s.winner === role ? "You won the match! 🏆" : "You lost the match 💀") : `${s.winner} wins the match`;

  return (
    <div className="space-y-5">
      <p className="text-xl font-black text-white">{banner}</p>
      <p className="text-3xl font-black">
        <span className="text-accent">{s.scores.host}</span>
        <span className="text-zinc-600"> : </span>
        <span className="text-fuchsia-400">{s.scores.guest}</span>
      </p>

      {game.status === "playing" && (
        <>
          <div className="flex justify-center gap-6 text-6xl">
            <span>{both || role === "host" ? icon(game.host_move) : game.host_move ? "✅" : "🤔"}</span>
            <span className="text-2xl text-zinc-600">vs</span>
            <span>{both || role === "guest" ? icon(game.guest_move) : game.guest_move ? "✅" : "🤔"}</span>
          </div>
          {result && (
            <>
              <p className="text-lg text-white">
                {result === "tie" ? "Tie! Go again." : role ? (result === role ? "You take the round ✅" : "Opponent takes it ❌") : `${result} takes it`}
              </p>
              {role && (
                <button onClick={next} className="rounded-full bg-accent px-6 py-2 font-black text-black active:scale-95">
                  {(result !== "tie" && s.scores[result] + 1 >= 3) ? "Finish match" : "Next round"}
                </button>
              )}
            </>
          )}
          {!both && role && (
            <div className="flex justify-center gap-3">
              {RPS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => pick(r.id)}
                  disabled={!!mine}
                  className={`rounded-2xl border px-5 py-4 text-5xl transition enabled:hover:border-accent enabled:active:scale-95 ${
                    mine === r.id ? "border-accent bg-accent/10" : "border-white/15"
                  } disabled:opacity-50`}
                >
                  {r.icon}
                </button>
              ))}
            </div>
          )}
          {!both && mine && <p className="text-sm text-zinc-500">Locked in. Waiting for opponent…</p>}
        </>
      )}
    </div>
  );
}
