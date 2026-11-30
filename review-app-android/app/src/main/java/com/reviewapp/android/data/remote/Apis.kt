package com.reviewapp.android.data.remote

import com.reviewapp.android.data.remote.dto.AchievementDto
import com.reviewapp.android.data.remote.dto.AddMediaRequest
import com.reviewapp.android.data.remote.dto.AverageScoreResponse
import com.reviewapp.android.data.remote.dto.ChangeEmailRequest
import com.reviewapp.android.data.remote.dto.ChangePasswordRequest
import com.reviewapp.android.data.remote.dto.CollectionDto
import com.reviewapp.android.data.remote.dto.CollectionMembershipDto
import com.reviewapp.android.data.remote.dto.CollectionWithMediasDto
import com.reviewapp.android.data.remote.dto.CreateCollectionRequest
import com.reviewapp.android.data.remote.dto.CreateReplyRequest
import com.reviewapp.android.data.remote.dto.CurrentPasswordRequest
import com.reviewapp.android.data.remote.dto.FeedReviewDto
import com.reviewapp.android.data.remote.dto.LoginRequest
import com.reviewapp.android.data.remote.dto.LoginResponse
import com.reviewapp.android.data.remote.dto.MediaDto
import com.reviewapp.android.data.remote.dto.MediaReviewDto
import com.reviewapp.android.data.remote.dto.MessageResponse
import com.reviewapp.android.data.remote.dto.NotificationPageDto
import com.reviewapp.android.data.remote.dto.PagedResponse
import com.reviewapp.android.data.remote.dto.PlanDto
import com.reviewapp.android.data.remote.dto.ProfileReviewDto
import com.reviewapp.android.data.remote.dto.RecognitionAllowanceDto
import com.reviewapp.android.data.remote.dto.RecognitionItemsDto
import com.reviewapp.android.data.remote.dto.RecognitionResponseDto
import com.reviewapp.android.data.remote.dto.SubscriptionRedirectRequest
import com.reviewapp.android.data.remote.dto.SubscriptionStatusDto
import com.reviewapp.android.data.remote.dto.SubscriptionUrlDto
import com.reviewapp.android.data.remote.dto.RegisterRequest
import com.reviewapp.android.data.remote.dto.ReorderMediaRequest
import com.reviewapp.android.data.remote.dto.ReplyContextDto
import com.reviewapp.android.data.remote.dto.ReplyDto
import com.reviewapp.android.data.remote.dto.ReplyPageDto
import com.reviewapp.android.data.remote.dto.ReviewCheckResponse
import com.reviewapp.android.data.remote.dto.ReviewDetailDto
import com.reviewapp.android.data.remote.dto.ReviewMediaRequest
import com.reviewapp.android.data.remote.dto.SecurityStatusDto
import com.reviewapp.android.data.remote.dto.SetSeenRequest
import com.reviewapp.android.data.remote.dto.SyncChangesDto
import com.reviewapp.android.data.remote.dto.SyncVisibleDto
import com.reviewapp.android.data.remote.dto.SyncVisibleRequest
import com.reviewapp.android.data.remote.dto.TwoFactorLoginRequest
import com.reviewapp.android.data.remote.dto.TwoFactorResendRequest
import com.reviewapp.android.data.remote.dto.TwoFactorCodeRequest
import com.reviewapp.android.data.remote.dto.UnseenCountDto
import com.reviewapp.android.data.remote.dto.UpdateCollectionRequest
import com.reviewapp.android.data.remote.dto.UserCompactDto
import com.reviewapp.android.data.remote.dto.UserDto
import com.reviewapp.android.data.remote.dto.UserProfileDto
import com.reviewapp.android.data.remote.dto.UserStatsDto
import com.reviewapp.android.data.remote.dto.UserUpdateRequest
import okhttp3.MultipartBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

// One interface per API controller, paths are relative to BuildConfig.API_BASE_URL (".../api/").

/** The offline sync: pushing queued changes, the changes feed and the visibility check. Not Premium-gated, so changes made offline still arrive after Premium lapses. */
interface SyncApi {
    @GET("Sync/changes")
    suspend fun changes(
        @Query("since") since: Long,
        @Query("syncedAt") syncedAt: String?,
        @Query("continued") continued: Boolean,
        @Query("limit") limit: Int,
    ): SyncChangesDto

    @POST("Sync/visible")
    suspend fun visible(@Body body: SyncVisibleRequest): SyncVisibleDto

    @POST("Sync/push")
    suspend fun push(@Body body: com.reviewapp.android.data.remote.dto.SyncPushRequest): com.reviewapp.android.data.remote.dto.SyncPushResponse
}

