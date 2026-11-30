import { useBulkDeleteStrategies } from "@/hooks/api/use-bulk-delete-strategies";
import { useBulkUpdateStrategies } from "@/hooks/api/use-bulk-update-strategies";
import { useDeleteStrategy } from "@/hooks/api/use-delete-strategy";
import { useDuplicateStrategy } from "@/hooks/api/use-duplicate-strategy";
import { useFolders } from "@/hooks/api/use-folder";
import { useStrategyLibrary } from "@/hooks/api/use-strategy-library";
import { useStrategyTags } from "@/hooks/api/use-strategy-tags";
import { useUpdateStrategy } from "@/hooks/api/use-update-strategy";
import { useUser } from "@/hooks/api/use-user";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import { FREE_STRATEGY_LIMIT } from "@/lib/consts";
import {
  DEFAULT_STRATEGY_LIBRARY_FILTERS,
  type StrategyLibraryFilters,
} from "@/lib/strategy-library";
import {
  getStrategyCleanupGracePeriod,
  getStrategyRetentionPreview,
  summarizeStrategyNames,
} from "@/lib/strategy-cleanup";
import { convertFolderOrStrategyId } from "@/lib/strategy-tree";
import type { Strategy, StrategyData } from "@/lib/types";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { StrategyLibraryView } from "@/components/strategies/library-toolbar";

const countStrategies = (items: StrategyData[]): number =>
  items.reduce((total, item) => {
    if (item.type === "strategy") {
      return total + 1;
    }

    if (!item.children || item.children.length === 0) {
      return total;
    }

    return total + countStrategies(item.children);
  }, 0);

const walkTree = (
  items: StrategyData[],
  visit: (item: StrategyData) => void,
) => {
  for (const item of items) {
    visit(item);
    if (item.children?.length) {
      walkTree(item.children, visit);
    }
  }
};

type TagTarget = {
  id: number;
  name: string;
  tags: string[];
};

