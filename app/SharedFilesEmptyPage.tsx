import { SteamSharedFilesShell } from "./SteamSharedFilesShell";

type EmptySection = "Screenshots" | "Videos" | "Merchandise" | "Collections";

export function SharedFilesEmptyPage({ section, message }: { section: EmptySection; message: string }) {
  return <SteamSharedFilesShell section={section}><section className="sharedfiles-empty" aria-live="polite">{message}</section></SteamSharedFilesShell>;
}
