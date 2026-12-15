import type { Metadata } from "next";
import { steamfolioConfig } from "../steamfolio.config";
import "./globals.css";

const { profile, site } = steamfolioConfig;
const title = `Steam Community :: ${profile.personaName}`;
const description = site.description || profile.bio;

function resolveMetadataBase(): URL | undefined {
  if (!site.url) return undefined;
  try {
    return new URL(site.url);
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: { default: title, template: "%s :: Steam Community" },
  description,
  icons: {
    icon: [{ url: "/steam-favicon.ico", type: "image/x-icon" }],
    shortcut: "/steam-favicon.ico",
  },
  openGraph: {
    title,
    description,
    type: "website",
    images: [{
      url: profile.avatar,
      width: 184,
      height: 184,
      alt: `${profile.personaName} profile avatar`,
    }],
  },
  twitter: {
    card: "summary",
    title,
    description,
    images: [profile.avatar],
  },
};

export const viewport = { themeColor: "#171a21" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
