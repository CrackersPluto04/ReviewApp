package com.reviewapp.android.ui.subscription

import com.reviewapp.android.domain.model.Plan
import com.reviewapp.android.domain.model.SubscriptionStatus
import com.reviewapp.android.domain.model.SubscriptionSummary
import java.text.NumberFormat
import java.util.Currency
import com.reviewapp.android.util.UI_LOCALE
import java.util.Locale

/*
 * Pure presentation rules of the subscription screens (unit-tested), mirroring the web's SubscriptionPanel.
 */

/** What `reviewapp://subscription/{result}` reports; anything unknown counts as cancelled. */
enum class CheckoutReturn {
    Success, Cancelled, Portal;

    companion object {
        /** Maps the deep link's `{result}` segment; unknown or missing values are treated as cancelled, the safe reading. */
        fun fromResult(result: String?): CheckoutReturn = when (result) {
            "success" -> Success
            "portal" -> Portal
            else -> Cancelled
        }
    }
}

/** The subscription card: chips, the date line and which actions are offered. */
data class SubscriptionView(
    val chips: List<Chip>,
    /** e.g. "Next renewal" / "Premium until"; null when there is no date to show. */
    val dateLabel: String?,
    /** The sentence under the card's date line. */
    val note: String,
    /** A renewal failed: shown as a warning. */
    val warning: String?,
    val canSubscribe: Boolean,
    /** A cancellation is pending and can be taken back. */
    val canResume: Boolean,
    val canCancel: Boolean,
    /** The provider's portal is offered (payment details, invoices). */
    val canManagePayment: Boolean,
) {
    /** The status labels of the card. */
    enum class Chip(val label: String) { Renews("Renews automatically"), Cancelled("Cancelled"), PaymentProblem("Payment problem") }
}

/**
 * Decides what the subscription card says and offers for [summary]: Free and ended subscriptions can only subscribe
 * (an ended one still reaches the portal for old invoices); a running one can be cancelled, or resumed while its
 * cancellation is pending; a failed renewal shows a warning with the date by which the payment must be fixed.
 */
fun subscriptionView(summary: SubscriptionSummary): SubscriptionView {
    if (!summary.isPremium) {
        return SubscriptionView(
            chips = emptyList(),
            dateLabel = null,
            note = if (summary.status == SubscriptionStatus.Ended) {
                "Your Premium subscription has ended. You can subscribe again any time."
            } else {
                "You're on the Free plan."
            },
            warning = null,
            canSubscribe = true,
            canResume = false,
            canCancel = false,
            // Invoices of an earlier subscription stay reachable
            canManagePayment = summary.status == SubscriptionStatus.Ended,
        )
    }

    val chips = buildList {
        if (summary.willRenew) add(SubscriptionView.Chip.Renews)
        if (summary.cancelAtPeriodEnd) add(SubscriptionView.Chip.Cancelled)
        if (summary.hasPaymentProblem) add(SubscriptionView.Chip.PaymentProblem)
    }
    return SubscriptionView(
        chips = chips,
        dateLabel = when {
            summary.hasPaymentProblem -> "Update your payment details by"
            summary.cancelAtPeriodEnd -> "Premium until"
            else -> "Next renewal"
        },
        note = when {
            summary.hasPaymentProblem -> "If the payment still fails by then, your account switches back to Free."
            summary.cancelAtPeriodEnd -> "Your subscription won't renew. You can resume it until then."
            else -> "You can cancel any time."
        },
        warning = if (summary.hasPaymentProblem) "We couldn't renew your subscription." else null,
        canSubscribe = false,
        canResume = summary.cancelAtPeriodEnd,
        canCancel = !summary.cancelAtPeriodEnd,
        canManagePayment = true,
    )
}

/** e.g. "€4.99 / month" (the symbol and separator follow [locale], English by default like the web). */
fun formatPrice(plan: Plan, locale: Locale = UI_LOCALE): String {
    val format = NumberFormat.getCurrencyInstance(locale)
    runCatching { format.currency = Currency.getInstance(plan.currency) }
    return "${format.format(plan.priceAmount)} / ${plan.interval}"
}
