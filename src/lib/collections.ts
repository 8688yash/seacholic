import type {Product} from "@/data/products";

export const storefrontCollections=[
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

type CollectionProduct=Pick<Product,"name"|"category"|"collection"|"collections"|"department"|"rank"|"description"|"designCode">;
const text=(product:CollectionProduct)=>`${product.name} ${product.category} ${product.collection} ${product.department||""} ${product.rank||""} ${product.description}`.toLowerCase();

export function collectionForProduct(product:CollectionProduct){
  const current=String(product.collection||"").trim().toLowerCase();
  const exact=storefrontCollections.find(group=>group.name.toLowerCase()===current);
  const story=text(product);
  const designCode=(product.designCode||story.match(/\bsc2[\s_-]*(rk|oc|ty|er|nv|na|ml|vh|vm|sh|hm|hu|lx|pv|nh|lh|le|ld)[\s_-]*\d{3}\b/i)?.[0]||"").toUpperCase().replace(/[\s_]+/g,"-");
  const designFamily=designCode.match(/^SC2-([A-Z]{2})-(\d{3})$/)?.[1]||designCode;
  const codedCollection:Record<string,string>={RK:"Rank Collection",OC:"Ocean Collection",TY:"Maritime Quotes & Typography",ER:"Engine Room Collection",NV:"Navigation Collection",NA:"Navigation Collection",ML:"Marine Life Collection",VH:"Vintage Maritime Collection",VM:"Vintage Maritime Collection",SH:"Ship & Navigation Collection",HM:"Sailor Humour",HU:"Sailor Humour",LX:"Minimalist Marine Collection",PV:"Port & Voyage Collection",NH:"Nautical Heritage Collection",LH:"Nautical Heritage Collection",LE:"Limited Edition Drops",LD:"Limited Edition Drops"};
  if(designFamily&&codedCollection[designFamily])return codedCollection[designFamily];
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
  const primary=collectionForProduct(product);const code=(product.designCode||text(product).match(/\bsc2[\s_-]*[a-z]{2}[\s_-]*\d{3}\b/i)?.[0]||"").toUpperCase().replace(/[\s_]+/g,"-");const rankNumber=code.match(/^SC2-RK-(\d{3})$/)?.[1];const index=Number(rankNumber);
  const inferred=primary==="Rank Collection"&&index>=6&&index<=12?[primary,"Engine Room Collection"]:[primary];return [...new Set([...inferred,...(product.collections||[])])];
}
