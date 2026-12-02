/**
 * Article cover images come from the Unsplash CDN instead of uploads.
 * Each category has a small curated pool of on-topic photos (customer service,
 * loyalty, data, strategy). A new article gets one picked from its category,
 * and the admin can shuffle to the next one in the pool.
 */

const unsplash = (photoId: string) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=1600&q=80`;

const loyalty = [
  "1556740772-1a741367b93e", // card at checkout
  "1556745753-b2904692b3cd", // smiling barista serving a customer
  "1591030434469-3d78c7b17820", // member card in hand
  "1758691737246-95bf8f09a997", // two colleagues talking at a desk
];
const crm = [
  "1553775282-20af80779df7", // headset by laptop
  "1626863905121-3b0c0ed7b94c", // support team with headsets
  "1560264280-88b68371db39", // open-plan service office
  "1758873272222-ccd8c4296864", // agent on a call
];
const data = [
  "1551288049-bebda4e38f71", // analytics on laptop
  "1460925895917-afdab827c52f", // statistics on a laptop
  "1526628953301-3e589a6a8b74", // reporting dashboard
  "1504868584819-f8e8b4b6d7e3", // charts on notebook
];
const strategy = [
  "1517048676732-d65bc937f952", // team around a table
  "1542744173-8e7e53415bb0", // presentation to a team
  "1557804506-669a67965ba0", // whiteboard session
  "1688380692117-63178554d76d", // group around a laptop
];

const pools: Record<string, string[]> = {
  Loyalty: loyalty,
  CRM: crm,
  Data: data,
  Strategy: strategy,
  Audit: [...data.slice(0, 2), ...strategy.slice(0, 2)],
};

const allPhotos = Array.from(new Set(Object.values(pools).flat()));

function poolFor(category: string): string[] {
  return (pools[category] ?? allPhotos).map(unsplash);
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Stable cover for an article that has no stored image. */
export function defaultCoverFor(seed: string, category: string): string {
  const pool = poolFor(category);
  return pool[hash(seed) % pool.length] ?? pool[0]!;
}

/** The next image in the category pool, used by the admin "shuffle" button. */
export function nextCover(current: string | null | undefined, category: string): string {
  const pool = poolFor(category);
  const index = current ? pool.indexOf(current) : -1;
  return pool[(index + 1) % pool.length] ?? pool[0]!;
}
