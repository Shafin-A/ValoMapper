package services

import (
	"errors"
	"time"

	"valo-mapper-api/models"

	"github.com/jackc/pgerrcode"
	"github.com/jackc/pgx/v5/pgconn"
)

var (
	ErrLobbyCodeRequired     = errors.New("lobby code is required")
	ErrStrategyNameRequired  = errors.New("strategy name is required")
	ErrStrategyLobbyNotFound = errors.New("lobby not found")
	ErrStrategyFreePlanLimit = errors.New("free plan limit reached")
	ErrStrategyAlreadySaved  = errors.New("you have already saved this lobby")
	ErrStrategyNotFound      = errors.New("strategy not found")
	ErrStrategyAccessDenied  = errors.New("you do not have access to this strategy")
)

type StrategyRepository interface {
	GetLobbyMetaByCode(code string) (*models.LobbyMeta, error)
	StrategyExistsByUserAndLobby(userID int, lobbyCode string) (bool, error)
	CountStrategiesByUserID(userID int) (int, error)
	SaveStrategyForFreeUser(s *models.Strategy) (bool, error)
	GetStrategySummariesByUserID(userID int, folderID *int) ([]models.StrategySummary, error)
	GetStrategyByID(id int) (*models.Strategy, error)
	GetFolderByID(folderID int) (*models.Folder, error)
	SaveStrategy(s *models.Strategy) error
	UpdateStrategy(s *models.Strategy) error
	DeleteStrategy(s *models.Strategy) error
}

type defaultStrategyRepository struct{}

func (r *defaultStrategyRepository) GetLobbyMetaByCode(code string) (*models.LobbyMeta, error) {
	return models.GetLobbyMetaByCode(code)
}
func (r *defaultStrategyRepository) StrategyExistsByUserAndLobby(userID int, lobbyCode string) (bool, error) {
	return models.StrategyExistsByUserAndLobby(userID, lobbyCode)
}
func (r *defaultStrategyRepository) CountStrategiesByUserID(userID int) (int, error) {
	return models.CountStrategiesByUserID(userID)
}
func (r *defaultStrategyRepository) SaveStrategyForFreeUser(s *models.Strategy) (bool, error) {
	return models.SaveStrategyForFreeUser(s)
}
func (r *defaultStrategyRepository) GetStrategySummariesByUserID(userID int, folderID *int) ([]models.StrategySummary, error) {
	return models.GetStrategySummariesByUserID(userID, folderID)
}
func (r *defaultStrategyRepository) GetStrategyByID(id int) (*models.Strategy, error) {
	return models.GetStrategyByID(id)
}
func (r *defaultStrategyRepository) GetFolderByID(folderID int) (*models.Folder, error) {
	return models.GetFolderByID(folderID)
}
func (r *defaultStrategyRepository) SaveStrategy(s *models.Strategy) error   { return s.Save() }
func (r *defaultStrategyRepository) UpdateStrategy(s *models.Strategy) error { return s.Update() }
func (r *defaultStrategyRepository) DeleteStrategy(s *models.Strategy) error { return s.Delete() }

type StrategyServiceDependencies struct {
	Repo StrategyRepository
}

type StrategyService struct {
	repo StrategyRepository
}

func NewStrategyService(deps StrategyServiceDependencies) *StrategyService {
	repo := deps.Repo
	if repo == nil {
		repo = &defaultStrategyRepository{}
	}
	return &StrategyService{repo: repo}
}

const (
	FreeStrategyLimit = 1
)

type CreateStrategyRequest struct {
	FolderID  *int
	LobbyCode string
	Name      string
}

type StrategyResponse struct {
	ID            int
	UserID        int
	FolderID      *int
	Name          string
	SelectedMapID string
	MapSide       string
	Tags          []string
	IsFavorite    bool
	LobbyCode     string
	UpdatedAt     time.Time
}

func responseTags(tags []string) []string {
	if tags == nil {
		return []string{}
	}
	return tags
}

func newStrategyResponseFromSummary(summary models.StrategySummary) *StrategyResponse {
	return &StrategyResponse{
		ID:            summary.ID,
		UserID:        summary.UserID,
		FolderID:      summary.FolderID,
		Name:          summary.Name,
		SelectedMapID: summary.SelectedMapID,
		MapSide:       summary.MapSide,
		Tags:          responseTags(summary.Tags),
		IsFavorite:    summary.IsFavorite,
		LobbyCode:     summary.LobbyCode,
		UpdatedAt:     summary.UpdatedAt,
	}
}

