import {readFileSync} from "node:fs";
import {join} from "node:path";

type SnapshotName="printrove-catalogue.json"|"merchfactory-catalogue.json";
const snapshots=new Map<SnapshotName,unknown[]>();
export function readCatalogueSnapshot<T>(name:SnapshotName):T[]{
 let rows=snapshots.get(name);
 if(!rows){
  const parsed:unknown=JSON.parse(readFileSync(join(process.cwd(),"src","data",name),"utf8"));
  if(!Array.isArray(parsed))throw new Error("Invalid catalogue snapshot.");
  rows=parsed;snapshots.set(name,rows);
 }
 return rows as T[];
}
