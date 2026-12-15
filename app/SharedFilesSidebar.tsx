import Image from "next/image";

export function SharedFilesSidebar({ section }: { section: "guides" | "workshop" }) {
  const guides = section === "guides";

  return (
    <aside className="sharedfiles-sidebar">
      <section className="sharedfiles-side-panel sharedfiles-followers">
        <div><strong>0</strong><span>Followers</span></div>
        <p>Follow this user to see when they post new Steam Guides, create new Collections, or post items in the Steam Workshop.</p>
      </section>

      <section className="sharedfiles-side-panel sharedfiles-selector" aria-label="Workshop view">
        <a className="active" href="#items">Items</a>
        <a href="#favorited">Favorited</a>
      </section>

      <section className="sharedfiles-side-panel sharedfiles-about">
        <h2>{guides ? "ABOUT STEAM GUIDES" : "BROWSE THE WORKSHOP:"}</h2>
        <a href={guides ? "https://steamcommunity.com/guides/" : "https://steamcommunity.com/workshop/"} target="_blank" rel="noreferrer">
          <Image
            src={guides ? "/steam-reference/banner-browse-guides.jpg" : "/steam-reference/banner-browse-workshop.jpg"}
            alt={guides ? "Steam Guides" : "Steam Workshop"}
            width={241}
            height={64}
          />
        </a>
      </section>
    </aside>
  );
}
