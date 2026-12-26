import {Header,Footer} from "@/components/storefront";
import Link from "next/link";
import {AFFILIATE_TIERS} from "@/lib/affiliate-rates";
export const metadata={title:"Affiliate programme terms"};
export default function Page(){return <><Header/><main className="aff-page"><section className="aff-rates"><span className="aff-kicker">PROGRAMME RULES</span><h1>Affiliate terms.</h1><p>By applying, you agree to the following programme procedures.</p>
 {[
 ["Joining","Applying is free. Provide accurate contact and community details. Seacholic reviews applications and issues a personal code to approved partners."],
 ["Sharing and attribution","Share your personal store or product links. The most recent eligible referral is remembered on the same browser for up to 30 days. Self-referrals do not qualify."],
 ["Commission","Direct commission is calculated on eligible merchandise revenue after discounts, excluding shipping. Monthly tiers reset at the start of each UTC month. Rates are fixed for each qualifying paid order."],
 ["Crew referrals","An approved partner who invited another approved partner can receive a 3% override on eligible sales by that partner."],
 ["Review and payout","Commissions start pending. The team reviews delivery, returns and eligibility before approval. Payouts are transferred separately and marked paid in the dashboard. Contact Seacholic for the current payout schedule and applicable tax requirements."],
 ["Returns and cancellations","Cancelled, refunded, fraudulent and chargeback orders do not qualify. The team may reverse the associated commission after review."],
 ["Promotion","Disclose your affiliate relationship. Avoid spam, misleading claims, fake reviews and unauthorized discounts."],
 ["Privacy","Referral and order records are used to calculate commissions and report progress. Partner statements do not show buyer contact or payment details."]
 ].map(([title,copy])=><article key={title}><h2>{title}</h2><p>{copy}</p></article>)}
 <div>{AFFILIATE_TIERS.map(t=><article key={t.label}><b>{t.rate}</b><span>{t.label}</span></article>)}</div>
 <p><Link href="/affiliate">Back to programme</Link> · <Link href="/contact">Contact support</Link></p></section></main><Footer/></>}
