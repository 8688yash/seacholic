import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const directory=process.argv[2];
if(!directory)throw new Error("Pass the directory containing numbered Printrove catalogue pages.");
const source=fs.readFileSync("src/lib/collections.ts","utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const moduleObject={exports:{}};
vm.runInNewContext(compiled,{exports:moduleObject.exports,module:moduleObject});
const {collectionsForProduct}=moduleObject.exports;
const first=JSON.parse(fs.readFileSync(path.join(directory,"1.json"),"utf8"));
const products=new Map();
for(let page=1;page<=first.pages;page++){
  const data=JSON.parse(fs.readFileSync(path.join(directory,page+".json"),"utf8"));
  for(const p of data.products){
    if(!p.id||!p.slug||p.provider!=="printrove")continue;
    const collections=Array.from(collectionsForProduct(p));
    const colors=new Map();
    for(const v of p.printroveVariants||[]){
      if(!colors.has(v.color)||v.price<colors.get(v.color).price)colors.set(v.color,v);
    }
    const variants=[...colors.values()].map(v=>({variantId:v.variantId,sku:"",color:v.color,size:v.size,price:v.price,image:v.image}));
    products.set(p.id,{
      id:p.id,slug:p.slug,name:p.name,category:p.category,garmentType:p.garmentType,
      collection:collections[0]||"Maritime Collection",collections,designCode:p.designCode,
      department:p.department,audience:p.audience,rank:p.rank,price:p.price,
      color:p.color,colors:p.colors,sizes:p.sizes,image:p.image,tag:p.tag,
      description:"",material:p.material,rating:p.rating,provider:p.provider,
      printroveProductId:p.printroveProductId,printroveVariants:variants
    });
  }
}
fs.mkdirSync("public/catalogue",{recursive:true});
const output={sourceTotal:first.totalProducts,pages:first.pages,products:[...products.values()]};
fs.writeFileSync("public/catalogue/printrove-index.json",JSON.stringify(output));
console.log("Indexed",products.size,"Printrove products from",first.pages,"pages");
