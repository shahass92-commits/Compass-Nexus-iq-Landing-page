/**
 * The one place to change what the page offers. Edit names and text freely:
 * the navigation, the service scenes and the footer are made from this list,
 * in this order.
 *
 * `picture` is the object the dots draw for a service; `card` is another shot of
 * it for the glass card in the hero. The objects are modelled and photographed
 * in bake/ (see the README).
 */
export interface Item {
  name: string;
  text: string;
}

export interface Service {
  /** Section anchor. */
  id: string;
  name: string;
  /** Short form for the switcher under the glass. */
  short: string;
  /** Heading of the scene, cut where its lines should break. */
  title: string[];
  lead: string;
  items: Item[];
  picture: string;
  card?: string;
  /** Colour of the light behind the glass. */
  tint: string;
}

export const services: Service[] = [
  {
    id: "ai-agents",
    name: "AI Agents & Automation",
    short: "AI agents",
    title: ["Custom AI Agents", "& Agentic", "Engineering"],
    lead: "Software that takes a goal, works out the steps and carries them through, inside the tools your team already uses.",
    picture: "agent",
    card: "agent-card",
    tint: "#5aa2ff",
    items: [
      {
        name: "Custom AI Agents",
        text: "One agent built around one job, with your data, your rules and a clear point where a person signs off.",
      },
      {
        name: "Autonomous Agents",
        text: "Agents that keep watch, decide when to act and log what they did, without waiting for a prompt.",
      },
      {
        name: "Multi-Agent Systems",
        text: "A planner, a researcher, a builder and a reviewer passing work between them and checking each other.",
      },
      {
        name: "Intelligent Workflow Automation",
        text: "Whole processes, from the incoming request to the finished record, running end to end.",
      },
    ],
  },
  {
    id: "saas",
    name: "SaaS & Product Engineering",
    short: "SaaS",
    title: ["SaaS & Product", "Engineering"],
    lead: "Products people log in to every day: one core, with every module built around it.",
    picture: "desk",
    tint: "#6f9bff",
    items: [
      { name: "Custom SaaS Platforms", text: "Multi-tenant products, from first release to scale." },
      { name: "Enterprise Software", text: "Built around how your organisation already works." },
      { name: "ERP", text: "Finance, stock, people and operations on one record." },
      { name: "CRM", text: "Every customer conversation, in order and in one place." },
      { name: "Subscription-based Products", text: "Plans, billing, trials and renewals, built in." },
    ],
  },
  {
    id: "mobile",
    name: "Mobile App Development",
    short: "Mobile",
    title: ["Mobile App", "Development"],
    lead: "Apps that feel at home on the phone they run on, and keep working when the signal does not.",
    picture: "phone",
    tint: "#a07bff",
    items: [
      { name: "Native iOS", text: "Swift and SwiftUI, for iPhone and iPad." },
      { name: "Android", text: "Kotlin and Jetpack Compose, across screen sizes." },
      { name: "Cross-platform Apps", text: "One codebase where that is the better trade." },
      { name: "Enterprise Mobility", text: "Field, fleet and staff apps with managed access." },
    ],
  },
  {
    id: "immersive",
    name: "3D & Immersive Technologies",
    short: "3D",
    title: ["3D & Immersive", "Technologies"],
    lead: "Real things, rebuilt as models you can open, turn and test.",
    picture: "headset",
    tint: "#ff9d63",
    items: [
      { name: "3D Modelling", text: "Clean geometry, ready for screen or production." },
      { name: "Photorealistic Rendering", text: "Light and materials that hold up close." },
      { name: "Digital Twins", text: "A live model that mirrors the real asset." },
      { name: "AR/VR", text: "Walk around it before it exists." },
      { name: "Cinematic Visualisation", text: "The film of the thing, before the thing." },
    ],
  },
  {
    id: "web",
    name: "Web & Digital Experiences",
    short: "Web",
    title: ["Web & Digital", "Experiences"],
    lead: "Sites and web apps people remember, like the one you are scrolling.",
    picture: "globe",
    tint: "#4b9bff",
    items: [
      { name: "Premium Websites", text: "" },
      { name: "Web Applications", text: "" },
      { name: "Interactive Landing Pages", text: "" },
      { name: "WebGL", text: "" },
      { name: "Three.js", text: "" },
    ],
  },
  {
    id: "design",
    name: "Design & Creative Intelligence",
    short: "Design",
    title: ["Design & Creative", "Intelligence"],
    lead: "How it looks, how it moves and how it explains itself.",
    picture: "bloom",
    tint: "#ff7fae",
    items: [
      { name: "UI/UX Design", text: "" },
      { name: "Brand Identity", text: "" },
      { name: "Motion Graphics", text: "" },
      { name: "Generative Design", text: "" },
      { name: "Design Systems", text: "" },
    ],
  },
  {
    id: "data",
    name: "Data & AI Intelligence",
    short: "Data",
    title: ["Data & AI", "Intelligence"],
    lead: "Your own data, turned into answers your team can act on.",
    picture: "chart",
    tint: "#ff8c9b",
    items: [
      { name: "Predictive Analytics", text: "" },
      { name: "AI-powered Dashboards", text: "" },
      { name: "Machine Learning", text: "" },
      { name: "RAG Systems", text: "" },
      { name: "Business Intelligence", text: "" },
    ],
  },
  {
    id: "cloud",
    name: "Cloud & System Integration",
    short: "Cloud",
    title: ["Cloud & System", "Integration"],
    lead: "The ground everything else stands on, connected and guarded.",
    picture: "cloud",
    tint: "#79c1ff",
    items: [
      { name: "Cloud Infrastructure", text: "" },
      { name: "API Development", text: "" },
      { name: "DevOps", text: "" },
      { name: "Custom Plugins", text: "" },
      { name: "MCP Servers", text: "" },
      { name: "Cybersecurity", text: "" },
    ],
  },
];

