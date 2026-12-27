// Central translation dictionary for ALL public UI text. Add keys here only; never hardcode text in components.
export type Lang = "en" | "bn";
const en = {
  brand: "Niloy Dewan", skip: "Skip to content",
  nav: { home: "Home", projects: "Projects", businesses: "Businesses", contact: "Contact", main: "Main navigation", open: "Open menu", close: "Close menu" },
  ctl: { lang: "বাংলা", langLabel: "Switch to Bangla", themeDark: "Switch to light theme", themeLight: "Switch to dark theme" },
  identities: ["Developer", "Entrepreneur", "Creator", "Business Strategist"],
  hero: { eyebrow: "Personal portfolio", headline: "Building software, brands and businesses.", intro: "I'm a developer, entrepreneur, creator and business strategist based in Savar, Dhaka, Bangladesh.", cta1: "View projects", cta2: "Get in touch", location: "Savar, Dhaka, Bangladesh" },
  sections: { projects: "Websites & Applications", projectsSub: "Software, websites and games I'm building.", businesses: "Businesses & Brands", businessesSub: "Ventures and brands I'm running or developing.", viewAll: "View all", contact: "Let's talk", contactSub: "Have a question, an idea or a project in mind? Send a message." },
  empty: { title: "Nothing published yet", projects: "Projects will appear here once they are published.", businesses: "Businesses and brands will appear here once they are published." },
  state: { loading: "Loading…", error: "Content could not be loaded. Please try again later.", notFound: "Page not found.", home: "Back to home", dev: "Backend not configured — showing local demo data, not published content." },
  card: { role: "Role", status: "Status", type: "Type" },
  contact: { name: "Name", email: "Email", subject: "Subject", message: "Message", namePh: "Your name", emailPh: "you@example.com", subjectPh: "What is this about?", messagePh: "Write your message…", send: "Send message", sending: "Sending…", success: "Thank you! Your message has been sent.", another: "Send another message", error: "Your message could not be sent. Please try again later.", notConfigured: "The contact form is not available right now.", req: "This field is required.", badEmail: "Please enter a valid email address.", tooLong: "This is too long." },
  footer: { rights: "All rights reserved.", built: "Designed & built by Niloy Dewan" },
  title: { home: "Home", projects: "Websites & Applications", businesses: "Businesses & Brands", contact: "Contact" },
  meta: "Developer, entrepreneur, creator and business strategist from Savar, Dhaka, Bangladesh.",
  status: { "complete": "Complete", "running": "Running", "planning": "Planning", "researching": "Researching", "on hold": "On hold",
    "level 5 completed; next level in development": "Level 5 completed; next level in development",
    "usable by owner; public release preparation ongoing": "Usable by owner; public release in preparation" },
  type: { "website": "Website", "game": "Game", "desktop application": "Desktop application" },
  roles: { "founder": "Founder" },
};
const bn: typeof en = {
  brand: "Niloy Dewan", skip: "মূল অংশে যান",
  nav: { home: "হোম", projects: "প্রজেক্ট", businesses: "ব্যবসা", contact: "যোগাযোগ", main: "প্রধান নেভিগেশন", open: "মেনু খুলুন", close: "মেনু বন্ধ করুন" },
  ctl: { lang: "English", langLabel: "ইংরেজিতে পরিবর্তন করুন", themeDark: "লাইট থিমে যান", themeLight: "ডার্ক থিমে যান" },
  identities: ["ডেভেলপার", "উদ্যোক্তা", "ক্রিয়েটর", "ব্যবসায়িক কৌশলবিদ"],
  hero: { eyebrow: "ব্যক্তিগত পোর্টফোলিও", headline: "সফটওয়্যার, ব্র্যান্ড ও ব্যবসা গড়ে তুলছি।", intro: "আমি বাংলাদেশের সাভার, ঢাকা-ভিত্তিক একজন ডেভেলপার, উদ্যোক্তা, ক্রিয়েটর ও ব্যবসায়িক কৌশলবিদ।", cta1: "প্রজেক্ট দেখুন", cta2: "যোগাযোগ করুন", location: "সাভার, ঢাকা, বাংলাদেশ" },
  sections: { projects: "ওয়েবসাইট ও অ্যাপ্লিকেশন", projectsSub: "আমি যেসব সফটওয়্যার, ওয়েবসাইট ও গেম তৈরি করছি।", businesses: "ব্যবসা ও ব্র্যান্ড", businessesSub: "আমি যেসব ব্যবসা ও ব্র্যান্ড চালাচ্ছি বা গড়ে তুলছি।", viewAll: "সব দেখুন", contact: "কথা বলি", contactSub: "কোনো প্রশ্ন, আইডিয়া বা প্রজেক্ট থাকলে বার্তা পাঠান।" },
  empty: { title: "এখনো কিছু প্রকাশিত হয়নি", projects: "প্রজেক্ট প্রকাশিত হলে এখানে দেখা যাবে।", businesses: "ব্যবসা ও ব্র্যান্ড প্রকাশিত হলে এখানে দেখা যাবে।" },
  state: { loading: "লোড হচ্ছে…", error: "কনটেন্ট লোড করা যায়নি। পরে আবার চেষ্টা করুন।", notFound: "পেজটি পাওয়া যায়নি।", home: "হোমে ফিরুন", dev: "ব্যাকএন্ড কনফিগার করা নেই — প্রকাশিত ডেটা নয়, স্থানীয় ডেভেলপমেন্ট ডেমো দেখানো হচ্ছে।" },
  card: { role: "ভূমিকা", status: "অবস্থা", type: "ধরন" },
  contact: { name: "নাম", email: "ইমেইল", subject: "বিষয়", message: "বার্তা", namePh: "আপনার নাম", emailPh: "you@example.com", subjectPh: "কী বিষয়ে লিখছেন?", messagePh: "আপনার বার্তা লিখুন…", send: "বার্তা পাঠান", sending: "পাঠানো হচ্ছে…", success: "ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে।", another: "আরেকটি বার্তা পাঠান", error: "বার্তা পাঠানো যায়নি। পরে আবার চেষ্টা করুন।", notConfigured: "যোগাযোগ ফর্ম এখন উপলব্ধ নয়।", req: "এই ঘরটি পূরণ করা আবশ্যক।", badEmail: "সঠিক ইমেইল ঠিকানা দিন।", tooLong: "লেখাটি অনেক বড় হয়ে গেছে।" },
  footer: { rights: "সর্বস্বত্ব সংরক্ষিত।", built: "ডিজাইন ও তৈরি: Niloy Dewan" },
  title: { home: "হোম", projects: "ওয়েবসাইট ও অ্যাপ্লিকেশন", businesses: "ব্যবসা ও ব্র্যান্ড", contact: "যোগাযোগ" },
  meta: "বাংলাদেশের সাভার, ঢাকা-ভিত্তিক ডেভেলপার, উদ্যোক্তা, ক্রিয়েটর ও ব্যবসায়িক কৌশলবিদ।",
  status: { "complete": "সম্পন্ন", "running": "চলমান", "planning": "পরিকল্পনা", "researching": "গবেষণা চলছে", "on hold": "স্থগিত",
    "level 5 completed; next level in development": "লেভেল ৫ সম্পন্ন; পরের লেভেল তৈরি হচ্ছে",
    "usable by owner; public release preparation ongoing": "মালিকের নিজের ব্যবহারের উপযোগী; পাবলিক রিলিজের প্রস্তুতি চলছে" },
  type: { "website": "ওয়েবসাইট", "game": "গেম", "desktop application": "ডেস্কটপ অ্যাপ্লিকেশন" },
  roles: { "founder": "প্রতিষ্ঠাতা" },
};
export const dict = { en, bn };
/** Translate a known free-text DB value (status/type/role); unknown values pass through unchanged. */
export const tr = (m: Record<string, string>, v?: string) => (v ? m[v.trim().toLowerCase()] ?? v : "");
