import type {Product} from "@/data/products";
import raw from "@/data/studio-templates.json";

export type StudioShape="tee"|"polo"|"hoodie"|"ziphoodie"|"sweatshirt"|"jacket"|"shorts"|"mug"|"phone"|"poster"|"notebook"|"bag"|"cap"|"coaster"|"grip";
export type StudioTemplate={id:string;source:"printrove"|"merchfactory";sourceProductId:string;name:string;shape:StudioShape;colors:{name:string;hex:string}[];sizes:string[];price:number;reference:string};
export const studioTemplates=raw as StudioTemplate[];
export const placements=["front","back","sleeve"] as const;
export type Placement=typeof placements[number];
export type StudioLayer={id:string;kind:"image"|"text";placement:Placement;src?:string;text?:string;font?:string;color?:string;x:number;y:number;width:number;rotation:number;opacity:number};
export const apparelShapes:StudioShape[]=["tee","polo","hoodie","ziphoodie","sweatshirt","jacket","shorts"];
export function supportedPlacements(shape:StudioShape):Placement[]{
 if(shape==="shorts"||shape==="cap"||shape==="mug"||shape==="phone"||shape==="poster"||shape==="notebook"||shape==="coaster"||shape==="grip")return ["front","back"];
 if(shape==="tee"||shape==="polo"||shape==="hoodie"||shape==="ziphoodie"||shape==="jacket"||shape==="sweatshirt")return ["front","back","sleeve"];
 return ["front","back"];
}
// Factory's public blank catalogue has no orderable saved design SKU until
// the artwork is reviewed and saved in the supplier's editor.
export function factoryStudioProduct(id:string):Product|null{
 const t=studioTemplates.find(x=>x.id===id&&x.source==="merchfactory");
 if(!t)return null;
 return {id:t.id,slug:t.id,name:t.name+" · Custom",category:t.shape,garmentType:t.shape,
   collection:"Custom Studio",price:t.price,color:t.colors[0]?.name||"Standard",
   colors:t.colors.map(c=>c.name),sizes:t.sizes,image:t.reference||"/studio/blank.svg",
   description:"Custom piece prepared in the Seacholic studio.",material:"Merch Factory",rating:0};
}
