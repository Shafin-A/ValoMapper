package models

import (
	"fmt"
	"sync"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestStrategySave(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("creates strategy successfully without folder", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "strategy-user-1")
		lobby := createTestLobby(t, pool, "TEST123")

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Test Strategy",
			FolderID:  nil,
		}

		err := strategy.Save()
		require.NoError(t, err)
		assert.NotZero(t, strategy.ID)
		assert.NotZero(t, strategy.CreatedAt)
		assert.NotZero(t, strategy.UpdatedAt)
		assert.Equal(t, user.ID, strategy.UserID)
		assert.Equal(t, "TEST123", strategy.LobbyCode)
		assert.Equal(t, "Test Strategy", strategy.Name)
		assert.Nil(t, strategy.FolderID)
	})

	t.Run("creates strategy with folder", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "strategy-user-2")
		lobby := createTestLobby(t, pool, "TEST456")

		folder := &Folder{
			UserID: user.ID,
			Name:   "Test Folder",
		}
		err := folder.Save()
		require.NoError(t, err)

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Strategy in Folder",
			FolderID:  &folder.ID,
		}

		err = strategy.Save()
		require.NoError(t, err)
		assert.NotZero(t, strategy.ID)
		assert.NotNil(t, strategy.FolderID)
		assert.Equal(t, folder.ID, *strategy.FolderID)
	})

	t.Run("fails with invalid user_id", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		lobby := createTestLobby(t, pool, "TEST789")

		strategy := &Strategy{
			UserID:    99999,
			LobbyCode: lobby.Code,
			Name:      "Invalid Strategy",
		}

		err := strategy.Save()
		assert.Error(t, err)
	})

	t.Run("fails with invalid folder_id", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "strategy-user-3")
		lobby := createTestLobby(t, pool, "TEST999")
		invalidFolderID := 99999

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Invalid Folder Strategy",
			FolderID:  &invalidFolderID,
		}

		err := strategy.Save()
		assert.Error(t, err)
	})
}

func TestStrategyUpdate(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("updates strategy name and folder", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "update-user")
		lobby := createTestLobby(t, pool, "UPDATE123")

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Original Name",
		}
		err := strategy.Save()
		require.NoError(t, err)

		originalUpdatedAt := strategy.UpdatedAt

		folder := &Folder{
			UserID: user.ID,
			Name:   "New Folder",
		}
		err = folder.Save()
		require.NoError(t, err)

		strategy.Name = "Updated Name"
		strategy.FolderID = &folder.ID

		err = strategy.Update()
		require.NoError(t, err)
		assert.True(t, strategy.UpdatedAt.After(originalUpdatedAt))

		loaded, err := GetStrategyByID(strategy.ID)
		require.NoError(t, err)
		require.NotNil(t, loaded)
		assert.Equal(t, "Updated Name", loaded.Name)
		assert.NotNil(t, loaded.FolderID)
		assert.Equal(t, folder.ID, *loaded.FolderID)
	})

	t.Run("can set folder to null", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "null-folder-user")
		lobby := createTestLobby(t, pool, "NULL123")

		folder := &Folder{
			UserID: user.ID,
			Name:   "Remove Me",
		}
		err := folder.Save()
		require.NoError(t, err)

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Strategy",
			FolderID:  &folder.ID,
		}
		err = strategy.Save()
		require.NoError(t, err)

		strategy.FolderID = nil
		err = strategy.Update()
		require.NoError(t, err)

		loaded, err := GetStrategyByID(strategy.ID)
		require.NoError(t, err)
		assert.Nil(t, loaded.FolderID)
	})

	t.Run("returns error for non-existent strategy", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		strategy := &Strategy{
			ID:   99999,
			Name: "Non-existent",
		}

		err := strategy.Update()
		assert.Error(t, err)
	})
}

