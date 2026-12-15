export interface SteamfolioBackground {
  type: "video" | "image" | "none";
  webm?: string;
  mp4?: string;
  poster?: string;
  image?: string;
}

export interface SteamfolioFavoriteBadge {
  title: string;
  subtitle: string;
  icon: string;
  url?: string;
}

export interface SteamfolioSocial {
  label: string;
  url: string;
}

export interface SteamfolioProject {
  name: string;
  description: string;
  repositoryUrl: string | null;
  homepageUrl?: string | null;
  videoUrl?: string | null;
  commitTotal?: number | null;
  artwork?: string;
  artworkFit?: "cover" | "contain";
}

export interface SteamfolioBadge {
  id: string;
  name: string;
  description: string;
  image: string;
  status: string;
  url?: string;
  rarity: number;
}

export interface SteamfolioGroup {
  name: string;
  members: string;
  image: string;
  url: string;
}

export interface SteamfolioFriend {
  name: string;
  status: string;
  level: string;
  avatar: string;
  url: string;
}

export interface SteamfolioComment {
  name: string;
  date: string;
  text: string;
  avatar: string;
  url: string;
}

export interface SteamfolioArtwork {
  id: number;
  title: string;
  description?: string;
  image: string;
  url?: string;
}

export interface SteamfolioGuideSection {
  id: string;
  title: string;
  body: string;
}

export interface SteamfolioGuide {
  slug: string;
  title: string;
  summary: string;
  image?: string;
  createdAt?: string;
  sections: SteamfolioGuideSection[];
}

export interface SteamfolioConfig {
  site: {
    url?: string;
    description: string;
  };
  profile: {
    steamUrl: string;
    personaName: string;
    previousNames: string[];
    country: string;
    countryFlag?: string;
    bio: string;
    status: string;
    level: number;
    xp: number;
    xpToNextLevel: number;
    avatar: string;
    avatarSmall?: string;
    avatarFrame?: string | null;
    background: SteamfolioBackground;
    favoriteBadge?: SteamfolioFavoriteBadge | null;
    socials: SteamfolioSocial[];
  };
  github: {
    username: string;
    maxRecentPushes?: number;
  };
  counts?: {
    projects?: number;
    reviews?: number;
    artwork?: number;
    groups?: number;
    friends?: number;
  };
  projects: SteamfolioProject[];
  badges: SteamfolioBadge[];
  groups: SteamfolioGroup[];
  friends: SteamfolioFriend[];
  comments: SteamfolioComment[];
  artworks: SteamfolioArtwork[];
  guides: SteamfolioGuide[];
}