/**
 * The second section. Each group is read as one thought; each string is a line,
 * and the lines drift past one another as the page moves.
 */
export const letters: string[][] = [
  ["It starts with a question", "nobody has had time to answer."],
  ["A form filled in twice.", "A report that waits for Monday.", "An idea still on paper."],
  ["We give it intelligence,", "so the work can think ahead."],
  ["We give it design,", "so people know what to do."],
  ["We give it engineering,", "so it holds when it counts."],
  ["You bring the destination.", "We build the way there."],
];

/**
 * What the company does beyond software, in the order the company names it.
 * `state` says how far each one is, so a plan is never read as a finished thing.
 */
export interface Field {
  id: string;
  name: string;
  state: string;
  text: string;
  /** File in public/assets/home/fields/. */
  picture: string;
  tint: string;
  link?: { text: string; href: string };
}
export const fields: Field[] = [
  {
    id: "mobility",
    name: "Mobility",
    state: "On the road",
    text: "Employee shifts, airport runs and seaport crew transfers across the Technopark corridor, with electric vehicles in the fleet.",
    picture: "route",
    tint: "#5aa2ff",
    link: { text: "See Travel & Mobility", href: "mobility/" },
  },
  {
    id: "power",
    name: "Power",
    state: "Planned",
    text: "Solar, storage and EV charging as one system, from the panel to the plug, at home and at the station.",
    picture: "solar",
    tint: "#ffb648",
  },
  {
    id: "logistics",
    name: "Logistics",
    state: "Concept",
    text: "An electric mini van that carries its own drone, with every turn of the route tracked.",
    picture: "van",
    tint: "#79c1ff",
  },
  {
    id: "vehicles",
    name: "Future iQ Vehicle Production Research",
    state: "Research",
    text: "The iQ i24 series in two sizes, four seats and seven, designed around a battery of blocks that can be changed one by one.",
    picture: "platform",
    tint: "#a07bff",
  },
];

/** Example agents, and the features of Claude each would be built from. */
export interface Job {
  id: string;
  name: string;
  short: string;
  goal: string;
  parts: { feature: string; use: string }[];
}
export const jobs: Job[] = [
  {
    id: "support",
    name: "Customer support",
    short: "Support",
    goal: "Answer every customer message, and hand the hard ones to a person.",
    parts: [
      { feature: "Agent Skills", use: "Your tone, your return rules and your templates, written once and opened when a message needs them." },
      { feature: "MCP", use: "Looks up the order in your shop and your CRM, through connections you control." },
      { feature: "Memory", use: "Knows what was promised to this customer last time." },
      { feature: "Structured outputs", use: "Files the ticket in the exact fields your helpdesk expects." },
      { feature: "Tool approvals", use: "A refund waits until someone on your team approves it." },
    ],
  },
  {
    id: "accounts",
    name: "Accounts",
    short: "Accounts",
    goal: "Match each invoice to its order and point out what does not add up.",
    parts: [
      { feature: "PDF reading", use: "Reads the invoice as it arrived, tables and stamps included." },
      { feature: "Tool use", use: "Opens the matching order in your ERP and compares the two." },
      { feature: "Code execution", use: "Does the sums in code, so the totals are calculated and not guessed." },
      { feature: "Scheduled runs", use: "Works through the pile every night, ready for the morning." },
      { feature: "Tool approvals", use: "Nothing is paid before your accountant says so." },
    ],
  },
  {
    id: "research",
    name: "Market research",
    short: "Research",
    goal: "Follow your market all week and brief the team on Monday.",
    parts: [
      { feature: "Multi-agent", use: "One agent follows each competitor, and a lead agent merges what they find." },
      { feature: "Web search", use: "Reads current pages and keeps the source beside every claim." },
      { feature: "Memory", use: "Reports what changed since last week and skips what you already know." },
      { feature: "Outcomes", use: "Checks the brief against your own checklist, and rewrites it until it passes." },
      { feature: "Tool approvals", use: "The brief reaches one person first, then the team." },
    ],
  },
];

export const site = {
  name: "Compass Nexus iQ",
  title: "Compass Nexus iQ | AI & Digital Engineering",
  description:
    "Engineering the next dimension of intelligence. From autonomous AI agents to immersive digital experiences, we design, build and deploy intelligent technology.",
  email: "navigate@compassnai.com",
  place: "Technopark, Thiruvananthapuram, Kerala",
  /** Year in the footer: the site opens on 1 January 2027. */
  year: 2027,
  /** The page that takes an agent apart. It stands beside this one, in agent-engineering/. */
  agents: { name: "Agent engineering", href: "agent-engineering/" },
  /** The travel page, which was the home page before this one. */
  travel: { name: "Travel & Mobility", href: "mobility/" },
  beyond: { name: "Mobility, Power & Logistics", href: "#beyond" },
  privacy: { name: "Privacy", href: "privacy/" },
};
