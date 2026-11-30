/** The media types the TMDb discover page browses. */
export type DiscoverType = 'movie' | 'series';

/** A choice of a filter select: the value sent to the API and the label shown. */
export type Option = { value: string; label: string };

/** TMDb's movie genres (`with_genres` IDs). Series have their own list: some IDs exist in only one of them. */
export const TMDB_MOVIE_GENRES: Option[] = [
    { value: '28', label: 'Action' },
    { value: '12', label: 'Adventure' },
    { value: '16', label: 'Animation' },
    { value: '35', label: 'Comedy' },
    { value: '80', label: 'Crime' },
    { value: '99', label: 'Documentary' },
    { value: '18', label: 'Drama' },
    { value: '10751', label: 'Family' },
    { value: '14', label: 'Fantasy' },
    { value: '36', label: 'History' },
    { value: '27', label: 'Horror' },
    { value: '10402', label: 'Music' },
    { value: '9648', label: 'Mystery' },
    { value: '10749', label: 'Romance' },
    { value: '878', label: 'Sci-Fi' },
    { value: '10770', label: 'TV Movie' },
    { value: '53', label: 'Thriller' },
    { value: '10752', label: 'War' },
    { value: '37', label: 'Western' },
];

/** TMDb's series genres (`with_genres` IDs). */
export const TMDB_SERIES_GENRES: Option[] = [
    { value: '10759', label: 'Action & Adventure' },
    { value: '16', label: 'Animation' },
    { value: '35', label: 'Comedy' },
    { value: '80', label: 'Crime' },
    { value: '99', label: 'Documentary' },
    { value: '18', label: 'Drama' },
    { value: '10751', label: 'Family' },
    { value: '10762', label: 'Kids' },
    { value: '9648', label: 'Mystery' },
    { value: '10763', label: 'News' },
    { value: '10764', label: 'Reality' },
    { value: '10765', label: 'Sci-Fi & Fantasy' },
    { value: '10766', label: 'Soap' },
    { value: '10767', label: 'Talk' },
    { value: '10768', label: 'War & Politics' },
    { value: '37', label: 'Western' },
];

/** The default sort of both discover lists; the home page's popular rows use it too. */
export const DEFAULT_SORT = 'popularity.desc';

/**
 * TMDb's `sort_by` keys for dates and titles differ between movies and series (`primary_release_date` / `title`
 * vs `first_air_date` / `name`); the popularity keys are shared. Each entry is the movie key and its series key.
 */
const SORT_PAIRS: [label: string, movie: string, series: string][] = [
    ['Most popular', 'popularity.desc', 'popularity.desc'],
    ['Least popular', 'popularity.asc', 'popularity.asc'],
    ['Newest releases', 'primary_release_date.desc', 'first_air_date.desc'],
    ['Oldest releases', 'primary_release_date.asc', 'first_air_date.asc'],
    ['A-Z', 'title.asc', 'name.asc'],
    ['Z-A', 'title.desc', 'name.desc'],
];

/**
 * The sort choices of one media type, with that type's TMDb keys.
 * @param type Movie or series.
 * @returns The options in display order.
 */
export function sortOptions(type: DiscoverType): Option[] {
    return SORT_PAIRS.map(([label, movie, series]) => ({ label, value: type === 'movie' ? movie : series }));
}

/**
 * The genres of one media type.
 * @param type Movie or series.
 * @returns TMDb's genre list of that type.
 */
export function genreOptions(type: DiscoverType): Option[] {
    return type === 'movie' ? TMDB_MOVIE_GENRES : TMDB_SERIES_GENRES;
}

/** The type-specific filters of the TMDb discover page. */
export type TypedFilters = { sortBy: string; withGenres: string };

/**
 * Carries the sort and genre over to the other media type, so switching between movies and series keeps the
 * user's choice where the other type has an equivalent: a sort becomes the same order with the other type's
 * key, a genre stays when the other list has the same ID (e.g. Drama) and is dropped otherwise (e.g. Horror).
 * An unknown sort falls back to {@link DEFAULT_SORT}.
 * @param filters The current sort and genre.
 * @param to The type being switched to.
 * @returns The sort and genre to use for `to`.
 */
