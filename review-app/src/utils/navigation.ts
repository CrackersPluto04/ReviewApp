/** One of the app's main destinations, shown in the header (medium and large screens) and the bottom bar (small). */
export interface NavDestination {
    label: string;
    to: string;
    /** Whether this destination is the open page, so it can be highlighted. */
    active: (pathname: string, search: URLSearchParams) => boolean;
}

/**
 * The main destinations, in display order. The header and the bottom navigation both read them, so they always
 * mark the same page. A bare `/discover` is the movie list (the discover page's default type).
 */
export const NAV_LINKS: NavDestination[] = [
    { label: 'Home', to: '/home', active: p => p === '/home' },
    { label: 'Movies', to: '/discover?type=movie', active: (p, s) => p === '/discover' && (s.get('type') ?? 'movie') === 'movie' },
    { label: 'Series', to: '/discover?type=series', active: (p, s) => p === '/discover' && s.get('type') === 'series' },
    { label: 'Music', to: '/discover/music', active: p => p === '/discover/music' },
];

/**
 * The base path of a user's profile (its tabs are below it).
 * @param username The profile's username; encoded, since usernames are part of the URL.
 * @returns `/profile/{username}`.
 */
export function profilePath(username: string): string {
    return `/profile/${encodeURIComponent(username)}`;
}

/**
 * Whether the open page is a user's own profile (any of its tabs), for the bottom navigation's Profile item.
 * Another user's profile is not "Profile".
 * @param pathname The current path.
 * @param username The logged-in user's username.
 * @returns `true` on `/profile/{username}` and its tabs.
 */
export function isOwnProfile(pathname: string, username: string): boolean {
    const base = profilePath(username);
    return pathname === base || pathname.startsWith(`${base}/`);
}
