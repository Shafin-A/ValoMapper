package replay

import (
	"errors"
	"fmt"
	"net/http"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestDefaultMessage(t *testing.T) {
	tests := []struct {
		code Code
		want string
	}{
		{CodeInvalidRequest, "The replay upload was malformed."},
		{CodeNotAReplay, "That file is not a VALORANT replay."},
		{CodeTooLarge, "That replay is larger than the 250 MB limit."},
		{CodeNotFound, "This replay is no longer available. Open the .vrf file again."},
		{CodeUnsupportedBuild, "This replay was recorded on an unsupported game build."},
		{CodeUnsupportedMap, "This replay uses a map ValoMapper does not support yet."},
		{CodeUnsupportedCompress, "This replay uses a compression format we cannot decode."},
		{CodeTransformCheck, "This replay could not be decoded reliably."},
		{CodeCorrupt, "This replay file appears to be damaged."},
		{CodeMissingTeamData, "The teams could not be read from this replay."},
		{CodeParseFailed, "We could not parse this replay."},
		{CodeRateLimited, "Too many replays are being parsed. Try again later."},
		{CodeParserBusy, "The replay parser is busy. Try again in a moment."},
		{CodeParserUnavailable, "Replay parsing is unavailable right now."},
		{Code("unknown"), "Something went wrong while opening this replay."},
	}

	for _, test := range tests {
		t.Run(string(test.code), func(t *testing.T) {
			assert.Equal(t, test.want, DefaultMessage(test.code))
		})
	}
}

func TestHTTPStatus(t *testing.T) {
	tests := []struct {
		code Code
		want int
	}{
		{CodeInvalidRequest, http.StatusBadRequest},
		{CodeNotAReplay, http.StatusBadRequest},
		{CodeTooLarge, http.StatusRequestEntityTooLarge},
		{CodeNotFound, http.StatusNotFound},
		{CodeUnsupportedBuild, http.StatusUnprocessableEntity},
		{CodeUnsupportedMap, http.StatusUnprocessableEntity},
		{CodeUnsupportedCompress, http.StatusUnprocessableEntity},
		{CodeTransformCheck, http.StatusUnprocessableEntity},
		{CodeCorrupt, http.StatusUnprocessableEntity},
		{CodeMissingTeamData, http.StatusUnprocessableEntity},
		{CodeParseFailed, http.StatusUnprocessableEntity},
		{CodeRateLimited, http.StatusTooManyRequests},
		{CodeParserBusy, http.StatusServiceUnavailable},
		{CodeParserUnavailable, http.StatusServiceUnavailable},
		{CodeInternal, http.StatusInternalServerError},
		{Code("unknown"), http.StatusInternalServerError},
	}

	for _, test := range tests {
		t.Run(string(test.code), func(t *testing.T) {
			assert.Equal(t, test.want, HTTPStatus(test.code))
		})
	}
}

func TestNewErrorUsesDefaultMessage(t *testing.T) {
	cause := errors.New("decoder failed")

	err := NewError(CodeCorrupt, "", cause)

	require.NotNil(t, err)
	assert.Equal(t, CodeCorrupt, err.Code)
	assert.Equal(t, DefaultMessage(CodeCorrupt), err.Message)
	assert.Same(t, cause, err.Err)
	assert.Equal(t, CodeCorrupt, CodeOf(err))
}

func TestNewErrorKeepsCustomMessage(t *testing.T) {
	err := NewError(CodeUnsupportedMap, "Custom map message", nil)

	assert.Equal(t, "Custom map message", err.Message)
	assert.Contains(t, err.Error(), "Custom map message")
}

func TestErrorFormattingAndUnwrap(t *testing.T) {
	cause := fmt.Errorf("inner detail")
	err := NewError(CodeParseFailed, "Could not parse", cause)

	assert.Contains(t, err.Error(), "replay parse_failed: Could not parse: inner detail")
	assert.ErrorIs(t, err, cause)

	plain := NewError(CodeNotFound, "", nil)
	assert.Equal(t, "replay not_found: "+DefaultMessage(CodeNotFound), plain.Error())
}

func TestAsError(t *testing.T) {
	replayErr := NewError(CodeTooLarge, "", nil)
	wrapped := fmt.Errorf("context: %w", replayErr)

	found, ok := AsError(wrapped)
	require.True(t, ok)
	assert.Same(t, replayErr, found)

	found, ok = AsError(errors.New("plain"))
	assert.False(t, ok)
	assert.Nil(t, found)
}

func TestCodeOfFallsBackToInternal(t *testing.T) {
	assert.Equal(t, CodeInternal, CodeOf(errors.New("plain")))
	assert.Equal(t, CodeInternal, CodeOf(nil))
	assert.Equal(t, CodeRateLimited, CodeOf(NewError(CodeRateLimited, "", nil)))
}