export function switchDiscoverType(filters: TypedFilters, to: DiscoverType): TypedFilters {
    const pair = SORT_PAIRS.find(([, movie, series]) => filters.sortBy === movie || filters.sortBy === series);
    const sortBy = pair ? (to === 'movie' ? pair[1] : pair[2]) : DEFAULT_SORT;
    const withGenres = genreOptions(to).some(g => g.value === filters.withGenres) ? filters.withGenres : '';
    return { sortBy, withGenres };
}

/** Hand-written labels of the genre seeds that don't read well just capitalised. */
const GENRE_LABELS: Record<string, string> = { 'alt-rock': 'Alt rock', edm: 'EDM', 'r-n-b': 'R&B' };

/**
 * The genres the API's music discovery accepts (Spotify genre seeds), with readable labels: the seed
 * capitalised, or spelled out where it is an abbreviation or a slug.
 */
export const SPOTIFY_GENRES: Option[] = [
    'acoustic', 'afrobeat', 'alt-rock', 'alternative', 'ambient', 'anime',
    'classical', 'country', 'dance', 'edm', 'hip-hop', 'indie', 'jazz',
    'k-pop', 'metal', 'pop', 'r-n-b', 'rock', 'synth-pop', 'techno',
].map(value => ({ value, label: GENRE_LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1) }));

/** The default genre and market of music discovery; the home page's popular music row uses them too. */
export const DEFAULT_MUSIC_GENRE = 'pop';
export const DEFAULT_MARKET = 'US';

/** The Spotify markets offered (ISO 3166-1 alpha-2 country codes). */
export const SPOTIFY_MARKETS = [
    'US', 'GB', 'CA', 'DE', 'FR', 'IT', 'ES', 'AU', 'BR', 'MX',
    'JP', 'KR', 'SE', 'NL', 'RU', 'IN', 'ZA', 'AR', 'BE', 'CH',
    'HU', 'RO', 'PL', 'AT', 'GR',
];

/**
 * A market's country name (e.g. `HU` = "Hungary"), in English like the rest of the UI (the browser's locale
 * would put a Hungarian name into an English page), falling back to the code where `Intl.DisplayNames` is
 * missing or doesn't know it.
 * @param code An ISO 3166-1 alpha-2 country code.
 * @returns The name to show.
 */
export function marketName(code: string): string {
    try {
        return new Intl.DisplayNames('en', { type: 'region' }).of(code) ?? code;
    } catch {
        return code;
    }
}

/** The applied filters of the movie / series discover page, as read from its URL (empty = not set). */
export type DiscoverFilters = { sortBy: string; year: string; withGenres: string; minRuntime: string; maxRuntime: string };

/**
 * How many movie / series discover filters differ from the defaults, for the "Filters" button of smaller screens:
 * a sort order other than {@link DEFAULT_SORT}, and each of year, genre and the two runtimes that is set.
 * @param filters The applied filters.
 * @returns The count of active filters.
 */
export function countDiscoverFilters(filters: DiscoverFilters): number {
    return (filters.sortBy && filters.sortBy !== DEFAULT_SORT ? 1 : 0)
        + [filters.year, filters.withGenres, filters.minRuntime, filters.maxRuntime].filter(Boolean).length;
}

/** The applied filters of music discovery: genre, market and the two ends of the year range. */
export type MusicFilters = { genre: string; market: string; fromYear: string; toYear: string };

/**
 * How many music discover filters differ from the defaults: a genre other than {@link DEFAULT_MUSIC_GENRE}, a
 * market other than {@link DEFAULT_MARKET}, and each end of the year range that is set.
 * @param filters The applied filters.
 * @returns The count of active filters.
 */
export function countMusicFilters(filters: MusicFilters): number {
    return (filters.genre && filters.genre !== DEFAULT_MUSIC_GENRE ? 1 : 0)
        + (filters.market && filters.market !== DEFAULT_MARKET ? 1 : 0)
        + [filters.fromYear, filters.toYear].filter(Boolean).length;
}
