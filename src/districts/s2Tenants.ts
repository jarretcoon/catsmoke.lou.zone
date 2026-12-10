// S2-D3: the tenants of Town Square, from OpenStreetMap (Overpass, 2026-12-10: every node, way and relation with a name and a shop, amenity, office, leisure or craft tag in the site's box), as
// world metres by the frame's own projection (src/world/realScale.ts). Pure data: where each shop is, and what it is; what its sign looks like is s2TenantArt.ts, where it hangs is
// s2TenantSigns.ts. OSM carries closed and moved shops (Saks Off 5th is closed in 2026) and no photo of any sign: the lettering is our own typesetting in the brand's colours.
// Not here: Chick-fil-A (south of the site, S2-C) and the Las Vegas Golf Center (east of it).
export interface Tenant {
  id: string;
  name: string;
  /** The OSM value of shop / amenity / office / leisure / craft. */
  kind: string;
  /** World metres: the node itself, or the middle of the mapped way. */
  x: number;
  z: number;
}

export const TENANTS: readonly Tenant[] = [
  { id: "n3555752409", name: "Guitar Center", kind: "musical_instrument", x: -557.4, z: 5126.4 },
  { id: "n5442148735", name: "Old Navy", kind: "clothes", x: -536.3, z: 5252.1 },
  { id: "w746814434", name: "AMC Town Square 18", kind: "cinema", x: -532.8, z: 5178.9 },
  { id: "n11506765093", name: "Stoney’s Rockin’ Country", kind: "nightclub", x: -519.8, z: 5366.1 },
  { id: "n14079515401", name: "le macaron", kind: "pastry", x: -498.5, z: 5239.2 },
  { id: "n14079514001", name: "Yogurtland", kind: "ice_cream", x: -498.5, z: 5255.5 },
  { id: "n2746816465", name: "H&M", kind: "clothes", x: -491.4, z: 5290 },
  { id: "n2720411755", name: "Yard House", kind: "restaurant", x: -482, z: 5166.5 },
  { id: "n2746816466", name: "kabuki Japanese restaurant", kind: "restaurant", x: -473.4, z: 5254.3 },
  { id: "n14079757401", name: "Wiseguys Live Comedy", kind: "theatre", x: -473.2, z: 5167.7 },
  { id: "n5442148739", name: "Double Helix Wine & Whiskey Lounge", kind: "restaurant", x: -468.2, z: 5190.4 },
  { id: "w206891065", name: "West Garage", kind: "parking", x: -455.3, z: 5029.3 },
  { id: "n5442148742", name: "Sunglass Hut", kind: "optician", x: -437.6, z: 5166.7 },
  { id: "n5442148741", name: "Skechers", kind: "shoes", x: -437.6, z: 5213.5 },
  { id: "n2169565172", name: "Fossil", kind: "watches", x: -437.1, z: 5194.6 },
  { id: "n2169479541", name: "The Coffee Bean & Tea Leaf", kind: "cafe", x: -436.9, z: 5184.4 },
  { id: "n2169565188", name: "Justice", kind: "clothes", x: -431.5, z: 5243.6 },
  { id: "n5442148740", name: "Hollister", kind: "clothes", x: -431.4, z: 5252.8 },
  { id: "n2169565175", name: "Gymboree", kind: "clothes", x: -431.3, z: 5230.7 },
  { id: "n2169479553", name: "Gap", kind: "clothes", x: -430.8, z: 5141.4 },
  { id: "n2169565191", name: "Oakley", kind: "optician", x: -430.4, z: 5155.6 },
  { id: "w1316169081", name: "PopStroke", kind: "miniature_golf", x: -419.2, z: 5417.6 },
  { id: "n2746816467", name: "Express", kind: "clothes", x: -414.9, z: 5286.9 },
  { id: "n2169565166", name: "Aveda", kind: "cosmetics", x: -389.6, z: 5123.6 },
  { id: "w206891029", name: "Tommy Bahama's", kind: "restaurant", x: -383.6, z: 5149.2 },
  { id: "w206891151", name: "Town Square Park", kind: "park", x: -382.7, z: 5198 },
  { id: "n2169565169", name: "Bon Breads", kind: "bakery", x: -377.9, z: 5126 },
  { id: "n2169565194", name: "Sunglass Icon", kind: "optician", x: -377.5, z: 5116.8 },
  { id: "n2169565199", name: "XTC", kind: "clothes", x: -373.4, z: 5032.2 },
  { id: "n2169565159", name: "Abercrombie & Fitch", kind: "clothes", x: -369, z: 5294.2 },
  { id: "n2169565197", name: "Swarovski", kind: "jewelry", x: -364, z: 5117 },
  { id: "n2169565178", name: "Juicy Couture", kind: "clothes", x: -338.4, z: 5108.8 },
  { id: "n5442148724", name: "Armani Exchange", kind: "clothes", x: -334.2, z: 5148.7 },
  { id: "n2746816469", name: "Banana Republic", kind: "clothes", x: -334.1, z: 5234.1 },
  { id: "n4843193922", name: "Sephora", kind: "cosmetics", x: -332.5, z: 5259.6 },
  { id: "n5442148413", name: "Shiekh", kind: "clothes", x: -332.2, z: 5279.8 },
  { id: "n2615743072", name: "Apple Store", kind: "electronics", x: -302.4, z: 5229.3 },
  { id: "n5442148727", name: "A'GACI", kind: "clothes", x: -300.2, z: 5148 },
  { id: "w206891043", name: "Brio", kind: "restaurant", x: -294.5, z: 5189.8 },
  { id: "w206891069", name: "North Garage", kind: "parking", x: -294, z: 5060.4 },
  { id: "w182524936", name: "South Garage", kind: "parking", x: -291.3, z: 5316.1 },
  { id: "n5442148728", name: "Victoria's Secret", kind: "clothes", x: -258.6, z: 5147.1 },
  { id: "w206891067", name: "Texas De Brazil", kind: "restaurant", x: -240.9, z: 4967.8 },
  { id: "n13463228215", name: "Hair Stylist Matt Rose", kind: "hairdresser", x: -236.7, z: 5047.4 },
  { id: "w1210464104", name: "TJ Maxx", kind: "department_store", x: -235.7, z: 5335.5 },
  { id: "n13403503801", name: "P.F. Chang's", kind: "restaurant", x: -235, z: 5239.2 },
  { id: "n5442148393", name: "ColorCase", kind: "bag", x: -226.6, z: 5284.6 },
  { id: "n5442148396", name: "California Pizza Kitchen", kind: "restaurant", x: -201.1, z: 5189.4 },
  { id: "n5442148394", name: "Abercrombie Kids", kind: "clothes", x: -190.5, z: 5240.4 },
  { id: "n4843185121", name: "Ulta Beauty", kind: "cosmetics", x: -155.9, z: 5217.9 },
  { id: "n3613120094", name: "Whole Foods Market", kind: "supermarket", x: -140.7, z: 5246.5 },
  { id: "n13510974767", name: "Saks Off 5th", kind: "department_store", x: -134.9, z: 5096.1 },
  { id: "w1126369524", name: "Verizon", kind: "mobile_phone", x: -103.3, z: 5348.3 },
  { id: "w1390842060", name: "Sleep Number", kind: "bed", x: -84.5, z: 5343.7 },
  { id: "w603129565", name: "Total Wine", kind: "alcohol", x: -44.7, z: 5545.9 },
  { id: "w1126369523", name: "Broken Yolk Café", kind: "cafe", x: -30.4, z: 5419.5 },
  { id: "n5910635518", name: "Tesla Supercharger", kind: "charging_station", x: -23.9, z: 4912.2 },
];
