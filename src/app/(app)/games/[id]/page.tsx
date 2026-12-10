"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Circle,
  Handshake,
  HandFist,
  HandPalm,
  Hourglass,
  Scissors,
  Skull,
  Trophy,
  X as XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Confetti } from "@/components/Confetti";
import { getSupabase } from "@/lib/supabase";
import {
  C4_COLS,
  KINDS,
  RPS,
  c4Drop,
  c4Result,
  rpsRound,
  tttResult,
  type Game,
} from "@/lib/games";

type Role = "host" | "guest" | null;
type Update = (patch: Record<string, unknown>, guard?: { round_no: number }) => Promise<void>;
type Props = { game: Game; role: Role; update: Update };

const RPS_ICON: Record<string, Icon> = { rock: HandFist, paper: HandPalm, scissors: Scissors };

function Banner({ tone, icon: I, children }: { tone: "win" | "lose" | "draw" | "neutral"; icon?: Icon; children: React.ReactNode }) {
  const c = { win: "text-accent", lose: "text-rose-400", draw: "text-amber-300", neutral: "text-white" }[tone];
  return (
    <motion.p
      key={String(children)}
      initial={{ opacity: 0, y: -8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={`flex items-center justify-center gap-2 text-2xl font-black ${c}`}
    >
      {I && <I size={28} weight="fill" />}
      {children}
    </motion.p>
  );
}

export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [game, setGame] = useState<Game | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    supabase.from("games").select("*").eq("id", id).maybeSingle()
      .then(({ data }) => (data ? setGame(data as Game) : setMissing(true)));
    const ch = supabase
      .channel(`game-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${id}` }, (p) =>
        setGame(p.new as Game),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, id]);

  const update = useCallback<Update>(
    async (patch, guard) => {
      let q = getSupabase().from("games").update(patch).eq("id", id);
      if (guard) q = q.eq("round_no", guard.round_no);
      const { data, error } = await q.select().maybeSingle();
      if (error) toast(error.message, "error");
      else if (data) setGame(data as Game);
    },
    [id, toast],
  );

  if (missing)
    return (
      <>
        <PageHeader title="Game" back="/games" />
        <p className="p-8 text-center text-zinc-500">Game not found.</p>
      </>
    );
  if (!game || !ghost) return <PageHeader title="Game" back="/games" />;

  const role: Role = game.host_id === ghost.id ? "host" : game.guest_id === ghost.id ? "guest" : null;
  const K = KINDS[game.kind];

  async function join() {
    if (!ghost) return;
    const { data, error } = await getSupabase()
      .from("games")
      .update({ guest_id: ghost.id, guest_name: ghost.name, status: "playing" })
      .eq("id", id)
      .is("guest_id", null)
      .select()
      .maybeSingle();
    if (error) toast(error.message, "error");
    else if (data) setGame(data as Game);
    else toast("Someone else just joined.", "error");
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <K.icon size={24} weight="bold" style={{ color: K.color }} />
            {K.title}
          </span>
        }
        back="/games"
      />
      <div className="relative mx-auto max-w-md space-y-6 p-6 text-center">
        <div className="flex items-center justify-center gap-4 text-lg font-bold">
          <span className={role === "host" ? "text-accent" : "text-white"}>{game.host_name}</span>
          <span className="text-zinc-600">vs</span>
          <span className={role === "guest" ? "text-accent" : "text-white"}>{game.guest_name ?? "???"}</span>
        </div>

        {game.status === "waiting" && role === "host" && (
          <div className="rounded-3xl border border-white/10 p-8">
            <motion.div animate={{ rotate: [0, 180, 180, 360] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="inline-block text-accent">
              <Hourglass size={52} weight="duotone" />
            </motion.div>
            <p className="mt-3 text-lg text-white">Waiting for an opponent…</p>
            <p className="text-sm text-zinc-500">They&apos;ll see this game under Open games.</p>
          </div>
        )}
        {game.status === "waiting" && role === null && (
          <motion.button
            whileTap={{ scale: 0.94 }}
            whileHover={{ scale: 1.04 }}
            onClick={join}
            className="rounded-full bg-accent px-8 py-3 text-lg font-black text-black"
          >
            Join game
          </motion.button>
        )}
        {game.status !== "waiting" && game.kind === "tictactoe" && <TicTacToe game={game} role={role} update={update} />}
        {game.status !== "waiting" && game.kind === "connect4" && <Connect4 game={game} role={role} update={update} />}
        {game.status !== "waiting" && game.kind === "rps" && <Rps game={game} role={role} update={update} />}
      </div>
    </>
  );
}