export const useStrategyLibraryPage = () => {
  const t = useTranslations("strategies");
  const { user, loading: authLoading } = useFirebaseAuth();
  const { data, isLoading, isError, error, refetch } = useFolders();
  const { data: userProfile, isLoading: isUserProfileLoading } = useUser();

  const rootName = t("rootName");
  const [navigationPath, setNavigationPath] = useState<
    { id: string; name: string }[]
  >([{ id: "root", name: rootName }]);
  const [view, setView] = useState<StrategyLibraryView>("folders");
  const [filters, setFilters] = useState<StrategyLibraryFilters>({
    ...DEFAULT_STRATEGY_LIBRARY_FILTERS,
  });
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [tagTarget, setTagTarget] = useState<TagTarget | null>(null);
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const debouncedQuery = useDebouncedValue(filters.query, 300);
  const libraryFilters = useMemo(
    () => ({ ...filters, query: debouncedQuery }),
    [debouncedQuery, filters],
  );
  const library = useStrategyLibrary(libraryFilters, view === "library");
  const { tags: availableTags } = useStrategyTags();
  const duplicateStrategy = useDuplicateStrategy();
  const updateStrategy = useUpdateStrategy();
  const deleteStrategy = useDeleteStrategy();
  const bulkUpdate = useBulkUpdateStrategies();
  const bulkDelete = useBulkDeleteStrategies();

  useEffect(() => {
    setNavigationPath((previous) => {
      if (previous[0]?.name === rootName) return previous;
      return previous.map((part, index) =>
        index === 0 ? { ...part, name: rootName } : part,
      );
    });
  }, [rootName]);

  const treeData = useMemo(() => data || [], [data]);
  const strategyCount = countStrategies(treeData);
  const hasValoMapperPremium = Boolean(userProfile?.isSubscribed);
  const canManageFolders = !isUserProfileLoading && hasValoMapperPremium;
  const premiumTrialDaysLeft =
    typeof userProfile?.premiumTrialDaysLeft === "number" &&
    userProfile.premiumTrialDaysLeft > 0
      ? userProfile.premiumTrialDaysLeft
      : null;

  const subscriptionEndsAt = userProfile?.subscriptionEndedAt
    ? new Date(userProfile.subscriptionEndedAt)
    : null;

  const hasScheduledCancellation =
    hasValoMapperPremium &&
    subscriptionEndsAt !== null &&
    !Number.isNaN(subscriptionEndsAt.getTime()) &&
    subscriptionEndsAt.getTime() > Date.now();

  const strategyCleanupGracePeriod = getStrategyCleanupGracePeriod(
    hasValoMapperPremium,
    subscriptionEndsAt,
  );

  const { kept: keptStrategies, deleted: deletedStrategies } =
    getStrategyRetentionPreview(treeData);

  const { visibleNames: keptStrategyNames } = summarizeStrategyNames(
    keptStrategies,
    FREE_STRATEGY_LIMIT,
  );

  const {
    visibleNames: deletedStrategyNames,
    hiddenCount: hiddenDeletedStrategiesCount,
  } = summarizeStrategyNames(deletedStrategies);

  const keptStrategiesPreview = keptStrategyNames.join(", ");
  const deletedStrategiesPreview = deletedStrategyNames.join(", ");

  const getCurrentItems = (): StrategyData[] => {
    if (navigationPath.length === 1) return treeData;

    let current = treeData;
    for (let i = 1; i < navigationPath.length; i++) {
      const folder = current.find((item) => item.id === navigationPath[i].id);
      if (folder?.children) current = folder.children;
    }
    return current;
  };

  const navigateToFolder = (folderId: string, folderName: string) => {
    setNavigationPath([...navigationPath, { id: folderId, name: folderName }]);
    setView("folders");
    setSelectedIds(new Set());
  };

  const navigateToBreadcrumb = (index: number) => {
    setNavigationPath(navigationPath.slice(0, index + 1));
    setView("folders");
    setSelectedIds(new Set());
  };

  const currentItems = getCurrentItems();
  const currentFolderId =
    navigationPath.length === 1
      ? null
      : convertFolderOrStrategyId(
          navigationPath[navigationPath.length - 1].id,
          "folder",
        );

  const folderLabels = useMemo(() => {
    const labels: Record<number, string> = {};
    walkTree(treeData, (item) => {
      if (item.type === "folder") {
        labels[convertFolderOrStrategyId(item.id, "folder")] = item.name;
      }
    });
    return labels;
  }, [treeData]);

  const treeStrategyById = useMemo(() => {
    const strategies = new Map<number, StrategyData>();
    walkTree(treeData, (item) => {
      if (item.type === "strategy" && item.strategyId) {
        strategies.set(item.strategyId, item);
      }
    });
    return strategies;
  }, [treeData]);

  const libraryById = useMemo(() => {
    const strategies = new Map<number, Strategy>();
    library.items.forEach((strategy) => strategies.set(strategy.id, strategy));
    return strategies;
  }, [library.items]);

  const selectedStrategies = useMemo(
    () =>
      Array.from(selectedIds)
        .map((id) => libraryById.get(id) ?? treeStrategyById.get(id))
        .filter((strategy): strategy is Strategy | StrategyData =>
          Boolean(strategy),
        ),
    [libraryById, selectedIds, treeStrategyById],
  );

  const allSelectedFavorite =
    selectedStrategies.length > 0 &&
    selectedStrategies.every((strategy) => strategy.isFavorite);

  const handleFiltersChange = (patch: Partial<StrategyLibraryFilters>) => {
    setFilters((previous) => ({ ...previous, ...patch }));
    const opensLibrary = [
      "query",
      "tags",
      "favoriteOnly",
      "mapId",
      "side",
      "sort",
    ].some((key) => key in patch);
    if (opensLibrary) {
      setView("library");
    }
    setSelectedIds(new Set());
  };

  const handleClearFilters = () => {
    setFilters({ ...DEFAULT_STRATEGY_LIBRARY_FILTERS });
    setView("folders");
    setSelectedIds(new Set());
  };

  const handleViewChange = (nextView: StrategyLibraryView) => {
    setView(nextView);
    if (nextView === "folders") {
      setFilters({ ...DEFAULT_STRATEGY_LIBRARY_FILTERS });
    }
    setSelectedIds(new Set());
  };

  const handleToggleSelectionMode = () => {
    setSelectionMode((previous) => !previous);
    setSelectedIds(new Set());
  };

  const toggleSelect = (strategyId: number) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(strategyId)) {
        next.delete(strategyId);
      } else {
        next.add(strategyId);
      }
      return next;
    });
  };

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const visibleStrategyIds = useMemo(() => {
    if (view === "library") {
      return library.items.map((strategy) => strategy.id);
    }
    return currentItems.flatMap((item) =>
      item.type === "strategy" && item.strategyId ? [item.strategyId] : [],
    );
  }, [currentItems, library.items, view]);

  const handleSelectAll = () => {
    setSelectedIds(new Set(visibleStrategyIds));
  };

  const openTagEditor = (strategy: {
    id: number;
    name: string;
    tags?: string[];
  }) => {
    setTagTarget({
      id: strategy.id,
      name: strategy.name,
      tags: strategy.tags ?? [],
    });
  };

  const closeTagEditor = () => {
    setTagTarget(null);
  };

  const handleTagEditorSave = (tags: string[]) => {
    if (!tagTarget) return;
    updateStrategy.mutate(
      { strategyId: tagTarget.id, tags },
      { onSuccess: () => setTagTarget(null) },
    );
  };

  const handleDuplicate = (strategy: Strategy) => {
    duplicateStrategy.mutate({ strategyId: strategy.id });
  };

  const handleDuplicateTreeItem = (item: StrategyData) => {
    const strategyId =
      item.strategyId ?? convertFolderOrStrategyId(item.id, "strategy");
    duplicateStrategy.mutate({ strategyId });
  };

  const handleToggleFavorite = (strategy: Strategy) => {
    updateStrategy.mutate({
      strategyId: strategy.id,
      isFavorite: !strategy.isFavorite,
      silent: true,
    });
  };

  const handleToggleFavoriteTreeItem = (item: StrategyData) => {
    const strategyId =
      item.strategyId ?? convertFolderOrStrategyId(item.id, "strategy");
    updateStrategy.mutate({
      strategyId,
      isFavorite: !item.isFavorite,
      silent: true,
    });
  };

  const handleEditTagsTreeItem = (item: StrategyData) => {
    const strategyId =
      item.strategyId ?? convertFolderOrStrategyId(item.id, "strategy");
    openTagEditor({
      id: strategyId,
      name: item.name,
      tags: item.tags,
    });
  };

  const handleDelete = (strategy: Strategy) => {
    deleteStrategy.mutate(
      { strategyId: strategy.id },
      {
        onSuccess: () => {
          setSelectedIds((previous) => {
            const next = new Set(previous);
            next.delete(strategy.id);
            return next;
          });
        },
      },
    );
  };

  const handleRename = (strategy: Strategy, name: string) => {
    updateStrategy.mutate({ strategyId: strategy.id, name });
  };

  const handleBulkFavorite = () => {
    if (selectedIds.size === 0) return;
    bulkUpdate.mutate(
      {
        ids: Array.from(selectedIds),
        isFavorite: !allSelectedFavorite,
      },
      { onSuccess: clearSelection },
    );
  };

  const handleBulkTagsSubmit = ({
    addTags,
    removeTags,
  }: {
    addTags: string[];
    removeTags: string[];
  }) => {
    if (selectedIds.size === 0) return;
    bulkUpdate.mutate(
      {
        ids: Array.from(selectedIds),
        addTags,
        removeTags,
      },
      {
        onSuccess: () => {
          setBulkTagOpen(false);
          clearSelection();
        },
      },
    );
  };

  const handleBulkDeleteConfirm = () => {
    if (selectedIds.size === 0) return;
    bulkDelete.mutate(Array.from(selectedIds), {
      onSuccess: () => {
        setBulkDeleteOpen(false);
        clearSelection();
      },
    });
  };

  return {
    authLoading,
    user,
    isLoading,
    isError,
    error,
    refetch,
    isUserProfileLoading,
    hasValoMapperPremium,
    canManageFolders,
    hasScheduledCancellation,
    premiumTrialDaysLeft,
    subscriptionPlan: userProfile?.subscriptionPlan ?? null,
    strategyCount,
    treeData,
    navigationPath,
    currentItems,
    currentFolderId,
    navigateToFolder,
    navigateToBreadcrumb,
    view,
    filters,
    availableTags,
    library,
    handleFiltersChange,
    handleClearFilters,
    handleViewChange,
    selectionMode,
    selectedIds,
    handleToggleSelectionMode,
    toggleSelect,
    clearSelection,
    handleSelectAll,
    allSelectedFavorite,
    tagTarget,
    bulkTagOpen,
    bulkMoveOpen,
    bulkDeleteOpen,
    setBulkTagOpen,
    setBulkMoveOpen,
    setBulkDeleteOpen,
    openTagEditor,
    closeTagEditor,
    handleTagEditorSave,
    handleDuplicate,
    handleDuplicateTreeItem,
    handleToggleFavorite,
    handleToggleFavoriteTreeItem,
    handleEditTagsTreeItem,
    handleDelete,
    handleRename,
    handleBulkFavorite,
    handleBulkTagsSubmit,
    handleBulkDeleteConfirm,
    strategyCleanupGracePeriod,
    keptStrategiesPreview,
    deletedStrategiesPreview,
    deletedStrategies,
    hiddenDeletedStrategiesCount,
    folderLabels,
    bulkUpdatePending: bulkUpdate.isPending,
    bulkDeletePending: bulkDelete.isPending,
    updateStrategyPending: updateStrategy.isPending,
  };
};