func TestStrategyDelete(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("deletes strategy successfully", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "delete-user")
		lobby := createTestLobby(t, pool, "DELETE123")

		strategy := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Delete Me",
		}
		err := strategy.Save()
		require.NoError(t, err)

		err = strategy.Delete()
		require.NoError(t, err)

		loaded, err := GetStrategyByID(strategy.ID)
		require.NoError(t, err)
		assert.Nil(t, loaded)
	})

	t.Run("does not error when deleting non-existent strategy", func(t *testing.T) {
		truncateTables(t, pool, "strategies")

		strategy := &Strategy{
			ID: 99999,
		}

		err := strategy.Delete()
		assert.NoError(t, err)
	})
}

func TestGetStrategyByID(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("returns strategy when found", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "get-user")
		lobby := createTestLobby(t, pool, "GET123")

		created := &Strategy{
			UserID:    user.ID,
			LobbyCode: lobby.Code,
			Name:      "Get Me",
		}
		err := created.Save()
		require.NoError(t, err)

		strategy, err := GetStrategyByID(created.ID)
		require.NoError(t, err)
		require.NotNil(t, strategy)

		assert.Equal(t, created.ID, strategy.ID)
		assert.Equal(t, user.ID, strategy.UserID)
		assert.Equal(t, "GET123", strategy.LobbyCode)
		assert.Equal(t, "Get Me", strategy.Name)
		assert.NotZero(t, strategy.CreatedAt)
	})

	t.Run("returns nil when not found", func(t *testing.T) {
		truncateTables(t, pool, "strategies")

		strategy, err := GetStrategyByID(99999)
		require.NoError(t, err)
		assert.Nil(t, strategy)
	})
}

func TestGetStrategySummariesByUserID(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("joins lobby metadata and filters by folder", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "summary-user")
		folder := &Folder{UserID: user.ID, Name: "Summary Folder"}
		require.NoError(t, folder.Save())

		lobbyOne := createTestLobby(t, pool, "SUMM01")
		lobbyTwo := createTestLobby(t, pool, "SUMM02")

		strategyOne := &Strategy{UserID: user.ID, LobbyCode: lobbyOne.Code, Name: "One"}
		require.NoError(t, strategyOne.Save())

		strategyTwo := &Strategy{UserID: user.ID, LobbyCode: lobbyTwo.Code, Name: "Two", FolderID: &folder.ID}
		require.NoError(t, strategyTwo.Save())

		summaries, err := GetStrategySummariesByUserID(user.ID, nil)
		require.NoError(t, err)
		require.Len(t, summaries, 2)

		byID := make(map[int]StrategySummary, len(summaries))
		for _, summary := range summaries {
			byID[summary.ID] = summary
		}

		first, ok := byID[strategyOne.ID]
		require.True(t, ok)
		assert.Equal(t, "One", first.Name)
		assert.Equal(t, lobbyOne.Code, first.LobbyCode)
		assert.Equal(t, "ascent", first.SelectedMapID)
		assert.Nil(t, first.FolderID)
		assert.False(t, first.UpdatedAt.IsZero())

		second, ok := byID[strategyTwo.ID]
		require.True(t, ok)
		require.NotNil(t, second.FolderID)
		assert.Equal(t, folder.ID, *second.FolderID)

		inFolder, err := GetStrategySummariesByUserID(user.ID, &folder.ID)
		require.NoError(t, err)
		require.Len(t, inFolder, 1)
		assert.Equal(t, strategyTwo.ID, inFolder[0].ID)
	})
}

func TestCountStrategiesByUserID(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("returns total strategies for user", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "count-user")

		for i := 1; i <= 3; i++ {
			lobbyCode := "COUNT" + string(rune('0'+i))
			createTestLobby(t, pool, lobbyCode)
			strategy := &Strategy{
				UserID:    user.ID,
				LobbyCode: lobbyCode,
				Name:      "Count Strategy " + string(rune('0'+i)),
			}
			err := strategy.Save()
			require.NoError(t, err)
		}

		count, err := CountStrategiesByUserID(user.ID)
		require.NoError(t, err)
		assert.Equal(t, 3, count)
	})

	t.Run("returns zero when user has no strategies", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "count-empty-user")

		count, err := CountStrategiesByUserID(user.ID)
		require.NoError(t, err)
		assert.Equal(t, 0, count)
	})
}

