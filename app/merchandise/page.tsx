import { steamfolioConfig } from "../../steamfolio.config";
import { SharedFilesEmptyPage } from "../SharedFilesEmptyPage";

export default function MerchandisePage() {
  return <SharedFilesEmptyPage section="Merchandise" message={`No matching files were found for ${steamfolioConfig.profile.personaName}.`} />;
}
