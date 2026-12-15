import Image from "next/image";
import Link from "next/link";
import { steamfolioConfig } from "../steamfolio.config";
import { SharedFilesSidebar } from "./SharedFilesSidebar";

export function GuidesListing() {
  const { profile, guides } = steamfolioConfig;

  return (
    <div className="sharedfiles-browser">
      <SharedFilesSidebar section="guides" />
      <section className="sharedfiles-list-column">
        {guides.length === 0 ? (
          <div className="sharedfiles-inventory-empty">No matching files were found for {profile.personaName}.</div>
        ) : (
          <>
            <div className="sharedfiles-paging"><span>Showing 1-{guides.length} of {guides.length} entries</span></div>

            {guides.map((guide) => {
              const previewImage = guide.image ?? "/steam-reference/steam-guide-default-image.png";
              return (
                <article className="steam-guide-card" key={guide.slug}>
                  <Image className="steam-guide-card-blur" src={previewImage} alt="" width={256} height={256} />
                  <Link className="steam-guide-card-link" href={`/guides/${guide.slug}`}>
                    <span className="steam-guide-preview">
                      <Image src={previewImage} alt={guide.title} width={100} height={100} />
                    </span>
                    <span className="steam-guide-card-details">
                      <Image className="steam-guide-card-rating" src="/steam-reference/steam-guide-not-yet.png" alt="Not enough ratings" width={81} height={14} />
                      <span className="steam-guide-card-title">{guide.title}</span>
                      <span className="steam-guide-card-author">by&nbsp; <span>{profile.personaName}</span></span>
                    </span>
                  </Link>
                </article>
              );
            })}

            <div className="sharedfiles-paging sharedfiles-paging-bottom"><span>Per page: <strong>9</strong> <a href="#18">18</a> <a href="#30">30</a></span></div>
          </>
        )}
      </section>
    </div>
  );
}
