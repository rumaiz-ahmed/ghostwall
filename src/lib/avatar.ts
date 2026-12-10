export const AVATARS = ["👻","🦊","🐙","🦄","🐸","🤖","👽","🐼","🦉","🐲","🌵","🍕","🔥","🧠","🐧","🦖","🐢","🦋","🍄","🌙","⚡","🎧","🧃","🛸"];

const COLORS = ["#39ff88","#a78bfa","#f472b6","#38bdf8","#fbbf24","#fb7185","#34d399","#c084fc"];

export function colorFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}
