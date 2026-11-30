import { useEffect, useMemo, useState } from "preact/hooks";
import { useParams, useSearchParams } from "react-router-dom";
import { Box, Button, LinearProgress, Skeleton, Typography } from "@mui/material";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import { achievementService } from "../services/AchievementService";
import { AchievementDto } from "../types/types";
import { AchievementSort, AchievementStatus, CATEGORY_OPTIONS, SORT_OPTIONS, STATUS_OPTIONS, filterAndSortAchievements, unlockedTierCount } from "../utils/achievements";
import { AchievementCard } from "./AchievementCard";
import { AchievementFilterBar } from "./AchievementFilterBar";
import { EmptyState, LoadError } from "./StatusStates";
import { CollapsibleFilters } from "./CollapsibleFilters";

/** Cards of at least 200 px, as many as fit; two on phones, where 200 px would leave one card per row. */
const CARD_COLUMNS = { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(200px, 1fr))' };

/**
 * The achievements tab of a profile (`/profile/:username/achievements`, public). It loads every achievement
 * once and filters and sorts client-side, because the list is small. While loading it shows card placeholders, a
 * failure offers Retry, and the header shows how many tiers are earned with a progress bar. The filter state (`status` and `category`,
 * both repeatable, and `sort`) lives in the URL so it can be linked; chip clicks replace the history entry
 * instead of adding one each. On smaller screens the filters collapse (`CollapsibleFilters`), the button counting
 * the selected chips and a changed sort.
 */
export function AchievementsTab() {
    const { username } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();

    const [achievements, setAchievements] = useState<AchievementDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [attempt, setAttempt] = useState(0);

    // Values in the URL that are not known options are ignored
    const statuses = searchParams.getAll('status')
        .filter((s): s is AchievementStatus => STATUS_OPTIONS.some(o => o.value === s));
    const categories = searchParams.getAll('category')
        .filter(c => CATEGORY_OPTIONS.includes(c));
    const sortParam = searchParams.get('sort');
    const sort: AchievementSort = SORT_OPTIONS.some(o => o.value === sortParam) ? sortParam as AchievementSort : 'default';

    useEffect(() => {
        const fetchAchievements = async () => {
            if (!username) return;
            setLoading(true);
            setErrorMessage('');

            const result = await achievementService.getUserAchievements(username);
            if (result.success)
                setAchievements(result.data ?? []);
            else {
                setAchievements([]);
                setErrorMessage(result.message);
            }

            setLoading(false);
        };

        fetchAchievements();
    }, [username, attempt]);

    // Filtering is client-side, the whole list is small
    const filterKey = searchParams.toString();
    const visibleAchievements = useMemo(
        () => filterAndSortAchievements(achievements, statuses, categories, sort),
        [achievements, filterKey]
    );

    const earnedTiers = achievements.reduce((sum, a) => sum + unlockedTierCount(a), 0);
    const totalTiers = achievements.reduce((sum, a) => sum + a.tiers.length, 0);

    // Toggles one value of a repeatable URL param, replace so every chip click isn't a history entry
    const toggleParam = (key: string, value: string) => {
        setSearchParams(prev => {
            const newParams = new URLSearchParams(prev);
            const values = newParams.getAll(key);

            newParams.delete(key);
            const nextValues = values.includes(value) ? values.filter(v => v !== value) : [...values, value];
            nextValues.forEach(v => newParams.append(key, v));

            return newParams;
        }, { replace: true });
    };

    const handleSortChange = (newSort: AchievementSort) => {
        setSearchParams(prev => {
            const newParams = new URLSearchParams(prev);
            if (newSort === 'default') newParams.delete('sort');
            else newParams.set('sort', newSort);
            return newParams;
        }, { replace: true });
    };

    const handleReset = () => {
        setSearchParams({}, { replace: true });
    };

    return <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 2.5 }}>
            <Typography variant="h4" component="h2">
                Achievements
            </Typography>

            {!loading && totalTiers > 0 && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexGrow: 1, maxWidth: 360 }}>
                    <LinearProgress
                        variant="determinate"
                        value={earnedTiers / totalTiers * 100}
                        aria-label="Tiers earned"
                        sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
                    />
                    <Typography color="text.secondary" noWrap>
                        {earnedTiers} of {totalTiers} tiers earned
                    </Typography>
                </Box>
            )}
        </Box>

        <CollapsibleFilters activeCount={statuses.length + categories.length + (sort === 'default' ? 0 : 1)}>
            <AchievementFilterBar
                statuses={statuses}
                categories={categories}
                sort={sort}
                onToggleStatus={s => toggleParam('status', s)}
                onToggleCategory={c => toggleParam('category', c)}
                onSortChange={handleSortChange}
                onReset={handleReset}
            />
        </CollapsibleFilters>

        {loading ? (
            <Box role="status" aria-busy="true" aria-label="Loading achievements" sx={{ display: 'grid', gridTemplateColumns: CARD_COLUMNS, gap: 2 }}>
                {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} variant="rounded" height={260} sx={{ borderRadius: '14px' }} />)}
            </Box>
        ) : errorMessage ? (
            <LoadError message={errorMessage} onRetry={() => setAttempt(n => n + 1)} />
        ) : visibleAchievements.length === 0 ? (
            achievements.length === 0
                ? <EmptyState icon={EmojiEventsOutlinedIcon} title="No achievements yet." />
                : <EmptyState
                    icon={FilterAltOffOutlinedIcon}
                    title="No achievements match these filters."
                    action={<Button variant="outlined" onClick={handleReset}>Reset filters</Button>}
                />
        ) : (
            // Keyed by the filters so cards remount unflipped when the selection changes
            <Box
                key={filterKey}
                sx={{ display: 'grid', gridTemplateColumns: CARD_COLUMNS, gap: 2 }}
            >
                {visibleAchievements.map(a => (
                    <AchievementCard key={a.groupCode} achievement={a} />
                ))}
            </Box>
        )}
    </Box>
}
