import {readFile,writeFile} from "node:fs/promises";

async function json(url,headers={}){
  const response=await fetch(url,{headers,signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error("Supplier returned HTTP "+response.status);
  return response.json();
}
async function save(path,rows){
  if(!rows.length)throw new Error("Supplier returned an empty catalogue");
  await writeFile(path,JSON.stringify(rows)+"\n");
}
async function factory(){
  if(!process.env.MERCHFACTORY_API_KEY)return;
  const headers={Authorization:"Bearer "+process.env.MERCHFACTORY_API_KEY};
  const rows=[];let cursor;const seen=new Set();
  do{
    const query=new URLSearchParams({limit:"100"});if(cursor)query.set("starting_after",cursor);
    const page=await json("https://www.merchfactory.in/api/v1/products?"+query,headers);
    if(!Array.isArray(page.data))throw new Error("Invalid supplier catalogue");
    rows.push(...page.data);cursor=page.has_more&&page.next_cursor?page.next_cursor:undefined;
    if(cursor&&seen.has(cursor))throw new Error("Repeated catalogue cursor");
    if(cursor)seen.add(cursor);
  }while(cursor);
  await save("src/data/merchfactory-catalogue.json",rows);
  console.log("Prepared Merch Factory catalogue:",rows.length);
}
async function printrove(){
  if(!process.env.PRINTROVE_ACCESS_TOKEN)return;
  const base=process.env.PRINTROVE_API_BASE_URL||"https://api.printrove.com/api";
  const headers={Authorization:"Bearer "+process.env.PRINTROVE_ACCESS_TOKEN};
  const page=n=>json(base+"/external/products?page="+n+"&per_page=20",headers);
  const first=await page(1);if(!Array.isArray(first.products))throw new Error("Invalid supplier catalogue");
  const pages=Math.min(1000,Math.max(1,Number(first.meta?.last_page||1)));
  const rows=[...first.products];let next=2;const rest=[];
  await Promise.all(Array.from({length:6},async()=>{
    while(next<=pages){const n=next++;const data=await page(n);if(!Array.isArray(data.products))throw new Error("Invalid supplier page");rest[n]=data.products}
  }));
  for(let n=2;n<=pages;n++)rows.push(...(rest[n]||[]));
  let index=0;
  await Promise.all(Array.from({length:6},async()=>{
    while(index<rows.length){
      const i=index++;const row=rows[i];
      if(row.variants?.some(v=>Number.isInteger(v.id)))continue;
      const detail=await json(base+"/external/products/"+row.id,headers);
      if(!detail.product?.variants?.length)throw new Error("Missing product variants");
      rows[i]=detail.product;
    }
  }));
  await save("src/data/printrove-catalogue.json",rows);
  console.log("Prepared Printrove catalogue:",rows.length);
}
for(const [name,run] of [["Merch Factory",factory],["Printrove",printrove]]){
  try{await run()}catch(error){
    console.error(name+" catalogue refresh failed; keeping the existing snapshot.");
    const path=name==="Merch Factory"?"src/data/merchfactory-catalogue.json":"src/data/printrove-catalogue.json";
    const previous=JSON.parse(await readFile(path,"utf8"));
    if(!previous.length){
      const fallback=name==="Merch Factory"?JSON.parse(await readFile("src/data/merchfactory-storefront.json","utf8")):[];
      if(!fallback.length)process.exitCode=1;
    }
  }
}
