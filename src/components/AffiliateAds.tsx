"use client";


export function EbayWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-sans text-xl font-bold tracking-tight ${className}`} aria-label="eBay">
      <span className="text-[#e53238]">e</span>
      <span className="text-[#0064d2]">b</span>
      <span className="text-[#f5af02]">a</span>
      <span className="text-[#86b817]">y</span>
    </span>
  );
}

// No ad zone after the content since 2 January 2027 (owner: "why is the tcgplayer ad still at the bottom for some pages"): every page
// has the strip under its own title (TitleAds), or is on the no-ad list in tests/phone-tcg-ads.test.ts.
