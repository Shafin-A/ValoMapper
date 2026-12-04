package services

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/stripe/stripe-go/v82"
)

func TestCheckoutLookupKeyForPlan(t *testing.T) {
	t.Run("uses default keys when env vars are unset", func(t *testing.T) {
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_MONTHLY", "")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_YEARLY", "")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_STACK", "")

		monthly, err := checkoutLookupKeyForPlan(CheckoutPlanMonthly)
		require.NoError(t, err)
		assert.Equal(t, defaultMonthlyPriceLookupKey, monthly)

		yearly, err := checkoutLookupKeyForPlan(CheckoutPlanYearly)
		require.NoError(t, err)
		assert.Equal(t, defaultYearlyPriceLookupKey, yearly)

		stack, err := checkoutLookupKeyForPlan(CheckoutPlanStack)
		require.NoError(t, err)
		assert.Equal(t, defaultStackPriceLookupKey, stack)
	})

	t.Run("uses trimmed env overrides", func(t *testing.T) {
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_MONTHLY", "  monthly_override  ")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_YEARLY", "yearly_override")
		t.Setenv("STRIPE_PRICE_LOOKUP_KEY_STACK", "stack_override")

		monthly, err := checkoutLookupKeyForPlan(CheckoutPlanMonthly)
		require.NoError(t, err)
		assert.Equal(t, "monthly_override", monthly)

		yearly, err := checkoutLookupKeyForPlan(CheckoutPlanYearly)
		require.NoError(t, err)
		assert.Equal(t, "yearly_override", yearly)

		stack, err := checkoutLookupKeyForPlan(CheckoutPlanStack)
		require.NoError(t, err)
		assert.Equal(t, "stack_override", stack)
	})

	t.Run("rejects unsupported plans", func(t *testing.T) {
		_, err := checkoutLookupKeyForPlan(CheckoutPlan("weekly"))

		assert.ErrorIs(t, err, ErrUnsupportedCheckoutPlan)
	})
}

func TestExpectedIntervalForPlan(t *testing.T) {
	tests := []struct {
		name string
		plan CheckoutPlan
		want stripe.PriceRecurringInterval
	}{
		{name: "monthly", plan: CheckoutPlanMonthly, want: stripe.PriceRecurringIntervalMonth},
		{name: "yearly", plan: CheckoutPlanYearly, want: stripe.PriceRecurringIntervalYear},
		{name: "stack", plan: CheckoutPlanStack, want: stripe.PriceRecurringIntervalYear},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			interval, err := expectedIntervalForPlan(test.plan)

			require.NoError(t, err)
			assert.Equal(t, test.want, interval)
		})
	}

	t.Run("unsupported plan", func(t *testing.T) {
		_, err := expectedIntervalForPlan(CheckoutPlan("weekly"))

		assert.ErrorIs(t, err, ErrUnsupportedCheckoutPlan)
	})
}

func TestBuildBillingPlanPriceResponse(t *testing.T) {
	service := &BillingService{}

	t.Run("rejects a nil price", func(t *testing.T) {
		_, err := service.buildBillingPlanPriceResponse(CheckoutPlanMonthly, nil)

		assert.ErrorIs(t, err, ErrCheckoutPlanUnavailable)
	})

	t.Run("rejects a non-recurring price", func(t *testing.T) {
		_, err := service.buildBillingPlanPriceResponse(CheckoutPlanMonthly, &stripe.Price{ID: "price_1"})

		assert.ErrorIs(t, err, ErrCheckoutPlanUnavailable)
	})

	t.Run("builds a monthly response", func(t *testing.T) {
		response, err := service.buildBillingPlanPriceResponse(CheckoutPlanMonthly, &stripe.Price{
			ID:                " price_monthly ",
			Currency:          "usd",
			UnitAmount:        999,
			UnitAmountDecimal: 9.99,
			Recurring: &stripe.PriceRecurring{
				Interval:      stripe.PriceRecurringIntervalMonth,
				IntervalCount: 1,
			},
		})
		require.NoError(t, err)

		assert.Equal(t, string(CheckoutPlanMonthly), response.Plan)
		assert.Equal(t, "price_monthly", response.PriceID)
		assert.Equal(t, "USD", response.Currency)
		assert.Equal(t, int64(999), response.UnitAmount)
		assert.Equal(t, "9.99", response.UnitAmountDecimal)
		assert.Equal(t, string(stripe.PriceRecurringIntervalMonth), response.Interval)
		assert.Equal(t, int64(1), response.IntervalCount)
	})

	t.Run("builds a stack response for a yearly interval", func(t *testing.T) {
		response, err := service.buildBillingPlanPriceResponse(CheckoutPlanStack, &stripe.Price{
			ID:                "price_stack",
			Currency:          "eur",
			UnitAmount:        12000,
			UnitAmountDecimal: 120,
			Recurring: &stripe.PriceRecurring{
				Interval:      stripe.PriceRecurringIntervalYear,
				IntervalCount: 1,
			},
		})
		require.NoError(t, err)

		assert.Equal(t, string(CheckoutPlanStack), response.Plan)
		assert.Equal(t, "EUR", response.Currency)
		assert.Equal(t, string(stripe.PriceRecurringIntervalYear), response.Interval)
	})

	t.Run("rejects an interval that does not match the plan", func(t *testing.T) {
		_, err := service.buildBillingPlanPriceResponse(CheckoutPlanYearly, &stripe.Price{
			Recurring: &stripe.PriceRecurring{
				Interval: stripe.PriceRecurringIntervalMonth,
			},
		})

		assert.ErrorIs(t, err, ErrCheckoutPlanUnavailable)
	})
}

func TestFirstServiceAllowedOrigin(t *testing.T) {
	t.Run("returns the first non-empty origin", func(t *testing.T) {
		t.Setenv("ALLOWED_ORIGINS", " , https://valomapper.com , http://localhost:3000 ")

		assert.Equal(t, "https://valomapper.com", firstServiceAllowedOrigin())
	})

	t.Run("falls back to localhost when unset", func(t *testing.T) {
		t.Setenv("ALLOWED_ORIGINS", "")

		assert.Equal(t, "http://localhost:3000", firstServiceAllowedOrigin())
	})
}