function TicTacToe({ game, role, update }: Props) {
  const s = game.state as { board: string[]; turn: "X" | "O"; winner: "X" | "O" | "draw" | null; line: number[] | null };
  const mySym = role === "host" ? "X" : role === "guest" ? "O" : null;
  const myTurn = game.status === "playing" && mySym === s.turn;

  function play(i: number) {
    if (!myTurn || s.board[i]) return;
    const board = [...s.board];
    board[i] = s.turn;
    const r = tttResult(board);
    update({
      state: { board, turn: s.turn === "X" ? "O" : "X", winner: r.winner, line: r.line },
      status: r.winner ? "finished" : "playing",
    });
  }

  const won = !!mySym && s.winner === mySym;
  return (
    <div className="space-y-4">
      {s.winner === "draw" ? (
        <Banner tone="draw" icon={Handshake}>It&apos;s a draw</Banner>
      ) : s.winner ? (
        mySym ? (
          won ? <Banner tone="win" icon={Trophy}>You win!</Banner> : <Banner tone="lose" icon={Skull}>You lose</Banner>
        ) : (
          <Banner tone="neutral">{s.winner} wins</Banner>
        )
      ) : (
        <Banner tone="neutral">{mySym ? (myTurn ? "Your turn" : "Opponent's turn…") : `${s.turn}'s turn`}</Banner>
      )}
      {mySym && <p className="text-sm text-zinc-500">You are {mySym}</p>}
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
        {s.board.map((c, i) => {
          const inLine = s.line?.includes(i);
          return (
            <motion.button
              key={i}
              whileTap={myTurn && !c ? { scale: 0.9 } : undefined}
              onClick={() => play(i)}
              disabled={!myTurn || !!c}
              animate={inLine ? { scale: [1, 1.12, 1], borderColor: "#39ff88" } : {}}
              transition={{ duration: 0.6, repeat: inLine ? Infinity : 0, repeatDelay: 0.4 }}
              className={`flex aspect-square items-center justify-center rounded-2xl border bg-white/[0.04] transition-colors enabled:hover:border-accent ${
                inLine ? "border-accent bg-accent/10" : "border-white/15"
              }`}
            >
              <AnimatePresence>
                {c && (
                  <motion.span
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                    className={c === "X" ? "text-accent" : "text-fuchsia-400"}
                  >
                    {c === "X" ? <XIcon size={54} weight="bold" /> : <Circle size={50} weight="bold" />}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
      {won && <Confetti />}
    </div>
  );
}

function Connect4({ game, role, update }: Props) {
  const s = game.state as {
    board: string[];
    turn: "R" | "Y";
    winner: "R" | "Y" | "draw" | null;
    line: number[] | null;
    last: number | null;
  };
  const mySym = role === "host" ? "R" : role === "guest" ? "Y" : null;
  const myTurn = game.status === "playing" && mySym === s.turn;
  const [hover, setHover] = useState<number | null>(null);

  function drop(col: number) {
    if (!myTurn) return;
    const idx = c4Drop(s.board, col);
    if (idx < 0) return;
    const board = [...s.board];
    board[idx] = s.turn;
    const r = c4Result(board);
    update({
      state: { board, turn: s.turn === "R" ? "Y" : "R", winner: r.winner, line: r.line, last: idx },
      status: r.winner ? "finished" : "playing",
    });
  }

  const col = (v: string) => (v === "R" ? "#f43f5e" : "#fbbf24");
  const won = !!mySym && s.winner === mySym;

  return (
    <div className="space-y-4">
      {s.winner === "draw" ? (
        <Banner tone="draw" icon={Handshake}>It&apos;s a draw</Banner>
      ) : s.winner ? (
        mySym ? (
          won ? <Banner tone="win" icon={Trophy}>You win!</Banner> : <Banner tone="lose" icon={Skull}>You lose</Banner>
        ) : (
          <Banner tone="neutral">{s.winner === "R" ? "Red" : "Yellow"} wins</Banner>
        )
      ) : (
        <Banner tone="neutral">{mySym ? (myTurn ? "Your turn" : "Opponent's turn…") : `${s.turn === "R" ? "Red" : "Yellow"}'s turn`}</Banner>
      )}
      {mySym && (
        <p className="flex items-center justify-center gap-2 text-sm text-zinc-500">
          You are <span className="inline-block h-3 w-3 rounded-full" style={{ background: col(mySym) }} />
          {mySym === "R" ? "Red" : "Yellow"}
        </p>
      )}
      <div className="mx-auto w-full max-w-sm rounded-3xl border border-sky-400/30 bg-sky-500/10 p-2">
        <div className="mb-1 grid grid-cols-7 gap-1.5 px-1" style={{ height: 14 }}>
          {Array.from({ length: C4_COLS }).map((_, c) => (
            <div key={c} className="flex justify-center">
              {myTurn && hover === c && (
                <motion.span
                  layoutId="c4-ghost"
                  className="h-3 w-3 rounded-full"
                  style={{ background: col(s.turn) }}
                />
              )}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {s.board.map((v, i) => {
            const c = i % C4_COLS;
            const inLine = s.line?.includes(i);
            return (
              <button
                key={i}
                onClick={() => drop(c)}
                onMouseEnter={() => setHover(c)}
                onMouseLeave={() => setHover(null)}
                disabled={!myTurn}
                className="relative aspect-square rounded-full bg-black/70"
              >
                {v && (
                  <motion.span
                    initial={i === s.last ? { y: -260, opacity: 0.6 } : false}
                    animate={{ y: 0, opacity: 1, scale: inLine ? [1, 1.12, 1] : 1 }}
                    transition={
                      inLine
                        ? { duration: 0.7, repeat: Infinity }
                        : { type: "spring", stiffness: 300, damping: 16 }
                    }
                    className="absolute inset-0.5 rounded-full"
                    style={{
                      background: col(v),
                      boxShadow: inLine ? `0 0 16px ${col(v)}` : "inset 0 -3px 0 rgba(0,0,0,0.25)",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      {won && <Confetti />}
    </div>
  );
}

function Rps({ game, role, update }: Props) {
  const s = game.state as { scores: { host: number; guest: number }; winner: "host" | "guest" | null };
  const mine = role === "host" ? game.host_move : role === "guest" ? game.guest_move : null;
  const both = !!game.host_move && !!game.guest_move;
  const result = both ? rpsRound(game.host_move!, game.guest_move!) : null;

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

  const Slot = ({ move, show }: { move: string | null; show: boolean }) => {
    const I = move && show ? RPS_ICON[move] : null;
    return (
      <motion.div
        key={`${move}-${show}`}
        initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 16 }}
        className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/15 bg-white/[0.04]"
      >
        {I ? <I size={52} weight="duotone" className="text-accent" /> : move ? <span className="text-3xl text-accent">✓</span> : <Hourglass size={36} className="text-zinc-600" />}
      </motion.div>
    );
  };

  const finalWin = s.winner && role && s.winner === role;
  return (
    <div className="space-y-5">
      {s.winner ? (
        role ? (
          finalWin ? <Banner tone="win" icon={Trophy}>You won the match!</Banner> : <Banner tone="lose" icon={Skull}>You lost the match</Banner>
        ) : (
          <Banner tone="neutral">{s.winner} wins the match</Banner>
        )
      ) : (
        <Banner tone="neutral">Round {game.round_no}</Banner>
      )}
      <p className="text-4xl font-black">
        <span className="text-accent">{s.scores.host}</span>
        <span className="text-zinc-600"> : </span>
        <span className="text-fuchsia-400">{s.scores.guest}</span>
      </p>

      {game.status === "playing" && (
        <>
          <div className="flex items-center justify-center gap-5">
            <Slot move={game.host_move} show={both || role === "host"} />
            <span className="text-xl font-black text-zinc-600">VS</span>
            <Slot move={game.guest_move} show={both || role === "guest"} />
          </div>
          {result && (
            <>
              <p className="text-lg text-white">
                {result === "tie"
                  ? "Tie! Go again."
                  : role
                    ? result === role
                      ? "You take the round"
                      : "Opponent takes it"
                    : `${result} takes it`}
              </p>
              {role && (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={next}
                  className="rounded-full bg-accent px-6 py-2 font-black text-black"
                >
                  {result !== "tie" && s.scores[result] + 1 >= 3 ? "Finish match" : "Next round"}
                </motion.button>
              )}
            </>
          )}
          {!both && role && (
            <div className="flex justify-center gap-3">
              {RPS.map((r) => {
                const I = RPS_ICON[r.id];
                return (
                  <motion.button
                    key={r.id}
                    whileHover={!mine ? { y: -5 } : undefined}
                    whileTap={!mine ? { scale: 0.88 } : undefined}
                    onClick={() => pick(r.id)}
                    disabled={!!mine}
                    className={`flex w-24 flex-col items-center gap-1 rounded-2xl border px-3 py-4 transition-colors ${
                      mine === r.id ? "border-accent bg-accent/10 text-accent" : "border-white/15 text-white"
                    } disabled:opacity-50`}
                  >
                    <I size={40} weight="duotone" />
                    <span className="text-xs font-bold">{r.label}</span>
                  </motion.button>
                );
              })}
            </div>
          )}
          {!both && mine && <p className="text-sm text-zinc-500">Locked in. Waiting for opponent…</p>}
        </>
      )}
      {finalWin && <Confetti />}
    </div>
  );
}
