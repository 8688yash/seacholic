export function orderStatus(status:string){
 const labels:Record<string,string>={
  pending_payment:"Payment pending",paid:"Confirmed",processing:"Processing",
  shipped:"Shipped",delivered:"Delivered",completed:"Completed",
  on_hold:"On hold",cancelled:"Cancelled",failed:"Failed",refunded:"Refunded"
 };
 return labels[status]||status.replaceAll("_"," ");
}

export type ConfirmationReceipt={orderNumber:string;confirmed:boolean;manualReview?:boolean};
const receiptKey="seacholic-order-confirmation";
export function saveConfirmation(receipt:ConfirmationReceipt){
 try{sessionStorage.setItem(receiptKey,JSON.stringify(receipt));return true}catch{return false}
}
export function readConfirmation():ConfirmationReceipt|null{
 try{
  const value=JSON.parse(sessionStorage.getItem(receiptKey)||"null");
  return value&&typeof value.orderNumber==="string"&&typeof value.confirmed==="boolean"?value:null;
 }catch{return null}
}