/** Registration, login (with the second step of a 2FA login), logout and the session check. The session is a cookie, handled by the cookie jar. */
interface AuthApi {
    @POST("Auth/register")
    suspend fun register(@Body body: RegisterRequest): MessageResponse

    @POST("Auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @POST("Auth/login/2fa")
    suspend fun loginTwoFactor(@Body body: TwoFactorLoginRequest): LoginResponse

    @POST("Auth/login/2fa/resend")
    suspend fun resendTwoFactorCode(@Body body: TwoFactorResendRequest): MessageResponse

    @POST("Auth/logout")
    suspend fun logout(): MessageResponse

    @GET("Auth/check-auth")
    suspend fun checkAuth(): UserDto

    /** Revokes every session, this one included (the response deletes the cookie). */
    @POST("Auth/logout-all")
    suspend fun logoutAll(): MessageResponse
}

/** Title details, search and discovery for movies, series (TMDb) and music (Spotify). Rate limited by the API to protect the source quotas. */
interface MediaApi {
    @GET("Media/media/{mediaType}/{externalApiId}")
    suspend fun getMedia(
        @Path("mediaType") mediaType: Int,
        @Path("externalApiId") externalApiId: String,
    ): MediaDto

    /** Up to 5 movies + 5 series + 5 tracks, always a single page. */
    @GET("Media/search/all")
    suspend fun searchAll(@Query("query") query: String): PagedResponse<MediaDto>

    /** [type] is `movie`, `series` or `music`. */
    @GET("Media/search/{type}")
    suspend fun search(
        @Path("type") type: String,
        @Query("query") query: String,
        @Query("page") page: Int,
    ): PagedResponse<MediaDto>

    /** [type] is `movie` or `series`. */
    @GET("Media/discover/{type}")
    suspend fun discoverTmdb(
        @Path("type") type: String,
        @Query("page") page: Int,
        @Query("sortBy") sortBy: String,
        @Query("year") year: Int?,
        @Query("withGenres") withGenres: String?,
        @Query("minRuntime") minRuntime: Int?,
        @Query("maxRuntime") maxRuntime: Int?,
    ): PagedResponse<MediaDto>

    /** [year] is `YYYY` or `YYYY-YYYY`. */
    @GET("Media/discover/music")
    suspend fun discoverMusic(
        @Query("page") page: Int,
        @Query("genre") genre: String,
        @Query("year") year: String?,
        @Query("market") market: String,
    ): PagedResponse<MediaDto>
}

/** Reviews: the lists on media pages and the home feed, the user's own review of a title and the writes. At most one review per user and title. */
interface ReviewApi {
    @GET("Review/recent")
    suspend fun getRecent(@Query("count") count: Int): List<FeedReviewDto>

    @GET("Review/media/{mediaType}/{externalApiId}")
    suspend fun getMediaReviews(
        @Path("mediaType") mediaType: Int,
        @Path("externalApiId") externalApiId: String,
        @Query("page") page: Int,
        @Query("sortBy") sortBy: String,
        @Query("minScore") minScore: Double,
        @Query("maxScore") maxScore: Double,
        @Query("hasWrittenText") hasWrittenText: Boolean,
    ): PagedResponse<MediaReviewDto>

    @GET("Review/stats/average-score")
    suspend fun getAverageScore(
        @Query("externalApiId") externalApiId: String,
        @Query("mediaType") mediaType: Int,
    ): AverageScoreResponse

    /** The current user's own review of a media. */
    @GET("Review/check")
    suspend fun checkReview(
        @Query("externalApiId") externalApiId: String,
        @Query("mediaType") mediaType: Int,
    ): ReviewCheckResponse

    @POST("Review")
    suspend fun createReview(@Body body: ReviewMediaRequest): MessageResponse

    /** Finds the review by media + current user, not by id. */
    @PUT("Review")
    suspend fun editReview(@Body body: ReviewMediaRequest): MessageResponse

    /** One review with its author; hidden ones (private, followers only) are a 404. */
    @GET("Review/{id}")
    suspend fun getReview(@Path("id") id: Int): ReviewDetailDto

    @DELETE("Review/{id}")
    suspend fun deleteReview(@Path("id") id: Int)
}

/** Profiles, user search, the logged-in user's account changes and the content shown on profiles. */
interface UserApi {
    /** Up to 10 users whose name contains [query]. */
    @GET("User/search")
    suspend fun search(@Query("q") query: String): List<UserCompactDto>

