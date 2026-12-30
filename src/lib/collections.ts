import type {Product} from "@/data/products";

const legacyCollections=[
  {name:"Rank Collection",description:"Wear your rank. Represent your responsibility.",image:"/collections/ranks-collection.webp"},
  {name:"Ocean Collection",description:"Waves, tides, marine life and the endless blue.",image:"/collections/ocean-collection.webp"},
  {name:"Engine Room Collection",description:"For the people and machinery that keep a ship moving.",image:"/collections/engine-room-collection.webp"},
  {name:"Navigation Collection",description:"Charts, compasses and the art of finding your way.",image:"/collections/navigation-collection.webp"},
  {name:"Merchant Navy Collection",description:"The identity, stories and pride of life at sea.",image:"/collections/nautical-collection.webp"},
  {name:"Maritime Quotes & Typography",description:"Words, phrases and type made for life at sea.",image:undefined},
  {name:"Ship & Navigation Collection",description:"Vessels, navigation and the craft of finding your way.",image:"/collections/navigation-collection.webp"},
  {name:"Marine Life Collection",description:"Whales, sea creatures and the life beneath the surface.",image:"/collections/ocean-collection.webp"},
  {name:"Nautical Heritage Collection",description:"Anchors, lighthouses and timeless maritime emblems.",image:"/collections/nautical-heritage.webp"},
  {name:"Seafarer Lifestyle Collection",description:"A life shaped by watches, voyages and homecomings.",image:"/collections/seafarer-lifestyle-collection.webp"},
  {name:"Sailing & Adventure Collection",description:"For ocean lovers, explorers and those who sail farther.",image:"/collections/sailing-and-adventure.webp"},
  {name:"Maritime Streetwear Collection",description:"Modern silhouettes, bold back prints and crew details.",image:"/collections/maritime-streetwear.webp"},
  {name:"Little Mariners Collection",description:"Small-scale sea stories for the next generation.",image:"/collections/little-mariners-collection.webp"},
  {name:"Sailor Humour",description:"Watchkeeping wit, shipboard jokes and crew-room classics.",image:"/collections/sailor-humour.webp"},
  {name:"Port & Voyage Collection",description:"Places, routes and coordinates worth remembering.",image:"/collections/port-and-voyage.webp"},
  {name:"Minimalist Marine Collection",description:"Quiet maritime details for an everyday wardrobe.",image:undefined},
  {name:"Family of Mariners Collection",description:"Thoughtful matching pieces for seafarers and their people.",image:"/collections/family-of-mariners.webp"},
  {name:"Vintage Maritime Collection",description:"Retro vessel graphics and heritage-inspired typography.",image:"/collections/vintage-maritime.webp"},
  {name:"Limited Edition Drops",description:"Small seasonal edits and special releases.",image:undefined},
] as const;

export const storefrontCollections=[
  {name:"Merchant Navy Uniform",description:"Formal shirts, trousers and personalised uniform sets for maritime professionals.",image:"/uniforms/set-model.jpeg"},
  {name:"Rank Collection",description:"Wear your rank. Represent your responsibility.",image:"/collections/ranks-collection.webp"},
  {name:"Ocean Collection",description:"Waves, tides, marine life and the endless blue.",image:"/collections/ocean-collection.webp"},
  {name:"Maritime Collection",description:"The identity and stories of life at sea.",image:"/collections/nautical-collection.webp"},
  {name:"Engine Room Collection",description:"For the people and machinery that keep a ship moving.",image:"/collections/engine-room-collection.webp"},
  {name:"Little Mariner Collection",description:"Sea stories for the next generation.",image:"/collections/little-mariners-collection.webp"},
  {name:"Family Collection",description:"Thoughtful pieces for seafarers and their people.",image:"/collections/family-of-mariners.webp"},
] as const;

export function visibleCollection(name:string):string{
  const key=name.trim().toLowerCase();
  if(key==="merchant navy uniform")return "Merchant Navy Uniform";
  if(key==="rank collection")return "Rank Collection";
  if(["ocean collection","marine life collection","sailing & adventure collection"].includes(key))return "Ocean Collection";
  if(key==="engine room collection")return "Engine Room Collection";
  if(["little mariners collection","little mariner collection"].includes(key))return "Little Mariner Collection";
  if(["family of mariners collection","family collection"].includes(key))return "Family Collection";
  return "Maritime Collection";
}

type CollectionProduct=Pick<Product,"name"|"category"|"collection"|"collections"|"department"|"rank"|"description"|"designCode">;
const text=(product:CollectionProduct)=>`${product.name} ${product.category} ${product.collection} ${product.department||""} ${product.rank||""} ${product.description}`.toLowerCase();

