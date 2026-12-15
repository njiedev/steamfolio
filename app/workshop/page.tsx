import { steamfolioConfig } from "../../steamfolio.config";
import { SteamSharedFilesShell } from "../SteamSharedFilesShell";
import { SharedFilesSidebar } from "../SharedFilesSidebar";

export default function WorkshopPage() {
  return (
    <SteamSharedFilesShell section="Workshop Items">
      <div className="sharedfiles-browser">
        <SharedFilesSidebar section="workshop" />
        <section className="sharedfiles-list-column sharedfiles-workshop-list">
          <div className="sharedfiles-inventory-empty">No matching files were found for {steamfolioConfig.profile.personaName}.</div>
        </section>
      </div>
    </SteamSharedFilesShell>
  );
}
