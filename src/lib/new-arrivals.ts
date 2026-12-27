import type {Product} from "@/data/products";
export function selectNewArrivals(products:Product[],limit=12){
 const unique=[...new Map(products.map(p=>[p.id,p])).values()];
 const compare=(a:Product,b:Product)=>{
  const at=Date.parse(a.listedAt||""),bt=Date.parse(b.listedAt||"");
  if(Number.isFinite(at)&&Number.isFinite(bt)&&at!==bt)return bt-at;
  if(Number.isFinite(at)!==Number.isFinite(bt))return Number.isFinite(at)?-1:1;
  return Number(b.printroveProductId||0)-Number(a.printroveProductId||0);
 };
 const factory=unique.filter(p=>p.provider==="merchfactory"&&p.image&&p.price>0).sort(compare);
 const printrove=unique.filter(p=>p.provider==="printrove"&&p.image&&p.price>0).sort(compare);
 const result:Product[]=[];
 for(let i=0;result.length<limit&&(i<factory.length||i<printrove.length);i++){
  if(factory[i])result.push(factory[i]);
  if(printrove[i]&&result.length<limit)result.push(printrove[i]);
 }
 return result;
}
