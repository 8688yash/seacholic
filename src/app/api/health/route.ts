import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import Razorpay from "razorpay";
import {getPrintroveCatalogueProbe} from "@/lib/printrove";
import {isQikinkConfigured,qikinkEnvironment,getQikinkMappingCount} from "@/lib/qikink";
export const dynamic="force-dynamic";
export async function GET(){
 const printroveCatalogue=await getPrintroveCatalogueProbe();
 let supabaseCheckoutSchemaReady=false,ordersTableReady=false,orderItemsTableReady=false;
 if(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY){
  try{const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});const [orders,items]=await Promise.all([db.from("orders").select("id,order_number,user_id,customer_name,email,phone,shipping_address,status,subtotal_paise,discount_paise,shipping_paise,total_paise,razorpay_order_id,created_at").limit(0),db.from("order_items").select("id,order_id,item_snapshot,quantity,unit_price_paise").limit(0)]);ordersTableReady=!orders.error;orderItemsTableReady=!items.error;supabaseCheckoutSchemaReady=ordersTableReady&&orderItemsTableReady}catch{}}
 let razorpayCredentialsValid=false;
 if(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET){try{const razorpay=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});await razorpay.orders.all({count:1});razorpayCredentialsValid=true}catch{}}
 return NextResponse.json({status:"ok",service:"seacholic-store",integrations:{supabaseAuthConfigured:Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),supabaseAdminConfigured:Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),supabaseCheckoutSchemaReady,ordersTableReady,orderItemsTableReady,razorpay:Boolean(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET),razorpayCredentialsValid,razorpayWebhookConfigured:Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),qikinkCredentialsConfigured:isQikinkConfigured(),qikinkEnvironment:qikinkEnvironment(),qikinkSkuMappings:getQikinkMappingCount(),qikinkOrderFulfilmentAvailable:isQikinkConfigured(),printroveCredentialsConfigured:Boolean(process.env.PRINTROVE_ACCESS_TOKEN),printroveWebhookConfigured:Boolean(process.env.PRINTROVE_WEBHOOK_SECRET),printroveCatalogue,liveCheckoutEnabled:process.env.LIVE_CHECKOUT_ENABLED==="true"}})
}
