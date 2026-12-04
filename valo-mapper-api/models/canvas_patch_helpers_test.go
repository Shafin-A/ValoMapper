package models

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func patchEntry(payload map[string]any, id string) CanvasPatchEntry {
	return CanvasPatchEntry{
		Entity:     "agent",
		Action:     "upsert",
		PhaseIndex: 2,
		ID:         id,
		Payload:    payload,
	}
}

func TestFlattenPositions(t *testing.T) {
	assert.Empty(t, flattenPositions(nil))
	assert.Equal(t, []float64{1, 2, 3, 4}, flattenPositions([]Position{
		{X: 1, Y: 2},
		{X: 3, Y: 4},
	}))
}

func TestIsEntityPatchEntity(t *testing.T) {
	assert.True(t, isEntityPatchEntity("agent"))
	assert.True(t, isEntityPatchEntity("AGENT"))
	assert.True(t, isEntityPatchEntity("toolicon"))
	assert.False(t, isEntityPatchEntity("map"))
	assert.False(t, isEntityPatchEntity("unknown"))
}

func TestResolvePatchID(t *testing.T) {
	id, err := resolvePatchID("payload-id", "fallback-id", "agent")
	require.NoError(t, err)
	assert.Equal(t, "payload-id", id)

	id, err = resolvePatchID("", "fallback-id", "agent")
	require.NoError(t, err)
	assert.Equal(t, "fallback-id", id)

	_, err = resolvePatchID("", "", "agent")
	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestRequirePatchAction(t *testing.T) {
	require.NoError(t, requirePatchAction(
		CanvasPatchEntry{Action: "UPDATE"},
		"map",
		"update",
		"set",
	))

	err := requirePatchAction(CanvasPatchEntry{Action: "remove"}, "map", "update", "set")
	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestAgentPatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"name":   "Jett",
		"x":      10.5,
		"y":      20.5,
		"isAlly": true,
		"isGray": false,
		"note":   "dash",
	}, "agent-1")

	values, err := agentPatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "agent-1", values[0])
	assert.Equal(t, "ABCD", values[1])
	assert.Equal(t, 2, values[2])
	assert.Equal(t, "Jett", values[3])
	assert.Equal(t, 10.5, values[4])
	assert.Equal(t, 20.5, values[5])
	assert.Equal(t, true, values[6])
	assert.Equal(t, false, values[7])
	assert.Equal(t, "dash", values[8])
}

func TestAgentPatchValuesRequiresID(t *testing.T) {
	_, err := agentPatchValues(
		context.Background(),
		nil,
		"ABCD",
		patchEntry(map[string]any{"name": "Jett"}, ""),
	)

	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestAbilityPatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"name":   "Jett",
		"action": "smoke",
		"x":      1.0,
		"y":      2.0,
		"currentPath": []any{
			map[string]any{"x": 3.0, "y": 4.0},
			map[string]any{"x": 5.0, "y": 6.0},
		},
		"isAlly":          true,
		"iconOnly":        true,
		"showOuterCircle": true,
	}, "ability-1")

	values, err := abilityPatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "ability-1", values[0])
	assert.Equal(t, "smoke", values[4])
	assert.Equal(t, []float64{3, 4, 5, 6}, values[8])
	assert.Equal(t, true, values[11])
	assert.Equal(t, true, values[12])
	assert.Equal(t, true, values[13])
}

func TestAbilityPatchValuesRejectsTooManyPoints(t *testing.T) {
	points := make([]Position, maxPointsPerShape+1)
	entry := patchEntry(map[string]any{"currentPath": points}, "ability-1")

	_, err := abilityPatchValues(context.Background(), nil, "ABCD", entry)

	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestDrawLinePatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"tool":        "pencil",
		"points":      []any{map[string]any{"x": 1.0, "y": 2.0}},
		"color":       "#fff",
		"size":        4.0,
		"isDashed":    true,
		"isArrowHead": true,
		"shape":       "freehand",
		"opacity":     0.5,
	}, "line-1")

	values, err := drawLinePatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "line-1", values[0])
	assert.Equal(t, "pencil", values[3])
	assert.Equal(t, []float64{1, 2}, values[4])
	assert.Equal(t, "#fff", values[5])
	assert.Equal(t, 4.0, values[6])
	assert.Equal(t, true, values[7])
	assert.Equal(t, true, values[8])
	assert.Equal(t, "freehand", values[9])
	assert.Equal(t, 0.5, values[10])
}

