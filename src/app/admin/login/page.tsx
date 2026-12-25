import {AuthPanel} from "@/components/auth-panel";
import {Footer,Header} from "@/components/storefront";
export const metadata={title:"Admin sign-in"};
export default function Page(){return <><Header/><main className="info-page"><div className="info-hero"><div className="eyebrow">SEACHOLIC · CONTROL ROOM</div><h1>Admin <i>sign-in.</i></h1><p>Continue with the Google account listed in the Netlify ADMIN_EMAILS allowlist.</p></div><AuthPanel nextPath="/admin"/></main><Footer/></>}
