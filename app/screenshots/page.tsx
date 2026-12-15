import { steamfolioConfig } from "../../steamfolio.config";
import { SharedFilesEmptyPage } from "../SharedFilesEmptyPage";

export default function ScreenshotsPage() {
  return <SharedFilesEmptyPage section="Screenshots" message={`${steamfolioConfig.profile.personaName} has no screenshots available for your viewing.`} />;
}
