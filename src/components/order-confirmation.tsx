"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowRight,Check,Clock} from "lucide-react";
import {readConfirmation,type ConfirmationReceipt} from "@/lib/order-presentation";

export function OrderConfirmation(){
 const [receipt,setReceipt]=useState<ConfirmationReceipt|null>(null);
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{setReceipt(readConfirmation());setLoaded(true)},[]);
 return <main className="order-confirmation-page">
  <div className="order-success">
   <span>{receipt?.confirmed?<Check/>:<Clock/>}</span>
   <div className="eyebrow">SEACHOLIC ORDERS</div>
   <h1>{!loaded?"Checking your order…":receipt?.confirmed?"Order confirmed":receipt?"Confirmation pending":"Your order status"}</h1>
   {loaded&&<p>{receipt?<>Order <b>{receipt.orderNumber}</b> {receipt.confirmed?(receipt.manualReview?"has been paid and will be reviewed by our team.":"has been paid and confirmed."):"has not yet been confirmed. Check Your orders before retrying payment, or contact support."}</>:"No confirmation is available in this browser session. View your orders for the latest status."}</p>}
   <div className="order-confirmation-actions">
    <Link href="/account#your-orders" className="button button-dark">Your orders <ArrowRight size={16}/></Link>
    <Link href="/shop" className="button button-outline">Continue shopping</Link>
    {receipt&&!receipt.confirmed&&<Link href="/contact" className="premium-link">Contact support</Link>}
   </div>
  </div>
 </main>;
}
