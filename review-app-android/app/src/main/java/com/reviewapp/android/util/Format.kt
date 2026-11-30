package com.reviewapp.android.util

import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

/** The review score scale: 1 to 10 in steps of half a point, like the API and the web slider. */
const val MIN_SCORE = 1.0
const val MAX_SCORE = 10.0
const val SCORE_STEP = 0.5

/** Same thresholds and labels as the web app's review cards. */
enum class ScoreTier(val label: String) { Great("Great"), Mixed("Mixed"), Poor("Poor") }

/** The tier of a score: 7 and up is Great, 4 and up Mixed, below that Poor. */
fun scoreTier(score: Double): ScoreTier = when {
    score >= 7.0 -> ScoreTier.Great
    score >= 4.0 -> ScoreTier.Mixed
    else -> ScoreTier.Poor
}

/** 8.0 -> "8", 7.5 -> "7.5" */
fun formatScore(score: Double): String =
    if (score % 1.0 == 0.0) score.toLong().toString() else String.format(Locale.US, "%.1f", score)

/** Rounds to the closest valid slider value (1-10, step 0.5). */
fun snapScore(value: Double): Double =
    (Math.round(value / SCORE_STEP) * SCORE_STEP).coerceIn(MIN_SCORE, MAX_SCORE)

/**
 * The language of dates, times and prices, whatever the phone's language is: English, like the rest of the
 * interface and the web app (`UI_LOCALE` in `src/utils/format.ts`). The time zone stays the device's.
 */
val UI_LOCALE: Locale = Locale.US

private val displayDateFormatter = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(UI_LOCALE)

/**
 * Formats the API's dates for display. It accepts `yyyy-MM-dd`, full ISO date-times and, for
 * TMDb/Spotify release dates, a bare year or `yyyy-MM`. Anything else is shown as it came.
 */
fun formatDate(raw: String?): String? {
    if (raw.isNullOrBlank()) return null
    if (raw.length < 10) return raw
    return try {
        LocalDate.parse(raw.substring(0, 10)).format(displayDateFormatter)
    } catch (_: Exception) {
        raw
    }
}

/** True when two API dates fall on different days. */
fun isDifferentDay(first: String, second: String): Boolean = first.take(10) != second.take(10)

/** `"1 review"`, `"2 reviews"`; pass [plural] for irregular words. */
fun pluralize(count: Int, singular: String, plural: String = singular + "s") =
    "$count ${if (count == 1) singular else plural}"

private val displayDateTimeFormatter = DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withLocale(UI_LOCALE)

/**
 * Formats an ISO instant (e.g. a notification's `2026-10-14T12:34:56.1234567Z`) as a local date
 * and time. Anything without a time zone goes through [formatDate].
 */
fun formatDateTime(raw: String?, zone: ZoneId = ZoneId.systemDefault()): String? {
    if (raw.isNullOrBlank()) return null
    return try {
        OffsetDateTime.parse(raw).atZoneSameInstant(zone).format(displayDateTimeFormatter)
    } catch (_: Exception) {
        formatDate(raw)
    }
}
