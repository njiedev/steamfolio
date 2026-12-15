import { steamfolioConfig } from "../../steamfolio.config";
import { SharedFilesEmptyPage } from "../SharedFilesEmptyPage";

export default function VideosPage() {
  return <SharedFilesEmptyPage section="Videos" message={`${steamfolioConfig.profile.personaName} has no videos available for your viewing.`} />;
}
