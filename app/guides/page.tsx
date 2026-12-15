import { GuidesListing } from "../GuidesListing";
import { SteamSharedFilesShell } from "../SteamSharedFilesShell";

export default function GuidesPage() {
  return <SteamSharedFilesShell section="Guides"><GuidesListing /></SteamSharedFilesShell>;
}
