// The app's tabs, defined once for the phone tab bar and the web one.
export const accent = "#18d7e8";
export const accentTint = "#0b3a4c";

export const tabs = [
  { name: "home", title: "Today", sf: { default: "sun.max", selected: "sun.max.fill" }, md: "light_mode", web: "light_mode" },
  {
    name: "projects",
    title: "Projects",
    sf: { default: "square.stack.3d.up", selected: "square.stack.3d.up.fill" },
    md: "layers",
    web: "layers",
  },
  {
    name: "account",
    title: "Account",
    sf: { default: "person.crop.circle", selected: "person.crop.circle.fill" },
    md: "account_circle",
    web: "account_circle",
  },
] as const;