func TestSaveStrategyForFreeUserSerializesLimit(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)
	truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

	user := createTestUser(t, pool, "free-limit-race")
	lobbyOne := createTestLobby(t, pool, "RACE001")
	lobbyTwo := createTestLobby(t, pool, "RACE002")

	var ready sync.WaitGroup
	ready.Add(2)
	start := make(chan struct{})
	results := make(chan bool, 2)
	errorsCh := make(chan error, 2)

	save := func(lobbyCode string) {
		ready.Done()
		<-start
		saved, err := SaveStrategyForFreeUser(&Strategy{
			UserID:    user.ID,
			LobbyCode: lobbyCode,
			Name:      "Concurrent strategy",
		})
		results <- saved
		errorsCh <- err
	}

	go save(lobbyOne.Code)
	go save(lobbyTwo.Code)
	ready.Wait()
	close(start)

	savedCount := 0
	for range 2 {
		require.NoError(t, <-errorsCh)
		if <-results {
			savedCount++
		}
	}
	assert.Equal(t, 1, savedCount)

	count, err := CountStrategiesByUserID(user.ID)
	require.NoError(t, err)
	assert.Equal(t, 1, count)
}

func TestDeleteExcessStrategiesForUser(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping integration test")
	}

	pool := setupTestDB(t)
	defer cleanupTestDB(t, pool)

	t.Run("deletes strategies beyond keep count keeping most recent", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "excess-user-1")
		var savedIDs []int
		for i := 1; i <= 5; i++ {
			lobbyCode := fmt.Sprintf("EXC%d", i)
			createTestLobby(t, pool, lobbyCode)
			strategy := &Strategy{
				UserID:    user.ID,
				LobbyCode: lobbyCode,
				Name:      fmt.Sprintf("Strategy %d", i),
			}
			err := strategy.Save()
			require.NoError(t, err)
			savedIDs = append(savedIDs, strategy.ID)
		}

		deleted, err := DeleteExcessStrategiesForUser(user.ID, 3)
		require.NoError(t, err)
		assert.Equal(t, int64(2), deleted)

		remaining, err := GetStrategySummariesByUserID(user.ID, nil)
		require.NoError(t, err)
		assert.Len(t, remaining, 3)

		// The 3 most recently created (highest IDs) must be kept
		remainingIDs := make(map[int]bool, len(remaining))
		for _, s := range remaining {
			remainingIDs[s.ID] = true
		}
		assert.True(t, remainingIDs[savedIDs[4]], "5th created should be kept")
		assert.True(t, remainingIDs[savedIDs[3]], "4th created should be kept")
		assert.True(t, remainingIDs[savedIDs[2]], "3rd created should be kept")
		assert.False(t, remainingIDs[savedIDs[1]], "2nd created should be deleted")
		assert.False(t, remainingIDs[savedIDs[0]], "1st created should be deleted")
	})

	t.Run("does nothing when user has exactly keep count strategies", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "excess-user-2")
		for i := 1; i <= 3; i++ {
			lobbyCode := fmt.Sprintf("FEW%d", i)
			createTestLobby(t, pool, lobbyCode)
			strategy := &Strategy{
				UserID:    user.ID,
				LobbyCode: lobbyCode,
				Name:      fmt.Sprintf("Strategy %d", i),
			}
			err := strategy.Save()
			require.NoError(t, err)
		}

		deleted, err := DeleteExcessStrategiesForUser(user.ID, 3)
		require.NoError(t, err)
		assert.Equal(t, int64(0), deleted)

		remaining, err := GetStrategySummariesByUserID(user.ID, nil)
		require.NoError(t, err)
		assert.Len(t, remaining, 3)
	})

	t.Run("does nothing when user has no strategies", func(t *testing.T) {
		truncateTables(t, pool, "strategies", "folders", "lobbies", "maps", "users")

		user := createTestUser(t, pool, "excess-user-3")

		deleted, err := DeleteExcessStrategiesForUser(user.ID, 3)
		require.NoError(t, err)
		assert.Equal(t, int64(0), deleted)
	})
}