func TestDrawLinePatchValuesRejectsTooManyPoints(t *testing.T) {
	points := make([]Position, maxPointsPerShape+1)
	entry := patchEntry(map[string]any{"points": points}, "line-1")

	_, err := drawLinePatchValues(context.Background(), nil, "ABCD", entry)

	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestConnectingLinePatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"fromId":         "a",
		"toId":           "b",
		"strokeColor":    "#fff",
		"strokeWidth":    2.0,
		"uploadedImages": []any{"images/line-1.png"},
		"youtubeLink":    "https://youtube.com/watch?v=abc12345678",
		"notes":          "lineup",
	}, "line-1")

	values, err := connectingLinePatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "line-1", values[0])
	assert.Equal(t, "a", values[3])
	assert.Equal(t, "b", values[4])
	assert.Equal(t, "lineup", values[9])
}

func TestConnectingLinePatchValuesRejectsUnsafeSources(t *testing.T) {
	_, err := connectingLinePatchValues(
		context.Background(),
		nil,
		"ABCD",
		patchEntry(map[string]any{"uploadedImages": []any{"javascript:alert(1)"}}, "line-1"),
	)
	assert.ErrorIs(t, err, ErrInvalidPatch)

	_, err = connectingLinePatchValues(
		context.Background(),
		nil,
		"ABCD",
		patchEntry(map[string]any{"youtubeLink": "javascript:alert(1)"}, "line-1"),
	)
	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestTextPatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"text":     "Rotate",
		"x":        1.0,
		"y":        2.0,
		"width":    100.0,
		"height":   20.0,
		"spans":    []any{map[string]any{"text": "Rotate", "bold": true}},
		"fontSize": 16.0,
		"note":     "fast",
	}, "text-1")

	values, err := textPatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "text-1", values[0])
	assert.Equal(t, "Rotate", values[3])
	assert.NotNil(t, values[8])
	assert.Equal(t, 16.0, values[9])
	assert.Equal(t, "fast", values[10])
}

func TestTextPatchValuesOmitsEmptySpansAndFontSize(t *testing.T) {
	entry := patchEntry(map[string]any{"text": "Rotate"}, "text-1")

	values, err := textPatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Nil(t, values[8])
	assert.Nil(t, values[9])
}

func TestImagePatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"src":    "images/image-1.png",
		"x":      1.0,
		"y":      2.0,
		"width":  100.0,
		"height": 50.0,
		"note":   "spawn",
	}, "image-1")

	values, err := imagePatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "image-1", values[0])
	assert.Equal(t, "images/image-1.png", values[3])
	assert.Equal(t, 100.0, values[6])
	assert.Equal(t, "spawn", values[8])
}

func TestImagePatchValuesRejectsUnsafeSource(t *testing.T) {
	entry := patchEntry(map[string]any{"src": "javascript:alert(1)"}, "image-1")

	_, err := imagePatchValues(context.Background(), nil, "ABCD", entry)

	assert.ErrorIs(t, err, ErrInvalidPatch)
}

func TestToolIconPatchValues(t *testing.T) {
	entry := patchEntry(map[string]any{
		"name":         "spike",
		"x":            1.0,
		"y":            2.0,
		"width":        24.0,
		"height":       24.0,
		"attachedToId": "agent-1",
		"note":         "plant",
	}, "tool-1")

	values, err := toolIconPatchValues(context.Background(), nil, "ABCD", entry)
	require.NoError(t, err)

	assert.Equal(t, "tool-1", values[0])
	assert.Equal(t, "spike", values[3])
	assert.Equal(t, "agent-1", values[8])
	assert.Equal(t, "plant", values[9])
}

func TestDecodeSettingsPatch(t *testing.T) {
	settings := map[string]any{
		"scale":         110.0,
		"borderOpacity": 0.5,
		"borderWidth":   2.0,
		"radius":        4.0,
		"allyColor":     "#42EEC7",
		"enemyColor":    "#FF4655",
	}

	data, err := decodeSettingsPatch(
		CanvasPatchEntry{
			Action:  "update",
			Payload: map[string]any{"agentsSettings": settings},
		},
		"agents_settings",
		"agentsSettings",
	)
	require.NoError(t, err)

	var decoded IconSettings
	require.NoError(t, json.Unmarshal(data, &decoded))
	assert.Equal(t, 110, decoded.Scale)
	assert.Equal(t, "#42EEC7", decoded.AllyColor)
}

func TestDecodeSettingsPatchValidation(t *testing.T) {
	tests := []struct {
		name  string
		entry CanvasPatchEntry
	}{
		{
			name:  "invalid action",
			entry: CanvasPatchEntry{Action: "remove", Payload: map[string]any{}},
		},
		{
			name:  "missing payload",
			entry: CanvasPatchEntry{Action: "update"},
		},
		{
			name:  "missing settings key",
			entry: CanvasPatchEntry{Action: "update", Payload: map[string]any{}},
		},
		{
			name: "invalid settings value",
			entry: CanvasPatchEntry{
				Action:  "update",
				Payload: map[string]any{"agentsSettings": "not-an-object"},
			},
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			_, err := decodeSettingsPatch(test.entry, "agents_settings", "agentsSettings")

			assert.ErrorIs(t, err, ErrInvalidPatch)
		})
	}
}
