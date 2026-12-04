package services

import (
	"errors"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/stripe/stripe-go/v82"
)

func TestIsSupportedStripeSubscriptionEvent(t *testing.T) {
	supported := []stripe.EventType{
		stripe.EventTypeCustomerSubscriptionCreated,
		stripe.EventTypeCustomerSubscriptionUpdated,
		stripe.EventTypeCustomerSubscriptionDeleted,
	}
	for _, eventType := range supported {
		assert.True(t, isSupportedStripeSubscriptionEvent(eventType), string(eventType))
	}

	assert.False(t, isSupportedStripeSubscriptionEvent(stripe.EventType("invoice.payment_succeeded")))
}

func TestIsCancelableStripeSubscriptionStatus(t *testing.T) {
	cancelable := []stripe.SubscriptionStatus{
		stripe.SubscriptionStatusActive,
		stripe.SubscriptionStatusTrialing,
		stripe.SubscriptionStatusPastDue,
		stripe.SubscriptionStatusUnpaid,
		stripe.SubscriptionStatusIncomplete,
	}
	for _, status := range cancelable {
		assert.True(t, isCancelableStripeSubscriptionStatus(status), string(status))
	}

	assert.False(t, isCancelableStripeSubscriptionStatus(stripe.SubscriptionStatusCanceled))
	assert.False(t, isCancelableStripeSubscriptionStatus(stripe.SubscriptionStatusIncompleteExpired))
}

func TestStripeSubscriptionRepresentsActiveAccess(t *testing.T) {
	assert.True(t, stripeSubscriptionRepresentsActiveAccess(
		stripe.EventTypeCustomerSubscriptionUpdated,
		stripe.SubscriptionStatusActive,
	))
	assert.True(t, stripeSubscriptionRepresentsActiveAccess(
		stripe.EventTypeCustomerSubscriptionCreated,
		stripe.SubscriptionStatusTrialing,
	))

	// Deletion always revokes access, even if the last status was active.
	assert.False(t, stripeSubscriptionRepresentsActiveAccess(
		stripe.EventTypeCustomerSubscriptionDeleted,
		stripe.SubscriptionStatusActive,
	))
	assert.False(t, stripeSubscriptionRepresentsActiveAccess(
		stripe.EventTypeCustomerSubscriptionUpdated,
		stripe.SubscriptionStatusPastDue,
	))
}

func TestDeriveSubscriptionState(t *testing.T) {
	t.Run("active subscription keeps access with no end date", func(t *testing.T) {
		subscribed, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusActive,
			false,
			0,
		)

		assert.True(t, subscribed)
		assert.Nil(t, endedAt)
	})

	t.Run("scheduled cancellation exposes the period end", func(t *testing.T) {
		cancelAt := int64(1_700_000_000)

		subscribed, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusActive,
			true,
			cancelAt,
		)

		assert.True(t, subscribed)
		require.NotNil(t, endedAt)
		assert.Equal(t, time.Unix(cancelAt, 0).UTC(), *endedAt)
	})

	t.Run("cancel-at-period-end without a timestamp keeps access", func(t *testing.T) {
		subscribed, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusActive,
			true,
			0,
		)

		assert.True(t, subscribed)
		assert.Nil(t, endedAt)
	})

	t.Run("deletion uses the recorded end timestamp", func(t *testing.T) {
		ended := int64(1_700_000_100)

		subscribed, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionDeleted,
			stripe.SubscriptionStatusCanceled,
			false,
			0,
			ended,
			0,
		)

		assert.False(t, subscribed)
		require.NotNil(t, endedAt)
		assert.Equal(t, time.Unix(ended, 0).UTC(), *endedAt)
	})

	t.Run("lapsed subscription falls back to the current time", func(t *testing.T) {
		before := time.Now().UTC()

		subscribed, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusCanceled,
			false,
			0,
		)

		after := time.Now().UTC()

		assert.False(t, subscribed)
		require.NotNil(t, endedAt)
		assert.False(t, endedAt.Before(before))
		assert.False(t, endedAt.After(after))
	})

	t.Run("lapsed subscription prefers the canceled timestamp", func(t *testing.T) {
		canceled := int64(1_700_000_200)

		_, endedAt := deriveSubscriptionState(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusUnpaid,
			false,
			0,
			0,
			canceled,
		)

		require.NotNil(t, endedAt)
		assert.Equal(t, time.Unix(canceled, 0).UTC(), *endedAt)
	})
}

func TestDeriveSubscriptionTrialEndsAt(t *testing.T) {
	trialEnd := int64(1_700_000_300)

	t.Run("trialing subscription exposes the trial end", func(t *testing.T) {
		endsAt := deriveSubscriptionTrialEndsAt(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusTrialing,
			trialEnd,
		)

		require.NotNil(t, endsAt)
		assert.Equal(t, time.Unix(trialEnd, 0).UTC(), *endsAt)
	})

	t.Run("active subscription has no trial end", func(t *testing.T) {
		assert.Nil(t, deriveSubscriptionTrialEndsAt(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusActive,
			trialEnd,
		))
	})

	t.Run("trialing subscription without a timestamp has no trial end", func(t *testing.T) {
		assert.Nil(t, deriveSubscriptionTrialEndsAt(
			stripe.EventTypeCustomerSubscriptionUpdated,
			stripe.SubscriptionStatusTrialing,
			0,
		))
	})

	t.Run("deleted subscription has no trial end", func(t *testing.T) {
		assert.Nil(t, deriveSubscriptionTrialEndsAt(
			stripe.EventTypeCustomerSubscriptionDeleted,
			stripe.SubscriptionStatusTrialing,
			trialEnd,
		))
	})
}

func TestFirstPositiveUnixTime(t *testing.T) {
	assert.Nil(t, firstPositiveUnixTime())
	assert.Nil(t, firstPositiveUnixTime(0, -1))

	first := int64(1_700_000_400)
	result := firstPositiveUnixTime(0, first, 1_700_000_500)
	require.NotNil(t, result)
	assert.Equal(t, time.Unix(first, 0).UTC(), *result)
}

func TestStripeSubscriptionCustomerID(t *testing.T) {
	assert.Empty(t, stripeSubscriptionCustomerID(nil))
	assert.Empty(t, stripeSubscriptionCustomerID(&stripe.Subscription{}))

	subscription := &stripe.Subscription{
		Customer: &stripe.Customer{ID: " cus_123 "},
	}
	assert.Equal(t, "cus_123", stripeSubscriptionCustomerID(subscription))
}

func TestIsStripeResourceMissingError(t *testing.T) {
	assert.False(t, isStripeResourceMissingError(errors.New("plain")))

	assert.True(t, isStripeResourceMissingError(&stripe.Error{
		Code: stripe.ErrorCodeResourceMissing,
	}))

	assert.True(t, isStripeResourceMissingError(&stripe.Error{
		Code: stripe.ErrorCodeResourceMissing,
		Msg:  "No such customer: 'cus_123'",
	}))

	assert.True(t, isStripeResourceMissingError(&stripe.Error{
		Msg: "no such customer",
	}))

	assert.False(t, isStripeResourceMissingError(&stripe.Error{
		Msg: "card declined",
	}))
}
