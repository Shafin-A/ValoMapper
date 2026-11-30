package handlers

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"valo-mapper-api/services"

	"github.com/stretchr/testify/assert"
)

func TestSendServiceError(t *testing.T) {
	tests := []struct {
		name   string
		err    error
		status int
	}{
		{"known not found", services.ErrStrategyNotFound, http.StatusNotFound},
		{"known forbidden", services.ErrStrategyAccessDenied, http.StatusForbidden},
		{"known conflict", services.ErrStrategyAlreadySaved, http.StatusConflict},
		{"not in stack", services.ErrNotInStack, http.StatusForbidden},
		{"not stack owner", services.ErrNotStackOwner, http.StatusForbidden},
		{"stack firebase uid needed", services.ErrStackFirebaseUIDNeeded, http.StatusBadRequest},
		{"stack user not found", services.ErrStackUserNotFound, http.StatusNotFound},
		{"cannot invite self", services.ErrCannotInviteSelf, http.StatusBadRequest},
		{"target already in stack", services.ErrTargetAlreadyInStack, http.StatusConflict},
		{"target already invited", services.ErrTargetAlreadyInvited, http.StatusConflict},
		{"stack full", services.ErrStackFull, http.StatusUnprocessableEntity},
		{"stack member not found", services.ErrStackMemberNotFound, http.StatusNotFound},
		{"stack invite not found", services.ErrStackInviteNotFound, http.StatusNotFound},
		{"stack forbidden", services.ErrStackForbidden, http.StatusForbidden},
		{"unknown", errors.New("boom"), http.StatusInternalServerError},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/api/strategies", nil)
			w := httptest.NewRecorder()

			sendServiceError(w, req, test.err, "Unable to list strategies")

			assert.Equal(t, test.status, w.Code)
		})
	}
}
