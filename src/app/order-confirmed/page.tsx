import {OrderConfirmation} from "@/components/order-confirmation";
import {Shell} from "@/components/storefront";
export const metadata={title:"Order confirmation",robots:{index:false,follow:false}};
export default function Page(){return <Shell><OrderConfirmation/></Shell>}
