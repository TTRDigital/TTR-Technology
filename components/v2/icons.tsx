/*
 * The redesign's own icon set: one line style (24 px grid, 1.6 px stroke) for every card, so
 * icons from different sources (icon fonts, clip-art images, decorative shapes) look alike.
 * An icon is picked from the card's title by keyword; `fallback` when nothing matches.
 */

const P: Record<string, string[]> = {
  shield: ["M12 3l7 3v5.5c0 4.3-2.9 8.2-7 9.5-4.1-1.3-7-5.2-7-9.5V6l7-3z"],
  shieldCheck: ["M12 3l7 3v5.5c0 4.3-2.9 8.2-7 9.5-4.1-1.3-7-5.2-7-9.5V6l7-3z", "M9 12l2.2 2.2L15.2 10"],
  lock: ["M7.5 11V8a4.5 4.5 0 0 1 9 0v3", "M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z", "M12 15v2"],
  cloud: ["M7 18.5a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 10a4.25 4.25 0 0 1 .5 8.5H7z"],
  cloudUp: ["M7 18.5a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 10a4.25 4.25 0 0 1 .5 8.5", "M12 20v-7", "M9.2 15.4L12 12.6l2.8 2.8"],
  server: ["M5 4h14a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M5 14h14a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z", "M7.5 7h.01", "M7.5 17h.01", "M11 7h5", "M11 17h5"],
  network: ["M10 3h4v4h-4z", "M3 17h4v4H3z", "M17 17h4v4h-4z", "M10 17h4v4h-4z", "M12 7v10", "M5 17v-3h14v3"],
  mail: ["M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z", "M3.5 7.5l8.5 6 8.5-6"],
  headset: ["M4 14v-2a8 8 0 0 1 16 0v2", "M4 14h2.5a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-.5.5H5a1 1 0 0 1-1-1v-4z", "M20 14h-2.5a.5.5 0 0 0-.5.5v4a.5.5 0 0 0 .5.5H19a1 1 0 0 0 1-1v-4z", "M19 19v.5a2.5 2.5 0 0 1-2.5 2.5H13"],
  users: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M2.5 20a6.5 6.5 0 0 1 13 0", "M16 4.3a3.5 3.5 0 0 1 0 6.4", "M18 13.6a6.5 6.5 0 0 1 3.5 6.4"],
  chart: ["M4 4v16h16", "M8 16v-4", "M12 16V8", "M16 16v-6"],
  trend: ["M3 17l6-6 4 4 8-8", "M15 7h6v6"],
  globe: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"],
  eye: ["M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  eyeOff: ["M3 3l18 18", "M10.6 5.1c.5-.1.9-.1 1.4-.1 6.4 0 10 7 10 7a17 17 0 0 1-3 3.9", "M6.4 6.5C3.6 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.2-1", "M9.9 9.9a3 3 0 0 0 4.2 4.2"],
  target: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z", "M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"],
  award: ["M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", "M8.6 14l-1.4 7.5L12 18.8l4.8 2.7-1.4-7.5"],
  alert: ["M12 4l9 16H3l9-16z", "M12 10v4.5", "M12 17.3h.01"],
  key: ["M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M10.8 12.2L20 3", "M16.5 6.5l3 3", "M13.5 9.5l2 2"],
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M20.5 20.5L16 16"],
  clock: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7.5V12l3 2"],
  fileCheck: ["M14 3H6.5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V7.5L14 3z", "M14 3v4.5h4.5", "M9 14.5l2 2 4-4.2"],
  file: ["M14 3H6.5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V7.5L14 3z", "M14 3v4.5h4.5", "M9 12.5h6", "M9 16h6"],
  cpu: ["M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", "M10 10h4v4h-4z", "M9 3v3", "M15 3v3", "M9 18v3", "M15 18v3", "M3 9h3", "M3 15h3", "M18 9h3", "M18 15h3"],
  database: ["M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"],
  refresh: ["M20 11A8 8 0 0 0 5.6 6.8L4 8.5", "M4 4v4.5h4.5", "M4 13a8 8 0 0 0 14.4 4.2L20 15.5", "M20 20v-4.5h-4.5"],
  wifi: ["M2.5 9a15 15 0 0 1 19 0", "M5.5 12.6a10.5 10.5 0 0 1 13 0", "M8.6 16.1a6 6 0 0 1 6.8 0", "M12 19.5h.01"],
  building: ["M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17", "M15 9h3a1 1 0 0 1 1 1v11", "M3 21h18", "M9 7h2", "M9 11h2", "M9 15h2"],
  pin: ["M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z", "M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"],
  dollar: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M14.6 9.3c-.4-.9-1.4-1.5-2.6-1.5-1.5 0-2.6.8-2.6 2.1 0 3 5.4 1.3 5.4 4.3 0 1.3-1.2 2.1-2.8 2.1-1.3 0-2.4-.6-2.8-1.6", "M12 6v1.8", "M12 16.3V18"],
  graduation: ["M2 9.5l10-5 10 5-10 5-10-5z", "M6 11.7v4.3c0 1.1 2.7 2.5 6 2.5s6-1.4 6-2.5v-4.3", "M22 9.5v5.5"],
  briefcase: ["M4 8h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z", "M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2", "M3 13h18"],
  sliders: ["M4 6h8", "M16 6h4", "M4 12h2", "M10 12h10", "M4 18h10", "M18 18h2", "M14 4v4", "M8 10v4", "M16 16v4"],
  layers: ["M12 3l9 4.5-9 4.5-9-4.5L12 3z", "M3 12l9 4.5 9-4.5", "M3 16.5L12 21l9-4.5"],
  zap: ["M13 2.5L4.5 14H11l-1 7.5L18.5 10H12l1-7.5z"],
  monitor: ["M4 4.5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z", "M8 20.5h8", "M12 16v4.5"],
  phone: ["M8 2.5h8a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1z", "M11 18h2"],
  check: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M8.2 12.3l2.6 2.6 5-5.3"],
  pulse: ["M3 12h4l2.5-6 5 12 2.5-6h4"],
  scale: ["M12 4v16", "M7 20h10", "M4.5 7h15", "M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z", "M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z"],
  home: ["M3.5 11.5L12 4l8.5 7.5", "M6 10v10h12V10", "M10 20v-5.5h4V20"],
  landmark: ["M3 9l9-5 9 5", "M5 9.5V17", "M9.5 9.5V17", "M14.5 9.5V17", "M19 9.5V17", "M3 20h18", "M4 17h16"],
  factory: ["M3 21V10l6 4v-4l6 4V5h4a1 1 0 0 1 1 1v15", "M3 21h18", "M8 17h2", "M13 17h2"],
  heart: ["M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"],
  download: ["M12 4v11", "M7.5 11L12 15.5 16.5 11", "M5 20h14"],
  flame: ["M12 3c1 3.6 5.2 5.4 5.2 10a5.2 5.2 0 0 1-10.4 0c0-2 .9-3.4 2-4.6.3 1.7 1 2.4 1.6 2.7C10.1 8.6 10.7 5.6 12 3z"],
  filter: ["M4 5h16l-6.2 7.8V18l-3.6 2v-7.2L4 5z"],
  bug: ["M9 8.5a3 3 0 0 1 6 0", "M8 9.5h8a1 1 0 0 1 1 1V15a5 5 0 0 1-10 0v-4.5a1 1 0 0 1 1-1z", "M12 13v7", "M3.5 13H7", "M17 13h3.5", "M4.5 7l2.8 2.8", "M19.5 7l-2.8 2.8", "M4.5 20l3-2.5", "M19.5 20l-3-2.5"],
  handshake: ["M3 8.5l4-1.5 4 2 2-1 4 1 4-1", "M3 8.5v7l3 1", "M21 8v7.5l-3 1", "M6 16.5l3.5 3a1.6 1.6 0 0 0 2.3-.2l.4-.5 1 .8a1.6 1.6 0 0 0 2.4-.4l.4-.7.7.3a1.6 1.6 0 0 0 2-1", "M11 9l-2.5 3a1.5 1.5 0 0 0 2.3 1.9L13 12l5 4.5"],
  compass: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M15.5 8.5l-2 5-5 2 2-5 5-2z"],
  tool: ["M14.5 6.5a4 4 0 0 0-5.3 5.3L3.5 17.5l3 3 5.7-5.7a4 4 0 0 0 5.3-5.3l-2.7 2.7-2.3-.7-.7-2.3 2.7-2.7z"],
  scan: ["M4 8V5a1 1 0 0 1 1-1h3", "M16 4h3a1 1 0 0 1 1 1v3", "M20 16v3a1 1 0 0 1-1 1h-3", "M8 20H5a1 1 0 0 1-1-1v-3", "M4 12h16"],
};

/** Keyword -> icon, most specific first. */
const RULES: [RegExp, keyof typeof P][] = [
  [/phish/i, "alert"],
  [/field (engineer|service|tech)/i, "tool"],
  [/ransom|malware|virus/i, "bug"],
  [/email|e-mail|mail|office 365|inbox/i, "mail"],
  [/dark web/i, "eyeOff"],
  [/firewall/i, "flame"],
  [/filter/i, "filter"],
  [/penetration|pen test|assessment|audit|vulnerab|scan/i, "scan"],
  [/insurance/i, "fileCheck"],
  [/financial|cost|budget|pric|saving|afford|predictable/i, "dollar"],
  [/complian|legal|law|regulat|govern|framework|polic/i, "scale"],
  [/training|awareness|educat|learn/i, "graduation"],
  [/workforce|staff|team|expert|people|professional|personal|talent/i, "users"],
  [/mission|goal|objective/i, "target"],
  [/identif|threat|attack|breach|risk/i, "search"],
  [/vision|visib|monitor|watch|detect|observ/i, "eye"],
  [/quality|certif|iso|award|excellen|accredit/i, "award"],
  [/help ?desk|support|customer|service desk|call|24\s?[/x]\s?7/i, "headset"],
  [/backup|restore|recover|continuity|disaster/i, "refresh"],
  [/cloud/i, "cloud"],
  [/data ?cent|server|infrastructure|hosting|hardware/i, "server"],
  [/network|sase|connect|wan|vpn|noc/i, "network"],
  [/mfa|authent|identity|access|password|credential/i, "key"],
  [/mdm|mobile|device|endpoint/i, "phone"],
  [/soc|siem|xdr|mdr|edr|response|incident|forensic/i, "shieldCheck"],
  [/cyber ?secur/i, "shield"],
  [/consult|strategy|advis|plan|roadmap/i, "compass"],
  [/location|on-?site|office|local|remote|multiple/i, "pin"],
  [/project|custom|implement|execution/i, "tool"],
  [/report|document|datasheet|whitepaper|log/i, "file"],
  [/health|medical|patient|hipaa/i, "pulse"],
  [/real estate|property/i, "home"],
  [/manufactur|industr/i, "factory"],
  [/government|public|state|federal/i, "landmark"],
  [/non-?profit|association|communit/i, "heart"],
  [/partner|trust|relationship/i, "handshake"],
  [/performance|efficien|productiv|growth|scal|improv|optimi|amplif/i, "trend"],
  [/analy|insight|metric|intelligence/i, "chart"],
  [/automat|fast|speed|rapid|quick|flexib/i, "zap"],
  [/time|sla|always|uptime|reliab/i, "clock"],
  [/global|world|international/i, "globe"],
  [/secur|protect|safe|defen|peace|ease/i, "shield"],
  [/managed it|it service/i, "monitor"],
  [/manage|admin|control|operat/i, "sliders"],
  [/business|enterprise|company|people/i, "briefcase"],
  [/data|infrastructure/i, "database"],
  [/solution/i, "layers"],
];

export type IconName = keyof typeof P;

export function iconFor(title: string | undefined, fallback: IconName = "check"): IconName {
  const t = (title ?? "").replace(/<[^>]+>/g, " ");
  for (const [re, name] of RULES) if (re.test(t)) return name;
  return fallback;
}

export function LineIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      style={{ fill: "none" }}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {(P[name] ?? P.check).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** An icon chip for a card, chosen from its title. */
export function TitleIcon({ title, fallback }: { title?: string; fallback?: IconName }) {
  return (
    <span className="v2-ico">
      <LineIcon name={iconFor(title, fallback)} />
    </span>
  );
}
