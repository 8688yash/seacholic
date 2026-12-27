import type {Product} from "@/data/products";

// Keep the latest listing day together, using the store's Indian time zone.
const dayInIndia=(time:number)=>Math.floor((time+330*60*1000)/86400000);

export function selectNewArrivals(products:Product[],limit=12){
 const unique=[...new Map(products.map(p=>[p.id,p])).values()];
 const dated=unique
  .filter(p=>p.image&&p.price>0&&(p.provider==="merchfactory"||p.provider==="printrove"))
  .map(p=>({product:p,time:Date.parse(p.listedAt||"")}))
  .filter(p=>Number.isFinite(p.time))
  .sort((a,b)=>b.time-a.time||a.product.id.localeCompare(b.product.id));
 if(!dated.length)return [];
 const latestDay=dayInIndia(dated[0].time);
 return dated.filter(p=>dayInIndia(p.time)===latestDay)
  .slice(0,Math.max(0,limit)).map(p=>p.product);
}