    @GET("User/{username}")
    suspend fun getProfile(@Path("username") username: String): UserProfileDto

    /** The Overview tab's summary, counted with the same visibility rules as [getReviews] and [getCollections]. */
    @GET("User/{username}/stats")
    suspend fun getStats(@Path("username") username: String): UserStatsDto

    @PATCH("User/me")
    suspend fun updateMe(@Body body: UserUpdateRequest): MessageResponse

    /** Only stores the new address as pending and emails it a confirmation link. */
    @PUT("User/me/email")
    suspend fun changeEmail(@Body body: ChangeEmailRequest): MessageResponse

    /** Logs out every other session; this response carries a fresh cookie for this one. */
    @PUT("User/me/password")
    suspend fun changePassword(@Body body: ChangePasswordRequest): MessageResponse

    /** Only the reviews the caller may see (owner: all, follower: public + followers only, others: public). */
    @GET("User/{username}/reviews")
    suspend fun getReviews(
        @Path("username") username: String,
        @Query("page") page: Int,
        @Query("sortBy") sortBy: String,
        @Query("minScore") minScore: Double,
        @Query("maxScore") maxScore: Double,
        @Query("hasWrittenText") hasWrittenText: Boolean,
    ): PagedResponse<ProfileReviewDto>

    /** Same visibility rules as [getReviews]. */
    @GET("User/{username}/collections")
    suspend fun getCollections(
        @Path("username") username: String,
        @Query("sortBy") sortBy: String,
    ): List<CollectionDto>

    @GET("User/{username}/followers")
    suspend fun getFollowers(@Path("username") username: String): List<UserCompactDto>

    @GET("User/{username}/following")
    suspend fun getFollowing(@Path("username") username: String): List<UserCompactDto>
}

/** Following, unfollowing and removing a follower; all act as the logged-in user. */
interface FollowerApi {
    @POST("Follower/{userId}/follow")
    suspend fun follow(@Path("userId") userId: Int)

    @DELETE("Follower/{userId}/unfollow")
    suspend fun unfollow(@Path("userId") userId: Int)

    /** Removes someone who follows the current user. */
    @DELETE("Follower/{userId}/remove")
    suspend fun removeFollower(@Path("userId") userId: Int)
}

/** Collections and their titles. The default Favourites collection cannot be renamed, edited or deleted. */
interface CollectionApi {
    /** Every media in the current user's collections. */
    @GET("Collection/me/memberships")
    suspend fun getMemberships(): List<CollectionMembershipDto>

    @GET("Collection/{id}")
    suspend fun getCollection(@Path("id") id: Int): CollectionWithMediasDto

    @POST("Collection")
    suspend fun create(@Body body: CreateCollectionRequest): CollectionDto

    /** The response's `isDefault` and `mediaCount` aren't reliable, keep the old values. */
    @PUT("Collection")
    suspend fun update(@Body body: UpdateCollectionRequest): CollectionDto

    @DELETE("Collection/{id}")
    suspend fun delete(@Path("id") id: Int)

    @POST("Collection/{id}/media")
    suspend fun addMedia(@Path("id") id: Int, @Body body: AddMediaRequest)

    @DELETE("Collection/{id}/media/{mediaType}-{externalApiId}")
    suspend fun removeMedia(
        @Path("id") id: Int,
        @Path("mediaType") mediaType: Int,
        @Path("externalApiId") externalApiId: String,
    )

    /** Moves one item, the API shifts the others. */
    @PUT("Collection/{id}/reorder")
    suspend fun reorder(@Path("id") id: Int, @Body body: ReorderMediaRequest)
}

/** Reply threads of reviews, at most three layers deep. A reply follows its review's visibility. */
interface ReviewReplyApi {
    /** Oldest first; [parentReplyId] null lists the replies to the review, otherwise that reply's children. */
    @GET("ReviewReply")
    suspend fun getReplies(
        @Query("reviewId") reviewId: Int,
        @Query("parentReplyId") parentReplyId: Int?,
        @Query("afterId") afterId: Int?,
        @Query("pageSize") pageSize: Int,
    ): ReplyPageDto

    /** A reply and its parent (if it's a reply to a reply); deleted or hidden ones are a 404. */
    @GET("ReviewReply/{id}")
    suspend fun getReplyContext(@Path("id") id: Int): ReplyContextDto

    @POST("ReviewReply")
    suspend fun create(@Body body: CreateReplyRequest): ReplyDto

