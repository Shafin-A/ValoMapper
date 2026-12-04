package handlers

import (
	"testing"

	"valo-mapper-api/services"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/stripe/stripe-go/v82"
)

func TestHandlerCheckoutLookupKeyForPlan(t *testing.T) {
	t.Run("uses defaults when env vars are blank", func(t *testing.T) {
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_MONTHLY", " ")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_YEARLY", "")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_STACK", "")

		monthly, err := checkoutLookupKeyForPlan(services.CheckoutPlanMonthly)
		require.NoError(t, err)
		assert.Equal(t, defaultMonthlyPriceLookupKey, monthly)

		yearly, err := checkoutLookupKeyForPlan(services.CheckoutPlanYearly)
		require.NoError(t, err)
		assert.Equal(t, defaultYearlyPriceLookupKey, yearly)

		stack, err := checkoutLookupKeyForPlan(services.CheckoutPlanStack)
		require.NoError(t, err)
		assert.Equal(t, defaultStackPriceLookupKey, stack)
	})

	t.Run("prefers configured lookup keys", func(t *testing.T) {
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_MONTHLY", " monthly ")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_YEARLY", "yearly")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_STACK", "stack")

		monthly, err := checkoutLookupKeyForPlan(services.CheckoutPlanMonthly)
		require.NoError(t, err)
		assert.Equal(t, "monthly", monthly)

		yearly, err := checkoutLookupKeyForPlan(services.CheckoutPlanYearly)
		require.NoError(t, err)
		assert.Equal(t, "yearly", yearly)

		stack, err := checkoutLookupKeyForPlan(services.CheckoutPlanStack)
		require.NoError(t, err)
		assert.Equal(t, "stack", stack)
	})

	t.Run("rejects unsupported plans", func(t *testing.T) {
		_, err := checkoutLookupKeyForPlan(services.CheckoutPlan("weekly"))

		assert.ErrorIs(t, err, services.ErrUnsupportedCheckoutPlan)
	})
}

func TestHandlerExpectedIntervalForPlan(t *testing.T) {
	monthly, err := expectedIntervalForPlan(services.CheckoutPlanMonthly)
	require.NoError(t, err)
	assert.Equal(t, stripe.PriceRecurringIntervalMonth, monthly)

	yearly, err := expectedIntervalForPlan(services.CheckoutPlanYearly)
	require.NoError(t, err)
	assert.Equal(t, stripe.PriceRecurringIntervalYear, yearly)

	stack, err := expectedIntervalForPlan(services.CheckoutPlanStack)
	require.NoError(t, err)
	assert.Equal(t, stripe.PriceRecurringIntervalYear, stack)

	_, err = expectedIntervalForPlan(services.CheckoutPlan("weekly"))
	assert.ErrorIs(t, err, services.ErrUnsupportedCheckoutPlan)
}
