import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import Script from "next/script";
import "../globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { AskAiButton } from "@/components/layout/ask-ai-button";
import { BackToTopButton } from "@/components/layout/back-to-top-button";
import { PageLoader } from "@/components/ui/page-loader";
import { HashScroll } from "@/components/ui/hash-scroll";
import { getResolvedGlobalConfig } from "@/lib/global-config";
import { getAdminConfig } from "@/lib/admin-config";
import { SitePopup } from "@/components/layout/site-popup";
import { PlaceholderImageProvider } from "@/components/providers/placeholder-image-provider";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-montserrat",
});

export async function generateMetadata(): Promise<Metadata> {
  const config = await getResolvedGlobalConfig();
  const favicon = config.favicon?.src;

  return {
    title: "Rotex | Industrial Solutions",
    description: "Leading provider of industrial rotary solutions and equipment",
    icons: favicon
      ? { icon: favicon, shortcut: favicon, apple: favicon }
      : {
          icon: [
            { url: "/favicon.ico", sizes: "any" },
            { url: "/favicon.svg", type: "image/svg+xml" },
            { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
          ],
          apple: "/apple-touch-icon.png",
        },
    manifest: favicon ? undefined : "/site.webmanifest",
  };
}

const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // The navbar is a client component, so whatever it receives reaches the browser:
  // leave out the partner tools password and unpublished popups.
  const { popups = [], partnerTools: _partnerTools, ...config } = await getResolvedGlobalConfig();
  const adminConfig = await getAdminConfig();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* The tag stack resolves four hosts before a single byte of analytics
            arrives; warming the sockets up front saves ~340ms on mobile. */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="dns-prefetch" href="https://www.clarity.ms" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />

        {/* afterInteractive, not beforeInteractive: GTM pulls ~300KB of gtag +
            GA + Clarity, and beforeInteractive injects it as a render-blocking
            head script — it delayed first paint by ~0.6s desktop / ~1s mobile
            and ate the main thread during hydration. Tag firing is unaffected;
            dataLayer is still primed before GTM loads. */}
        <Script id="gtm-datalayer" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <Script
          id="gtm-script"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-WNP2435"
          strategy="afterInteractive"
        />
      </head>
      <body className={`${montserrat.variable} font-montserrat`} suppressHydrationWarning>
        {/* Only loaded once a real site key is configured — forms fall back to
            honeypot + timing + rate-limit checks alone until then. */}
        {recaptchaSiteKey && (
          <Script
            src={`https://www.google.com/recaptcha/api.js?render=${recaptchaSiteKey}`}
            strategy="afterInteractive"
          />
        )}
        <PlaceholderImageProvider value={adminConfig.fallbackPlaceholderImage}>
          <PageLoader logo={config.logo} />
          <HashScroll />
          <Navbar config={config} />
          <main>{children}</main>
          <Footer config={config} />
          <WhatsAppButton config={config.whatsapp} />
          <AskAiButton config={config.askAi} />
          <SitePopup popups={popups.filter((p) => p.enabled)} />
          <BackToTopButton
            hasWhatsApp={Boolean(config.whatsapp?.enabled && config.whatsapp.link)}
            hasAskAi={Boolean(config.askAi?.enabled && config.askAi.iframeUrl)}
          />
        </PlaceholderImageProvider>
      </body>
    </html>
  );
}
