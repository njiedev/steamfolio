import { steamfolioConfig } from "../../steamfolio.config";
import { SharedFilesEmptyPage } from "../SharedFilesEmptyPage";

export default function CollectionsPage() {
  return <SharedFilesEmptyPage section="Collections" message={`No matching files were found for ${steamfolioConfig.profile.personaName}.`} />;
}
