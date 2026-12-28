/**
 * Centralised copy for the IndianProps landing page.
 * Keeping the content separate from presentation makes it straightforward to
 * connect real data (firms, coupons, reviews, complaints) in future versions.
 */

export const siteConfig = {
  name: "IndianProps",
  tagline: "Discover. Compare. Trade Smarter.",
  description:
    "India's independent trading firm discovery and review platform.",
  title: "IndianProps – Discover, Compare & Review Trading Firms in India",
  metaDescription:
    "Discover trading firms, compare funded trader programmes, find discount coupons and explore reviews, complaints and payout experiences on IndianProps.",
} as const;

export const navigation = [
  { label: "Home", href: "/#top" },
  { label: "Explore Firms", feature: "Explore Firms" },
  { label: "Compare", feature: "Compare Programmes" },
  { label: "Coupons & Deals", feature: "Coupons & Deals" },
  { label: "Reviews", feature: "Reviews" },
  { label: "Complaints", feature: "Complaints" },
  { label: "About Us", href: "/#about" },
] as const;

export const hero = {
  headline: "Find the Right Trading Firm for Your Trading Style",
  subheading:
    "Discover trading firms, compare evaluation programmes, find exclusive discount coupons and explore real trader experiences — all in one place.",
  primaryCta: "Explore Trading Firms",
  secondaryCta: "Compare Firms",
  searchPlaceholder: "Search trading firms or evaluation programmes...",
  comparisonRows: [
    "Evaluation fee",
    "Account size",
    "Profit target",
    "Drawdown limit",
    "Payout conditions",
  ],
  comparisonColumns: ["Firm A", "Firm B", "Firm C"],
} as const;

export const features = [
  {
    icon: "Building2",
    title: "Discover Trading Firms",
    description:
      "Explore proprietary trading firms, funded trader programmes and research-based evaluation companies.",
  },
  {
    icon: "Scale",
    title: "Compare Programmes",
    description:
      "Compare account sizes, evaluation fees, profit targets, drawdown limits, trading rules and payout conditions.",
  },
  {
    icon: "Ticket",
    title: "Find Discount Coupons",
    description:
      "Discover available discount codes, promotional deals and special offers from trading firms.",
  },
  {
    icon: "MessageSquareText",
    title: "Read Genuine Reviews",
    description:
      "Explore trader experiences related to evaluation processes, customer support, payouts and account management.",
  },
  {
    icon: "Flag",
    title: "Track Complaints",
    description:
      "Understand reported issues, payout disputes, account termination experiences and company responses.",
  },
  {
    icon: "Wallet",
    title: "Explore Payout Experiences",
    description:
      "See reported payout experiences and distinguish independently verified information from user-submitted reports.",
  },
] as const;

export const whyPoints = [
  "Multiple trading business models under one platform.",
  "Clear comparison of programme rules and fees.",
  "Easy discovery of available coupons.",
  "Independent community reviews.",
  "Visibility into reported complaints and payout experiences.",
  "A focus on transparent information and documented sources.",
] as const;

export const steps = [
  {
    number: "01",
    title: "Discover",
    description: "Explore trading firms and programmes.",
  },
  {
    number: "02",
    title: "Compare",
    description: "Understand fees, rules and conditions.",
  },
  {
    number: "03",
    title: "Research",
    description: "Read reviews and payout experiences.",
  },
  {
    number: "04",
    title: "Decide",
    description: "Make your own informed decision.",
  },
] as const;

export const couponPreviews = [
  {
    category: "Evaluation Fee Offer",
    title: "Programme Discount Example",
    note: "Illustrative layout only — no active code or discount is offered here.",
    badge: "Illustrative demo",
  },
  {
    category: "Promotional Deal",
    title: "Limited-Time Offer Example",
    note: "Illustrative layout only — no active code or discount is offered here.",
    badge: "Illustrative demo",
  },
  {
    category: "Community Deal",
    title: "Special Promotion Example",
    note: "Illustrative layout only — no active code or discount is offered here.",
    badge: "Illustrative demo",
  },
] as const;

export const reviewPreviews = [
  {
    label: "Evaluation Experience",
    badge: "Illustrative example",
    body: "A structured place for community feedback on evaluation rules, support responsiveness and account management — shown here as a layout preview only.",
  },
  {
    label: "Payout Experience",
    badge: "Illustrative example",
    body: "A place to distinguish independently verified information from user-submitted payout reports. No real payout claims are shown in this preview.",
  },
  {
    label: "Complaint & Response",
    badge: "Illustrative example",
    body: "A place to review reported issues alongside documented company responses, with sources clearly attributed in future versions.",
  },
] as const;

export const aboutParagraphs = [
  "IndianProps is an independent platform designed to bring greater transparency to the trading evaluation and proprietary trading industry.",
  "We help traders discover trading firms, compare evaluation programmes, find available discounts and explore community experiences.",
  "Our mission is to make trading firm research simpler, more transparent and accessible to everyone.",
  "We believe traders should have access to clear programme information, authentic experiences and transparent company policies before deciding to participate.",
] as const;

export const cta = {
  headline: "Your Trading Research Starts Here.",
  description:
    "Discover trading firms, compare programmes and explore what other traders are experiencing.",
  button: "Explore IndianProps",
} as const;

export const footerLinks = {
  platform: [
    { label: "About Us", href: "/#about" },
    { label: "Explore Firms", feature: "Explore Firms" },
    { label: "Compare", feature: "Compare Programmes" },
    { label: "Coupons & Deals", feature: "Coupons & Deals" },
    { label: "Reviews", feature: "Reviews" },
    { label: "Complaints", feature: "Complaints" },
    { label: "Contact Us", feature: "Contact Us" },
  ],
  legal: [
    { label: "Terms & Conditions", feature: "Terms & Conditions" },
    { label: "Privacy Policy", feature: "Privacy Policy" },
    { label: "Risk Disclosure", href: "/risk-disclosure" },
    { label: "Affiliate Disclosure", feature: "Affiliate Disclosure" },
  ],
} as const;

export const riskDisclosure =
  "Trading Risk Disclosure: IndianProps is an independent information, comparison and review platform. We do not operate trading programmes, provide trading capital, execute trades or guarantee profits or payouts. Trading evaluation programmes may involve simulated environments, conditional rewards, research stipends or other arrangements that differ from traditional proprietary trading. Users may lose evaluation fees, subscriptions and other amounts paid to third-party providers. Before participating, users should independently review the provider's identity, programme rules, payment policies, refund conditions and applicable laws. Any decision to purchase or participate in a third-party programme is entirely the user's own responsibility and at their own risk. IndianProps does not provide investment, financial or legal advice and does not guarantee the legitimacy, financial stability or future conduct of listed companies.";
