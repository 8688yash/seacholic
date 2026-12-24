export const AFFILIATE_TIERS=[{min:1,max:5,bps:2000,label:"1–5 sales",rate:"20%"},{min:6,max:15,bps:2500,label:"6–15 sales",rate:"25%"},{min:16,max:30,bps:3000,label:"16–30 sales",rate:"30%"},{min:31,max:Infinity,bps:3500,label:"31+ sales",rate:"35%"}] as const;
export const RECRUIT_OVERRIDE_BPS=300;
export function affiliateRateForSale(saleNumber:number){return AFFILIATE_TIERS.find(t=>saleNumber>=t.min&&saleNumber<=t.max)||AFFILIATE_TIERS[0]}
export function estimateTierEarnings(student:number,professional:number,averageOrderValue:number){let sale=0,total=0;for(let i=0;i<student+professional;i++){sale++;total+=averageOrderValue*affiliateRateForSale(sale).bps/10000}return Math.round(total*100)/100}
