import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageContainer } from './components/PageContainer';
import { lazy, ReactNode, Suspense } from 'preact/compat';
import { ThemeModeProvider } from './theme/ThemeModeContext';
import { SearchPage } from './pages/SearchPage';
import { MediaReviewPage } from './pages/MediaReviewPage';
import { ScrollToTop } from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { DiscoverPage } from './pages/DiscoverPage';
import { DiscoverMusicPage } from './pages/DiscoverMusicPage';
import { ProfileLayout } from './pages/ProfileLayout';
import { CollectionsTab } from './components/CollectionsTab';
import { ReviewsTab } from './components/ReviewsTab';
import { OverviewTab } from './components/OverviewTab';
import { AchievementsTab } from './components/AchievementsTab';
import { AchievementToastProvider } from './context/AchievementToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { ReviewPage } from './pages/ReviewPage';
import { EmailLinkPage } from './pages/EmailLinkPage';
import { PremiumPage } from './pages/PremiumPage';
import { SubscriptionReturnPage } from './pages/SubscriptionReturnPage';
import { PremiumUpsellProvider } from './context/PremiumUpsellContext';
import { RecognitionPage } from './pages/RecognitionPage';

/**
 * The theme preview page, loaded on demand in development only: `import.meta.env.DEV` is a build-time constant,
 * so a production build drops the import and the page with it.
 */
const ThemePreviewPage = import.meta.env.DEV
	? lazy(() => import('./pages/dev/ThemePreviewPage').then(m => ({ default: m.ThemePreviewPage })))
	: null;

type AppProvidersProps = {
	children: ReactNode;
};

/**
 * The global providers that need no router: the theme (`ThemeModeProvider`: the System / Light / Dark preference
 * and the MUI theme built from it), then auth, the notification count and the achievement toasts. The order
 * matters: the notification provider reads the auth state, so it sits inside `AuthProvider`. Exported separately
 * from `App` so tests can mount the app under their own router.
 */
export function AppProviders({ children }: AppProvidersProps) {
	return <ThemeModeProvider>
		<AuthProvider>
			<NotificationProvider>
				<AchievementToastProvider>
					{children}
				</AchievementToastProvider>
			</NotificationProvider>
		</AuthProvider>
	</ThemeModeProvider>
}

/**
 * The route table, with the providers that need the router (the Premium upsell dialog navigates to the plans
 * page). Most pages are wrapped in `PageContainer` for the shared header and footer; the profile is a layout
 * route whose tabs render in `ProfileLayout`'s `Outlet`, and the overview tab is still a placeholder. Unknown
 * paths go to `/home`.
 */
export function AppRoutes() {
	return <PremiumUpsellProvider>
		<ScrollToTop />

		<Routes>
			<Route path="/login" element={
				<PageContainer>
					<LoginPage />
				</PageContainer>
			} />

			<Route path="/home" element={
				<PageContainer>
					<HomePage />
				</PageContainer>
			} />

			<Route path="/search" element={
				<PageContainer>
					<SearchPage />
				</PageContainer>
			} />

			<Route path="/discover" element={
				<PageContainer>
					<DiscoverPage />
				</PageContainer>
			} />

			<Route path="/discover/music" element={
				<PageContainer>
					<DiscoverMusicPage />
				</PageContainer>
			} />

			<Route path="/media/:mediaType/:externalApiId" element={
				<PageContainer>
					<MediaReviewPage />
				</PageContainer>
			} />

			<Route path="/review/:reviewId" element={
				<PageContainer>
					<ReviewPage />
				</PageContainer>
			} />

			{/* Landing pages of the links in account emails */}
			<Route path="/verify-email" element={
				<PageContainer>
					<EmailLinkPage mode="verify" />
				</PageContainer>
			} />

			<Route path="/confirm-email-change" element={
				<PageContainer>
					<EmailLinkPage mode="change" />
				</PageContainer>
			} />

			<Route path="/profile/:username" element={
				<PageContainer>
					<ProfileLayout />
				</PageContainer>
			}>
				{/* Nested routes for the profile layout */}
				<Route index element={<Navigate to="overview" replace />} />

				<Route path="overview" element={<OverviewTab />} />
				<Route path="reviews" element={<ReviewsTab />} />
				<Route path="collections" element={<CollectionsTab />} />
				<Route path="achievements" element={<AchievementsTab />} />
			</Route>

			<Route path="/premium" element={
				<PageContainer>
					<PremiumPage />
				</PageContainer>
			} />

			{/* Camera recognition (Premium; the page shows the upsell to Free users) */}
			<Route path="/recognize" element={
				<PageContainer>
					<RecognitionPage />
				</PageContainer>
			} />

			{/* Where the payment provider sends the user back after checkout */}
			<Route path="/subscription/return" element={
				<PageContainer>
					<SubscriptionReturnPage />
				</PageContainer>
			} />

			{/* The theme preview exists only in development builds (see ThemePreviewPage) */}
			{ThemePreviewPage && <Route path="/dev/theme" element={
				<PageContainer>
					<Suspense fallback={null}><ThemePreviewPage /></Suspense>
				</PageContainer>
			} />}

			<Route path="*" element={<Navigate to="/home" replace />} />
		</Routes>
	</PremiumUpsellProvider>
}

/** The application root: the global providers and the browser router with the routes. */
export function App() {
	return <AppProviders>
		<BrowserRouter>
			<AppRoutes />
		</BrowserRouter>
	</AppProviders>
}
