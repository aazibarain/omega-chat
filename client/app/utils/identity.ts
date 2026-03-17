export function getRandomIdentity() {
  const cities = [
    "Amsterdam",
    "Barcelona",
    "Cairo",
    "Dubai",
    "Edinburgh",
    "Florence",
    "Geneva",
    "Havana",
    "Istanbul",
    "Jakarta",
    "Kyoto",
    "Lisbon",
    "Madrid",
    "Nairobi",
    "Oslo",
    "Prague",
    "Quebec",
    "Rome",
    "Seoul",
    "Tokyo",
    "Vienna",
    "Warsaw",
    "Xian",
    "Yokohama",
    "Zurich",
  ];

  const name = cities[Math.floor(Math.random() * cities.length)];
  const seed = `${name}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const avatar = `https://api.dicebear.com/6.x/bottts/svg?seed=${encodeURIComponent(seed)}`;

  return { name, avatar };
}
