package models

import (
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestNewEmptyPhaseStates(t *testing.T) {
	phases := NewEmptyPhaseStates()

	require.Len(t, phases, phaseCount)
	for index, phase := range phases {
		assert.NotNil(t, phase.AgentsOnCanvas, "phase %d agents should be non-nil", index)
		assert.NotNil(t, phase.AbilitiesOnCanvas, "phase %d abilities should be non-nil", index)
		assert.NotNil(t, phase.DrawLines, "phase %d draw lines should be non-nil", index)
		assert.NotNil(t, phase.ConnectingLines, "phase %d connecting lines should be non-nil", index)
		assert.NotNil(t, phase.TextsOnCanvas, "phase %d texts should be non-nil", index)
		assert.NotNil(t, phase.ImagesOnCanvas, "phase %d images should be non-nil", index)
		assert.NotNil(t, phase.ToolIconsOnCanvas, "phase %d tool icons should be non-nil", index)

		assert.Empty(t, phase.AgentsOnCanvas)
		assert.Empty(t, phase.AbilitiesOnCanvas)
		assert.Empty(t, phase.DrawLines)
		assert.Empty(t, phase.ConnectingLines)
		assert.Empty(t, phase.TextsOnCanvas)
		assert.Empty(t, phase.ImagesOnCanvas)
		assert.Empty(t, phase.ToolIconsOnCanvas)
	}
}

func TestNewEmptyPhaseStatesReturnsIndependentSlices(t *testing.T) {
	phases := NewEmptyPhaseStates()

	phases[0].AgentsOnCanvas = append(phases[0].AgentsOnCanvas, CanvasAgent{ID: "agent-1"})

	assert.Empty(t, phases[1].AgentsOnCanvas)
}

func TestMarshalIconSettings(t *testing.T) {
	t.Run("nil settings marshal to nil", func(t *testing.T) {
		encoded, err := marshalIconSettings(nil)

		require.NoError(t, err)
		assert.Nil(t, encoded)
	})

	t.Run("settings marshal to JSON", func(t *testing.T) {
		settings := &IconSettings{
			Scale:         110,
			BorderOpacity: 0.5,
			BorderWidth:   2,
			Radius:        12,
			AllyColor:     "#22ff88",
			EnemyColor:    "#ff2233",
		}

		encoded, err := marshalIconSettings(settings)
		require.NoError(t, err)

		var decoded IconSettings
		require.NoError(t, json.Unmarshal(encoded, &decoded))
		assert.Equal(t, *settings, decoded)
	})
}

func TestStrategyTagsOrEmpty(t *testing.T) {
	assert.Equal(t, []string{}, strategyTagsOrEmpty(nil))

	tags := []string{"execute", "retake"}
	assert.Equal(t, tags, strategyTagsOrEmpty(tags))
}

func TestFavoriteAgentsOrEmpty(t *testing.T) {
	assert.Equal(t, []string{}, favoriteAgentsOrEmpty(nil))

	agents := []string{"Jett", "Omen"}
	assert.Equal(t, agents, favoriteAgentsOrEmpty(agents))
}

func TestRowKeyPart(t *testing.T) {
	assert.Equal(t, "value", rowKeyPart("value"))
	assert.Equal(t, "7", rowKeyPart(7))
	assert.Equal(t, "8", rowKeyPart(int64(8)))
	assert.Equal(t, "1.5", rowKeyPart(1.5))
	assert.Equal(t, "true", rowKeyPart(true))
}

func TestIsAllowedImageSource(t *testing.T) {
	tests := []struct {
		name string
		src  string
		want bool
	}{
		{"empty source", "", false},
		{"whitespace only", "   ", false},
		{"object key prefix", "images/strategy-1.png", true},
		{"object endpoint with key", "/api/images/object?key=images/strategy-1.png", true},
		{"object endpoint without key", "/api/images/object", false},
		{"object endpoint with empty key", "/api/images/object?key=", false},
		{"javascript protocol", "javascript:alert(1)", false},
		{"data protocol", "data:image/png;base64,abc", false},
		{"file protocol", "file:///tmp/image.png", false},
		{"https image", "https://cdn.example.com/image.png", true},
		{"http uppercase extension", "http://cdn.example.com/photo.JPG", true},
		{"https without extension", "https://cdn.example.com/image", false},
		{"https images path", "https://cdn.example.com/images/strategy", true},
		{"https unsupported extension", "https://cdn.example.com/file.txt", false},
		{"relative file with extension", "strategy.png", true},
		{"relative file without extension", "strategy", false},
		{"unsupported scheme", "ftp://cdn.example.com/image.png", false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			assert.Equal(t, test.want, isAllowedImageSource(test.src))
		})
	}
}

func TestValidateCanvasState(t *testing.T) {
	validState := FullCanvasState{
		Phases: []PhaseState{
			{
				ImagesOnCanvas: []CanvasImage{{ID: "image-1", Src: "images/strategy-1.png"}},
				ConnectingLines: []CanvasConnectingLine{
					{
						ID:             "line-1",
						UploadedImages: []string{"images/line-1.png"},
						YoutubeLink:    "https://www.youtube.com/watch?v=abc12345678",
					},
				},
			},
		},
	}
	require.NoError(t, validateCanvasState(validState))

	t.Run("rejects too many phases", func(t *testing.T) {
		state := FullCanvasState{Phases: make([]PhaseState, phaseCount+1)}

		err := validateCanvasState(state)

		assert.ErrorIs(t, err, ErrInvalidPatch)
	})

	t.Run("rejects an unsafe image source", func(t *testing.T) {
		state := FullCanvasState{
			Phases: []PhaseState{
				{ImagesOnCanvas: []CanvasImage{{ID: "image-1", Src: "javascript:alert(1)"}}},
			},
		}

		err := validateCanvasState(state)

		assert.ErrorIs(t, err, ErrInvalidPatch)
	})

	t.Run("rejects an unsafe uploaded image", func(t *testing.T) {
		state := FullCanvasState{
			Phases: []PhaseState{
				{
					ConnectingLines: []CanvasConnectingLine{
						{ID: "line-1", UploadedImages: []string{"data:image/png;base64,abc"}},
					},
				},
			},
		}

		err := validateCanvasState(state)

		assert.ErrorIs(t, err, ErrInvalidPatch)
	})

	t.Run("rejects an unsafe youtube link", func(t *testing.T) {
		state := FullCanvasState{
			Phases: []PhaseState{
				{
					ConnectingLines: []CanvasConnectingLine{
						{ID: "line-1", YoutubeLink: "javascript:alert(1)"},
					},
				},
			},
		}

		err := validateCanvasState(state)

		assert.ErrorIs(t, err, ErrInvalidPatch)
	})
}
