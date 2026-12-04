package utils

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestStrPtr(t *testing.T) {
	value := "hello"
	ptr := StrPtr(value)

	require.NotNil(t, ptr)
	assert.Equal(t, "hello", *ptr)

	// The pointer refers to a copy, so mutating the original does not change it.
	value = "changed"
	assert.Equal(t, "changed", value)
	assert.Equal(t, "hello", *ptr)
}

func TestStrPtrReturnsDistinctPointers(t *testing.T) {
	first := StrPtr("same")
	second := StrPtr("same")

	assert.NotSame(t, first, second)
	assert.Equal(t, *first, *second)
}
