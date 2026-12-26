import {Header,Footer} from "@/components/storefront";
import {AffiliateApply} from "@/components/affiliate-program";
import {AffiliateProducts} from "@/components/affiliate-products";
import Link from "next/link";
import {ArrowRight,ChartNoAxesCombined,Link2,Package,Wallet} from "lucide-react";
import {AFFILIATE_TIERS} from "@/lib/affiliate-rates";
export const metadata={title:"Affiliate programme"};
export default function Page(){return <><Header/><main className="aff-page">
 <section className="aff-hero"><div><span className="aff-kicker">SEACHOLIC / PARTNER PROGRAMME</span><h1>Share the sea.<br/><i>Earn together.</i></h1><p>Introduce maritime-inspired apparel and gifts to your community. Choose products, share your personal links and earn on eligible sales.</p><div className="aff-actions"><Link href="#apply" className="aff-primary">Apply to join <ArrowRight size={17}/></Link><Link href="/affiliate/dashboard" className="aff-secondary">Partner dashboard</Link></div></div>
 <div className="aff-hero-art"><div className="aff-orbit"/><img src="/merchfactory-mockups/022-front.webp" alt="Seacholic ocean collection T-shirt"/><span>SEACHOLIC PARTNER CREW</span></div></section>
 <section className="aff-steps"><div className="aff-section-head"><div><span className="aff-kicker">HOW IT WORKS</span><h2>From sharing to earning</h2></div></div><div className="aff-step-grid">{[
  {icon:Package,title:"Apply for free",text:"Tell us about your community and how you plan to promote Seacholic."},
  {icon:Link2,title:"Get your code",text:"After review, approved partners receive a personal referral code and links."},
  {icon:ChartNoAxesCombined,title:"Share and track",text:"Select products in your dashboard and follow clicks, sales and commission progress."},
  {icon:Wallet,title:"Receive commission",text:"Eligible paid orders earn commission after review. The team records payouts in your statement."}
 ].map((s,i)=><article key={s.title}><s.icon size={23}/><small>0{i+1}</small><h3>{s.title}</h3><p>{s.text}</p></article>)}</div></section>
 <section className="aff-rates"><span className="aff-kicker">MONTHLY DIRECT SALES</span><h2>Commission tiers</h2><div>{AFFILIATE_TIERS.map(t=><article key={t.label}><b>{t.rate}</b><span>{t.label}</span></article>)}</div><p>Rates apply to eligible merchandise revenue after discounts, excluding shipping. Sales are reviewed before payout. Refunds and cancellations may reverse commission.</p></section>
 <AffiliateProducts/><AffiliateApply/>
 <p className="aff-footnote">Read the <Link href="/affiliate/terms">programme terms</Link> before applying. Contact <Link href="/contact">Seacholic support</Link> with questions.</p>
 </main><Footer/></>}
