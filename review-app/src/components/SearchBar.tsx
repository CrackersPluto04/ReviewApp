import { useEffect, useState } from 'preact/hooks';
import { Box, Button, InputAdornment, MenuItem, Select, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';

type SearchBarProps = {
    /** The media type selected at the start; follows later changes of the prop (e.g. the search page's tabs). */
    defaultType?: 'all' | 'movie' | 'series' | 'music';
    placeholder?: string;
    /** The text the field starts with; read once. */
    defaultQuery?: string;
    /** Shows the type dropdown. The search page leaves it out and picks the type with its tabs. */
    showTypeSelect?: boolean;
}

/**
 * The media search form, a `search` landmark. Submitting goes to `/search` (page 1) with the query and type;
 * blank input does nothing. On small screens the type dropdown takes its own row above the field.
 */
export function SearchBar({ defaultType = 'all', placeholder = "Search...", defaultQuery = "", showTypeSelect = false }: SearchBarProps) {
    const navigate = useNavigate();
    const [query, setQuery] = useState(defaultQuery);
    const [selectedType, setSelectedType] = useState(defaultType);

    useEffect(() => {
        setSelectedType(defaultType);
    }, [defaultType]);

    const handleSearch = (e: Event) => {
        e.preventDefault();
        if (!query.trim()) return;

        navigate(`/search?q=${encodeURIComponent(query)}&type=${selectedType}&page=1`);
    };

    return <Box component="form" role="search" onSubmit={handleSearch} sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: 1.5, width: '100%' }}>
        {showTypeSelect && (
            <Select
                value={selectedType}
                onChange={(e: any) => setSelectedType(e.target.value)}
                inputProps={{ 'aria-label': 'Media type' }}
                sx={{ minWidth: 130, flexShrink: 0, flexBasis: { xs: '100%', sm: 'auto' }, textAlign: 'left' }}
            >
                <MenuItem value="all">All media</MenuItem>
                <MenuItem value="movie">Movies</MenuItem>
                <MenuItem value="series">Series</MenuItem>
                <MenuItem value="music">Music</MenuItem>
            </Select>
        )}

        <TextField
            fullWidth
            variant="outlined"
            sx={{ flex: 1, minWidth: 0 }}
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            slotProps={{
                input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary' }} /></InputAdornment> },
                htmlInput: { 'aria-label': 'Search media', enterKeyHint: 'search' },
            }}
        />

        <Button type="submit" variant="contained" size="large" sx={{ flexShrink: 0 }}>
            Search
        </Button>
    </Box>
}