export function collectionForProduct(product:CollectionProduct){
  const current=String(product.collection||"").trim().toLowerCase();
  if(current==="merchant navy uniform")return "Merchant Navy Uniform";
  const exact=legacyCollections.find(group=>group.name.toLowerCase()===current);
  const story=text(product);
  const designCode=(product.designCode||story.match(/\bsc2?[\s_-]*(rk|oc|ty|er|nv|na|ml|vh|vm|sh|hm|hu|lx|pv|nh|lh|le|ld)[\s_-]*\d{3}\b/i)?.[0]||"").toUpperCase().replace(/[\s_]+/g,"-").replace(/^SC-/,"SC2-");
  const designFamily=designCode.match(/^SC2-([A-Z]{2})-(\d{3})$/)?.[1]||designCode;
  const codedCollection:Record<string,string>={RK:"Rank Collection",OC:"Ocean Collection",TY:"Maritime Quotes & Typography",ER:"Engine Room Collection",NV:"Navigation Collection",NA:"Navigation Collection",ML:"Marine Life Collection",VH:"Vintage Maritime Collection",VM:"Vintage Maritime Collection",SH:"Ship & Navigation Collection",HM:"Sailor Humour",HU:"Sailor Humour",LX:"Minimalist Marine Collection",PV:"Port & Voyage Collection",NH:"Nautical Heritage Collection",LH:"Nautical Heritage Collection",LE:"Limited Edition Drops",LD:"Limited Edition Drops"};
  if(designFamily&&codedCollection[designFamily])return codedCollection[designFamily];
  // Product titles carry the design identity more reliably than generic
  // supplier descriptions, which often mention everyday life at sea.
  const title=product.name.toLowerCase();
  if(/\b(little mariners?|kids?|children|youth|toddler)\b/.test(title))return "Little Mariners Collection";
  if(/\b(family|matching|mom|mum|dad|parent)\b/.test(title))return "Family of Mariners Collection";
  if(/\b(engine room|engineer|engineering|engine cadet|turbine|propeller|electro technical)\b/.test(title))return "Engine Room Collection";
  if(/\b(rank|deck cadet|chief officer|second officer|third officer|2nd officer|3rd officer|captain|master mariner|bosun|ordinary seaman)\b/.test(title))return "Rank Collection";
  if(/\b(ocean|waves?|tides?|tidal|saltwater|iceberg|coral|whales?|dolphins?|marine life)\b/.test(title))return "Ocean Collection";
  const visible=storefrontCollections.find(group=>group.name.toLowerCase()===current);
  if(visible)return visible.name;
  if(/\bocean\b/.test(current))return "Ocean Collection";
  if(/\branks?\b/.test(current))return "Rank Collection";
  if(exact)return exact.name;
  const matches:[RegExp,string][]=[
    [/\b(limited edition|limited drop|seasonal|exclusive drop|drop \d{2,})\b/,"Limited Edition Drops"],
    [/\b(little mariner|kids|child|children|youth)\b/,"Little Mariners Collection"],
    [/\b(family|matching|parent|mom|mum|dad)\b/,"Family of Mariners Collection"],
    [/\b(port|voyage|coordinate|coordinates|sea route|itinerary)\b/,"Port & Voyage Collection"],
    [/\b(minimal|small chest|subtle|embroidered)\b/,"Minimalist Marine Collection"],
    [/\b(vintage|retro|heritage|classic badge)\b/,"Vintage Maritime Collection"],
    [/\b(humou?r|funny|joke|meme|laugh|pun|sarcasm)\b/,"Sailor Humour"],
    [/\b(engine|engineering|propeller|machinery|blueprint|engineer|engine room|motor|turbine)\b/,"Engine Room Collection"],
    [/\b(navigation|compass|radar|ecdis|nautical chart|chart|colreg)\b/,"Navigation Collection"],
    [/\b(ranks?|sc[- ]?rk|deck officer|captain|master|cadet|chief officer|second officer|third officer|fourth engineer|electro-technical|eto|bosun)\b/,"Rank Collection"],
    [/\b(merchant navy|seafarer|sailor|ship life|life at sea|maritime identity)\b/,"Merchant Navy Collection"],
    [/\b(anchor|lighthouse|rope|knot|nautical heritage|nautical emblem)\b/,"Nautical Heritage Collection"],
    [/\b(streetwear|oversized|back print|sleeve insignia|graphic tee)\b/,"Maritime Streetwear Collection"],
    [/\b(sailing|yacht|adventure|explor|travel)\b/,"Sailing & Adventure Collection"],
    [/\b(lifestyle|home is where|happy place|port to port|work hard)\b/,"Seafarer Lifestyle Collection"],
    [/\b(ocean|marine|wave|sea|tide|coast|whale|dolphin|wildlife|conservation|blue)\b/,"Ocean Collection"],
  ];
  for(const [pattern,name] of matches)if(pattern.test(story))return name;
  return "Merchant Navy Collection";
}

export function collectionsForProduct(product:CollectionProduct){
  const primary=collectionForProduct(product);const code=(product.designCode||text(product).match(/\bsc2?[\s_-]*[a-z]{2}[\s_-]*\d{3}\b/i)?.[0]||"").toUpperCase().replace(/[\s_]+/g,"-").replace(/^SC-/,"SC2-");const rankNumber=code.match(/^SC2-RK-(\d{3})$/)?.[1];const index=Number(rankNumber);
  const inferred=primary==="Rank Collection"&&index>=6&&index<=12?[primary,"Engine Room Collection"]:[primary];const audienceStories:string[]=[];
  if(/\b(kids?|children|youth|toddler|little mariners?)\b/i.test(product.name))audienceStories.push("Little Mariner Collection");
  if(/\b(family|matching|mom|mum|dad|parent)\b/i.test(product.name))audienceStories.push("Family Collection");
  return [...new Set([...inferred,...(product.collections||[])].map(visibleCollection).concat(audienceStories))];
}
