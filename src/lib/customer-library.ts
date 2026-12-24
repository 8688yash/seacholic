export type SavedProduct={id:string;slug:string;name:string;image:string;price:number;collection:string};
export const FAVORITES_KEY="seacholic-favourites";
export const HISTORY_KEY="seacholic-history";
export const LIBRARY_EVENT="seacholic:library-change";
function snapshot(product:{id:string;slug:string;name:string;image:string;price:number;collection:string}):SavedProduct{return{id:product.id,slug:product.slug,name:product.name,image:product.image,price:product.price,collection:product.collection}}
function read(key:string):SavedProduct[]{try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value.filter(x=>x&&typeof x.id==="string"):[]}catch{return[]}}
function announce(){window.dispatchEvent(new Event(LIBRARY_EVENT))}
export function getSavedProducts(key:string){return read(key)}
export function hasFavourite(id:string){return read(FAVORITES_KEY).some(x=>x.id===id)}
export function toggleFavourite(product:Parameters<typeof snapshot>[0]){const item=snapshot(product);const current=read(FAVORITES_KEY);const next=current.some(x=>x.id===item.id)?current.filter(x=>x.id!==item.id):[item,...current];localStorage.setItem(FAVORITES_KEY,JSON.stringify(next));announce();return next.some(x=>x.id===item.id)}
export function recordProductView(product:Parameters<typeof snapshot>[0]){const item=snapshot(product);const next=[item,...read(HISTORY_KEY).filter(x=>x.id!==item.id)].slice(0,20);localStorage.setItem(HISTORY_KEY,JSON.stringify(next));announce()}
