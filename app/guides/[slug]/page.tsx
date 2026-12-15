import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { steamfolioConfig } from "../../../steamfolio.config";
import { GuideVoting } from "../../GuideVoting";

export function generateStaticParams() {
  return steamfolioConfig.guides.map((guide) => ({ slug: guide.slug }));
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { profile, guides } = steamfolioConfig;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();

  const previewImage = guide.image ?? "/steam-reference/steam-guide-default-image.png";

  return (
    <main className="guide-detail-page">
      <header className="steam-header artwork-global-header">
        <div className="steam-header-inner">
          <Link className="steam-logo" href="/" aria-label="Steam home"><img src="/steam-reference/7f0579a063c73126.svg" alt="STEAM" /></Link>
          <nav aria-label="Global Menu"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer">STORE</a><Link className="selected" href="/">COMMUNITY</Link><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">ABOUT</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">SUPPORT</a></nav>
          <div className="steam-account"><a className="install-steam" href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer"><span>Install Steam</span></a><a href="https://steamcommunity.com/login/home/" target="_blank" rel="noreferrer">sign in</a><i /><a className="language" href="https://store.steampowered.com/account/languagepreferences/" target="_blank" rel="noreferrer">language</a></div>
        </div>
      </header>

      <div className="guide-detail-shell">
        <nav className="guide-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">{profile.personaName}</Link>
          <span>&gt;</span>
          <Link href="/guides">Guides</Link>
          <span>&gt;</span>
          <strong>{guide.title}</strong>
        </nav>

        <section className="guide-detail-hero">
          <div className="guide-detail-rating"><Image src="/steam-reference/steam-guide-not-yet-large.png" alt="Not enough ratings" width={120} height={24} /><span>Not enough ratings</span></div>
          <div className="guide-detail-title-row">
            <Image className="guide-detail-preview" src={previewImage} alt={guide.title} width={74} height={74} />
            <div>
              <h1>{guide.title}</h1>
              <p className="guide-detail-author">By <Link href="/">{profile.personaName}</Link></p>
              <p className="guide-detail-summary">{guide.summary}</p>
            </div>
          </div>
          <div className="guide-detail-actions">
            <GuideVoting guideId={guide.slug} />
            <button type="button"><Image src="/steam-reference/guide-award-icon.svg" alt="" width={16} height={16} />Award</button>
            <button type="button"><i className="guide-icon guide-icon-favorite" />Favorite</button>
            <button type="button">Share</button>
            <button className="guide-report-button" type="button" aria-label="Report"><i className="guide-icon guide-icon-report" /></button>
          </div>
        </section>

        <div className="guide-detail-columns">
          <article className="guide-detail-body">
            {guide.sections.map((section) => (
              <section className="guide-section" id={section.id} key={section.id}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}

            <section className="guide-comments">
              <h2>Comments</h2>
              <p>No comments yet.</p>
            </section>
          </article>

          <aside className="guide-detail-sidebar">
            <section className="guide-side-box">
              <h3>CREATED BY</h3>
              <Link className="guide-creator" href="/">
                <span className="guide-creator-avatar"><Image src={profile.avatarSmall ?? profile.avatar} alt={profile.personaName} width={40} height={40} /></span>
                <span><strong>{profile.personaName}</strong><small>{profile.status}</small></span>
              </Link>
              <dl className="guide-meta-list">
                <div><dt>Created</dt><dd>{guide.createdAt ?? "2026"}</dd></div>
              </dl>
            </section>

            <section className="guide-side-box">
              <h3>Guide Index</h3>
              <nav className="guide-index-links">
                {guide.sections.map((section) => (
                  <a href={`#${section.id}`} key={section.id}>{section.title}</a>
                ))}
              </nav>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
