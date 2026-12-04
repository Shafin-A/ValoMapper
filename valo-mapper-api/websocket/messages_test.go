package websocket

import (
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestParseMessage(t *testing.T) {
	message, err := ParseMessage([]byte(`{
		"type": "agent_moved",
		"phaseIndex": 2,
		"data": {"id": "agent-1", "x": 10, "y": 20},
		"timestamp": 1700000000
	}`))
	require.NoError(t, err)
	require.NotNil(t, message)

	assert.Equal(t, MessageTypeAgentMoved, message.Type)
	assert.Equal(t, 2, message.PhaseIndex)
	assert.Equal(t, int64(1700000000), message.Timestamp)
	assert.Equal(t, "agent-1", message.Data["id"])
	assert.Equal(t, 10.0, message.Data["x"])
}

func TestParseMessageRejectsInvalidJSON(t *testing.T) {
	message, err := ParseMessage([]byte(`{"type":`))

	assert.Error(t, err)
	assert.Nil(t, message)
}

func TestMessageMarshalRoundTrip(t *testing.T) {
	original := &Message{
		Type:       MessageTypeCursorMove,
		PhaseIndex: 1,
		Data:       map[string]any{"userId": "user-1", "x": 42},
		Timestamp:  123,
	}

	encoded, err := original.Marshal()
	require.NoError(t, err)

	var decoded Message
	require.NoError(t, json.Unmarshal(encoded, &decoded))

	assert.Equal(t, original.Type, decoded.Type)
	assert.Equal(t, original.PhaseIndex, decoded.PhaseIndex)
	assert.Equal(t, original.Data["userId"], decoded.Data["userId"])
	assert.Equal(t, original.Timestamp, decoded.Timestamp)
}

func TestMessageMarshalOmitsEmptyFields(t *testing.T) {
	encoded, err := (&Message{Type: MessageTypeFullSync, Data: map[string]any{}}).Marshal()
	require.NoError(t, err)

	var decoded map[string]any
	require.NoError(t, json.Unmarshal(encoded, &decoded))

	assert.Equal(t, MessageTypeFullSync, decoded["type"])
	assert.NotContains(t, decoded, "phaseIndex")
	assert.NotContains(t, decoded, "timestamp")
}

func TestBatchMessageMarshal(t *testing.T) {
	batch := BatchMessage{
		Type:       MessageTypeBatchUpdate,
		PhaseIndex: 3,
		Operations: []Message{
			{Type: MessageTypeAgentMoved, Data: map[string]any{"id": "a"}},
			{Type: MessageTypeAgentRemoved, Data: map[string]any{"id": "b"}},
		},
		Timestamp: 456,
	}

	encoded, err := json.Marshal(batch)
	require.NoError(t, err)

	var decoded BatchMessage
	require.NoError(t, json.Unmarshal(encoded, &decoded))

	assert.Equal(t, MessageTypeBatchUpdate, decoded.Type)
	assert.Equal(t, 3, decoded.PhaseIndex)
	assert.Len(t, decoded.Operations, 2)
	assert.Equal(t, MessageTypeAgentRemoved, decoded.Operations[1].Type)
	assert.Equal(t, int64(456), decoded.Timestamp)
}
