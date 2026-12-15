package websocket

import (
	"log/slog"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

const (
	writeWait = 10 * time.Second

	pongWait = 60 * time.Second

	pingPeriod = (pongWait * 9) / 10

	maxMessageSize = 512 * 1024
)

type Client struct {
	hub *Hub

	conn *websocket.Conn

	send chan []byte

	lobbyCode string

	id string

	username string

	color string
}

func NewClient(hub *Hub, conn *websocket.Conn, lobbyCode string, username string, color string) *Client {
	return &Client{
		hub:       hub,
		conn:      conn,
		send:      make(chan []byte, 256),
		lobbyCode: lobbyCode,
		id:        uuid.New().String(),
		username:  username,
		color:     color,
	}
}

func (c *Client) ReadPump() {
	defer func() {
		select {
		case c.hub.unregister <- c:
		case <-c.hub.stop:
		}
		_ = c.conn.Close()
	}()

	c.conn.SetReadLimit(maxMessageSize)
	if err := c.conn.SetReadDeadline(time.Now().Add(pongWait)); err != nil {
		slog.Error("error setting read deadline", "error", err)
		return
	}
	c.conn.SetPongHandler(func(string) error {
		if err := c.conn.SetReadDeadline(time.Now().Add(pongWait)); err != nil {
			slog.Error("error setting read deadline in pong handler", "error", err)
		}
		return nil
	})

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				slog.Error("websocket error", "error", err)
			}
			break
		}

		msg, err := ParseMessage(message)
		if err != nil {
			slog.Error("error parsing message", "error", err)
			continue
		}

		if msg.Type == MessageTypeCursorMove {
			if !addCursorIdentity(msg, c) {
				continue
			}

			msgBytes, err := msg.Marshal()
			if err != nil {
				continue
			}

			if !c.broadcast(msgBytes) {
				return
			}
			continue
		}

		if !c.broadcast(message) {
			return
		}
	}

}

func addCursorIdentity(msg *Message, client *Client) bool {
	if msg == nil || msg.Data == nil {
		return false
	}

	msg.Data["userId"] = client.id
	msg.Data["username"] = client.username
	msg.Data["color"] = client.color
	return true
}

func (c *Client) broadcast(message []byte) bool {
	select {
	case c.hub.broadcast <- &LobbyMessage{
		LobbyCode: c.lobbyCode,
		Message:   message,
		Sender:    c,
	}:
		return true
	case <-c.hub.stop:
		return false
	}
}

func (c *Client) WritePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		_ = c.conn.Close()
	}()

	for {
		select {
		case <-c.hub.stop:
			if err := c.conn.SetWriteDeadline(time.Now().Add(writeWait)); err != nil {
				return
			}
			if err := c.conn.WriteMessage(websocket.CloseMessage,
				websocket.FormatCloseMessage(websocket.CloseGoingAway, "server shutting down")); err != nil && err != websocket.ErrCloseSent {
				slog.Error("error sending close message", "error", err)
			}
			return
		case message, ok := <-c.send:
			if err := c.conn.SetWriteDeadline(time.Now().Add(writeWait)); err != nil {
				return
			}
			if !ok {
				if err := c.conn.WriteMessage(websocket.CloseMessage, []byte{}); err != nil && err != websocket.ErrCloseSent {
					slog.Error("error writing close message", "error", err)
				}
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			if _, err := w.Write(message); err != nil {
				slog.Error("error writing message", "error", err)
			}

			n := len(c.send)
			for range n {
				if _, err := w.Write([]byte{'\n'}); err != nil {
					slog.Error("error writing newline", "error", err)
					return
				}
				if _, err := w.Write(<-c.send); err != nil {
					slog.Error("error writing queued message", "error", err)
					return
				}
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			if err := c.conn.SetWriteDeadline(time.Now().Add(writeWait)); err != nil {
				return
			}
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
