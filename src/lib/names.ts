const ADJECTIVES = ["Neon","Quiet","Cosmic","Sneaky","Electric","Velvet","Turbo","Mellow","Rogue","Lunar","Pixel","Hyper","Midnight","Fuzzy","Atomic","Spicy","Glitchy","Solar","Frosty","Wild"];
const ANIMALS = ["Pigeon","Falcon","Otter","Panda","Gecko","Lynx","Walrus","Badger","Raven","Koala","Moth","Narwhal","Ferret","Heron","Tiger","Llama","Fox","Octopus","Yak","Mantis"];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function randomGhostName() {
  return `${pick(ADJECTIVES)} ${pick(ANIMALS)}`;
}
