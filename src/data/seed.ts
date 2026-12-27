// Dev-only fallback shown when Supabase is NOT configured. Mirrors supabase/seed.sql. Real data comes from published_data.
export const FALLBACK = {
  projects: [
    { slug: "mensbez", title_en: "MENSBEZ", summary_en: "Men's fashion / e-commerce website.", status: "Complete", role: "Founder" },
    { slug: "troll-master", title_en: "TROLL MASTER", summary_en: "Bangla & English meme-style browser puzzle game.", status: "In development (Level 5 completed)" },
    { slug: "tagforgex", title_en: "TagForgeX", summary_en: "Offline Windows label-printing desktop app (C# / .NET 8 / WPF).", status: "Usable; public release in preparation" },
    { slug: "3d-trap-platformer", title_en: "3D Trap Platformer", summary_en: "Browser-based 3D third-person platform/puzzle game.", status: "On Hold" },
    { slug: "movie-website", title_en: "Movie Website", summary_en: "Public website concept.", status: "On Hold" },
  ],
  businesses: [
    { slug: "mensbez-brand", title_en: "MENSBEZ", summary_en: "Men's fashion / clothing.", status: "Running", role: "Founder" },
    { slug: "nloy", title_en: "N!Loy", summary_en: "Men's leather goods — wallets, belts and related products.", status: "Planning", role: "Founder" },
    { slug: "makers-of-mensbez", title_en: "Makers of MENSBEZ", summary_en: "Garment manufacturing.", status: "Planning" },
    { slug: "avelori", title_en: "AVELORI", summary_en: "AI-assisted animation and storytelling. A Little World of Wonder.", status: "Researching" },
  ],
};
