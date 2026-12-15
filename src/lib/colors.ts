export const habitColors: Record<string, string> = {
  indigo: "#6366f1", green: "#22a06b", amber: "#d9962b", rose: "#e5557a", sky: "#2b9bd6", violet: "#9b6bea",
};
export const colorOf = (key: string) => habitColors[key] ?? habitColors.indigo;
