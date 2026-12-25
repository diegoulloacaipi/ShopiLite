export const palettes = {
  Bosque: {
    primaryColor: "#185b48",
    sidebarColor: "#152b26",
    accentColor: "#b8e6cf",
  },
  Océano: {
    primaryColor: "#1555a1",
    sidebarColor: "#112743",
    accentColor: "#a9e3ff",
  },
  Ciruela: {
    primaryColor: "#77336e",
    sidebarColor: "#321e38",
    accentColor: "#ffcce4",
  },
  Terracota: {
    primaryColor: "#96391d",
    sidebarColor: "#37241f",
    accentColor: "#ffd4a6",
  },
};
export function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff";
}