    /** Soft delete, only the author's own reply. */
    @DELETE("ReviewReply/{id}")
    suspend fun delete(@Path("id") id: Int)
}

/** Only the current user's notifications; someone else's id is a 404. */
interface NotificationApi {
    /** [status] `all`/`seen`/`unseen`, [sort] `newest`/`oldest`; [afterId] is the last id of the previous page. */
    @GET("Notification")
    suspend fun getNotifications(
        @Query("status") status: String,
        @Query("sort") sort: String,
        @Query("afterId") afterId: Int?,
        @Query("pageSize") pageSize: Int,
    ): NotificationPageDto

    @GET("Notification/unseen-count")
    suspend fun getUnseenCount(): UnseenCountDto

    @PATCH("Notification/{id}/seen")
    suspend fun setSeen(@Path("id") id: Int, @Body body: SetSeenRequest)

    @POST("Notification/seen-all")
    suspend fun markAllSeen()

    @DELETE("Notification/{id}")
    suspend fun delete(@Path("id") id: Int)

    /** Deletes every seen notification. */
    @DELETE("Notification/seen")
    suspend fun deleteSeen()
}

/** Achievement progress. New unlocks arrive in the `X-Unlocked-Achievements` header of the request that earned them. */
interface AchievementApi {
    /** Every achievement card with the user's progress, public. */
    @GET("Achievement/{username}")
    suspend fun getAchievements(@Path("username") username: String): List<AchievementDto>
}

/**
 * The Premium subscription. Payment happens on the provider's pages in the browser: checkout and portal
 * return the URL to open, which sends the user back through `reviewapp://subscription/{result}`.
 */
interface SubscriptionApi {
    /** Anonymous. */
    @GET("Subscription/plan")
    suspend fun getPlan(): PlanDto

    @GET("Subscription/status")
    suspend fun getStatus(): SubscriptionStatusDto

    /** 400 when the user already has Premium. */
    @POST("Subscription/checkout")
    suspend fun startCheckout(@Body body: SubscriptionRedirectRequest): SubscriptionUrlDto

    /** The provider's page for payment details and invoices. */
    @POST("Subscription/portal")
    suspend fun openPortal(@Body body: SubscriptionRedirectRequest): SubscriptionUrlDto

    /** Stops the renewal, Premium stays until the period end. */
    @POST("Subscription/cancel")
    suspend fun cancel(): MessageResponse

    @POST("Subscription/resume")
    suspend fun resume(): MessageResponse

    /** Makes the API check with the payment provider (after returning from checkout). */
    @POST("Subscription/sync")
    suspend fun sync(): SubscriptionStatusDto
}

/**
 * Camera recognition (Premium, 402 for Free users except the allowance). Errors carry a `code`: `busy` (409),
 * `daily_limit` (429), `recognition_unavailable` / `source_unavailable` (503), `not_found` (404).
 */
interface RecognitionApi {
    /** Whether the feature is on and the daily allowance; also for Free users (premium = false). */
    @GET("Recognition/allowance")
    suspend fun getAllowance(): RecognitionAllowanceDto

    /** The photo (JPEG) in the multipart part "image". One paid AI call. */
    @Multipart
    @POST("Recognition")
    suspend fun recognize(@Part image: MultipartBody.Part): RecognitionResponseDto

    /** "Show more": the next items of a stored recognition, no new AI call. */
    @GET("Recognition/{id}/items")
    suspend fun getItems(@Path("id") id: String, @Query("offset") offset: Int, @Query("count") count: Int? = null): RecognitionItemsDto
}

/** Email verification, the pending email change and two-factor authentication of the current user. */
interface SecurityApi {
    @GET("Security/status")
    suspend fun getStatus(): SecurityStatusDto

    @DELETE("Security/pending-email")
    suspend fun cancelPendingEmail()

    /** 400 within a minute of the previous email. */
    @POST("Security/resend-verification")
    suspend fun resendVerification(): MessageResponse

    /** Emails a 6-digit code; needs a verified email. Calling it again sends a new code. */
    @POST("Security/2fa/enable/request")
    suspend fun requestEnableTwoFactor(@Body body: CurrentPasswordRequest): MessageResponse

    @POST("Security/2fa/enable/confirm")
    suspend fun confirmEnableTwoFactor(@Body body: TwoFactorCodeRequest): MessageResponse

    @POST("Security/2fa/disable/request")
    suspend fun requestDisableTwoFactor(@Body body: CurrentPasswordRequest): MessageResponse

    @POST("Security/2fa/disable/confirm")
    suspend fun confirmDisableTwoFactor(@Body body: TwoFactorCodeRequest): MessageResponse
}