func (ss *StrategyService) CreateStrategy(user *models.User, req CreateStrategyRequest) (*StrategyResponse, error) {
	if req.LobbyCode == "" {
		return nil, ErrLobbyCodeRequired
	}
	if req.Name == "" {
		return nil, ErrStrategyNameRequired
	}

	lobby, err := ss.repo.GetLobbyMetaByCode(req.LobbyCode)
	if err != nil {
		return nil, err
	}
	if lobby == nil {
		return nil, ErrStrategyLobbyNotFound
	}

	exists, err := ss.repo.StrategyExistsByUserAndLobby(user.ID, req.LobbyCode)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, ErrStrategyAlreadySaved
	}

	if err := ss.validateFolderOwnership(user, req.FolderID); err != nil {
		return nil, err
	}

	strategy := &models.Strategy{
		UserID:    user.ID,
		FolderID:  req.FolderID,
		LobbyCode: req.LobbyCode,
		Name:      req.Name,
	}

	if user.IsSubscribed {
		err = ss.repo.SaveStrategy(strategy)
	} else {
		var saved bool
		saved, err = ss.repo.SaveStrategyForFreeUser(strategy)
		if err == nil && !saved {
			return nil, ErrStrategyFreePlanLimit
		}
	}
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == pgerrcode.UniqueViolation {
			return nil, ErrStrategyAlreadySaved
		}
		return nil, err
	}

	return &StrategyResponse{
		ID:            strategy.ID,
		UserID:        strategy.UserID,
		FolderID:      strategy.FolderID,
		Name:          strategy.Name,
		SelectedMapID: lobby.SelectedMapID,
		MapSide:       lobby.MapSide,
		Tags:          responseTags(strategy.Tags),
		IsFavorite:    strategy.IsFavorite,
		LobbyCode:     lobby.Code,
		UpdatedAt:     lobby.UpdatedAt,
	}, nil
}

func (ss *StrategyService) GetStrategies(userID int, folderID *int) ([]*StrategyResponse, error) {
	summaries, err := ss.repo.GetStrategySummariesByUserID(userID, folderID)
	if err != nil {
		return nil, err
	}

	responses := make([]*StrategyResponse, 0, len(summaries))
	for _, summary := range summaries {
		responses = append(responses, newStrategyResponseFromSummary(summary))
	}

	return responses, nil
}

type UpdateStrategyRequest struct {
	FolderID    *int
	HasFolderID bool
	Name        *string
	Tags        *[]string
	HasTags     bool
	IsFavorite  *bool
}

func (ss *StrategyService) UpdateStrategy(user *models.User, strategyID int, req UpdateStrategyRequest) (*StrategyResponse, error) {
	strategy, err := ss.repo.GetStrategyByID(strategyID)
	if err != nil {
		return nil, err
	}
	if strategy == nil {
		return nil, ErrStrategyNotFound
	}

	if strategy.UserID != user.ID {
		return nil, ErrStrategyAccessDenied
	}

	if req.Name != nil {
		strategy.Name = *req.Name
	}
	if req.HasFolderID {
		if err := ss.validateFolderOwnership(user, req.FolderID); err != nil {
			return nil, err
		}
		strategy.FolderID = req.FolderID
	}
	if req.HasTags {
		tags := []string{}
		if req.Tags != nil {
			tags = *req.Tags
		}
		normalizedTags, err := NormalizeStrategyTags(tags)
		if err != nil {
			return nil, err
		}
		strategy.Tags = normalizedTags
	}
	if req.IsFavorite != nil {
		strategy.IsFavorite = *req.IsFavorite
	}

	if err := ss.repo.UpdateStrategy(strategy); err != nil {
		return nil, err
	}

	lobby, err := ss.repo.GetLobbyMetaByCode(strategy.LobbyCode)
	if err != nil {
		return nil, err
	}
	if lobby == nil {
		return nil, ErrStrategyLobbyNotFound
	}

	return &StrategyResponse{
		ID:            strategy.ID,
		UserID:        strategy.UserID,
		FolderID:      strategy.FolderID,
		Name:          strategy.Name,
		SelectedMapID: lobby.SelectedMapID,
		MapSide:       lobby.MapSide,
		Tags:          responseTags(strategy.Tags),
		IsFavorite:    strategy.IsFavorite,
		LobbyCode:     lobby.Code,
		UpdatedAt:     lobby.UpdatedAt,
	}, nil
}

func (ss *StrategyService) validateFolderOwnership(user *models.User, folderID *int) error {
	if folderID == nil {
		return nil
	}

	folder, err := ss.repo.GetFolderByID(*folderID)
	if err != nil {
		return err
	}
	if folder == nil {
		return ErrFolderNotFound
	}
	if folder.UserID != user.ID {
		return ErrFolderAccessDenied
	}
	return nil
}

func (ss *StrategyService) DeleteStrategy(user *models.User, strategyID int) error {
	strategy, err := ss.repo.GetStrategyByID(strategyID)
	if err != nil {
		return err
	}
	if strategy == nil {
		return ErrStrategyNotFound
	}

	if strategy.UserID != user.ID {
		return ErrStrategyAccessDenied
	}

	return ss.repo.DeleteStrategy(strategy)
}
