package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestSwaggerBasicAuth(t *testing.T) {
	newNext := func(called *bool) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			*called = true
			w.WriteHeader(http.StatusNoContent)
		})
	}

	requestWithAuth := func(username, password string) *http.Request {
		req := httptest.NewRequest(http.MethodGet, "/swagger/index.html", nil)
		req.SetBasicAuth(username, password)
		return req
	}

	t.Run("returns 404 when no password is configured", func(t *testing.T) {
		t.Setenv("SWAGGER_PASSWORD", "")
		called := false
		rec := httptest.NewRecorder()

		SwaggerBasicAuth(newNext(&called)).ServeHTTP(rec, requestWithAuth("swagger", "anything"))

		assert.False(t, called)
		assert.Equal(t, http.StatusNotFound, rec.Code)
	})

	t.Run("rejects requests without credentials", func(t *testing.T) {
		t.Setenv("SWAGGER_PASSWORD", "secret")
		called := false
		rec := httptest.NewRecorder()

		SwaggerBasicAuth(newNext(&called)).ServeHTTP(
			rec,
			httptest.NewRequest(http.MethodGet, "/swagger/index.html", nil),
		)

		assert.False(t, called)
		assert.Equal(t, http.StatusUnauthorized, rec.Code)
		assert.Equal(t, `Basic realm="ValoMapper API Docs"`, rec.Header().Get("WWW-Authenticate"))
	})

	t.Run("rejects a wrong password", func(t *testing.T) {
		t.Setenv("SWAGGER_PASSWORD", "secret")
		called := false
		rec := httptest.NewRecorder()

		SwaggerBasicAuth(newNext(&called)).ServeHTTP(rec, requestWithAuth("swagger", "wrong"))

		assert.False(t, called)
		assert.Equal(t, http.StatusUnauthorized, rec.Code)
	})

	t.Run("rejects a wrong username", func(t *testing.T) {
		t.Setenv("SWAGGER_PASSWORD", "secret")
		called := false
		rec := httptest.NewRecorder()

		SwaggerBasicAuth(newNext(&called)).ServeHTTP(rec, requestWithAuth("admin", "secret"))

		assert.False(t, called)
		assert.Equal(t, http.StatusUnauthorized, rec.Code)
	})

	t.Run("allows matching credentials", func(t *testing.T) {
		t.Setenv("SWAGGER_PASSWORD", "secret")
		called := false
		rec := httptest.NewRecorder()

		SwaggerBasicAuth(newNext(&called)).ServeHTTP(rec, requestWithAuth("swagger", "secret"))

		assert.True(t, called)
		assert.Equal(t, http.StatusNoContent, rec.Code)
	})
}
