"use client";

import { StrategiesContent } from "@/components/strategies/strategies-content";
import { StrategiesHeader } from "@/components/strategies/strategies-header";
import { LibraryToolbar } from "@/components/strategies/library-toolbar";
import { LibraryView } from "@/components/strategies/library-view";
import { BulkActionBar } from "@/components/strategies/bulk-action-bar";
import { BulkTagDialog } from "@/components/strategies/bulk-tag-dialog";
import { BulkMoveDialogContent } from "@/components/strategies/bulk-move-dialog-content";
import { BulkDeleteDialog } from "@/components/strategies/bulk-delete-dialog";
import { TagEditorDialog } from "@/components/strategies/tag-editor-dialog";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import { FREE_STRATEGY_LIMIT } from "@/lib/consts";
import { Suspense } from "react";
import {
  StrategiesAuthRequired,
  StrategiesCleanupAlert,
  StrategiesLoadError,
  StrategiesLoadingState,
  StrategiesSkeleton,
} from "./strategies-page-states";
import { useStrategyLibraryPage } from "./use-strategy-library-page";

const MyStrategiesPage = () => {
  const {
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
    subscriptionPlan,
    strategyCount,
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
    bulkUpdatePending,
    bulkDeletePending,
    updateStrategyPending,
  } = useStrategyLibraryPage();

  if (authLoading) {
    return <StrategiesLoadingState variant="auth" />;
  }

  if (!user) {
    return <StrategiesAuthRequired />;
  }

  if (isLoading) {
    return <StrategiesLoadingState variant="folders" />;
  }

  if (isError) {
    return <StrategiesLoadError error={error} />;
  }

  return (
    <div className="min-h-screen">
      <div
        id="main-content"
        role="main"
        tabIndex={-1}
        className={cn(
          "mx-auto max-w-[1600px] px-4 py-6 sm:px-8 sm:py-8",
          selectionMode && selectedIds.size > 0 && "pb-32 sm:pb-8",
        )}
      >
        <Suspense fallback={<StrategiesSkeleton />}>
          <StrategiesHeader
            navigationPath={navigationPath}
            currentFolderId={currentFolderId}
            refetch={refetch}
            navigateToBreadcrumb={navigateToBreadcrumb}
            canManageFolders={canManageFolders}
            isUserLoading={isUserProfileLoading}
            hasValoMapperPremium={hasValoMapperPremium}
            hasScheduledCancellation={hasScheduledCancellation}
            subscriptionPlan={subscriptionPlan}
            premiumTrialDaysLeft={premiumTrialDaysLeft}
            strategyCount={strategyCount}
            freeStrategyLimit={FREE_STRATEGY_LIMIT}
            upgradeReturnToPath="/strategies"
          />

          <LibraryToolbar
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onClearFilters={handleClearFilters}
            availableTags={availableTags}
            view={view}
            onViewChange={handleViewChange}
            selectionMode={selectionMode}
            onToggleSelectionMode={handleToggleSelectionMode}
            isFetching={view === "library" && library.isFetching}
            resultCount={view === "library" ? library.total : undefined}
          />

          {strategyCleanupGracePeriod && (
            <StrategiesCleanupAlert
              gracePeriod={strategyCleanupGracePeriod}
              keptPreview={keptStrategiesPreview}
              deletedPreview={deletedStrategiesPreview}
              deletedCount={deletedStrategies.length}
              hiddenCount={hiddenDeletedStrategiesCount}
            />
          )}

          {view === "library" ? (
            <LibraryView
              items={library.items}
              total={library.total}
              isLoading={library.isLoading}
              isError={library.isError}
              error={library.error}
              hasNextPage={library.hasNextPage}
              isFetchingNextPage={library.isFetchingNextPage}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              folderLabels={folderLabels}
              onToggleSelect={toggleSelect}
              onSelectAll={handleSelectAll}
              onClearSelection={clearSelection}
              onClearFilters={handleClearFilters}
              onRetry={() => void library.refetch()}
              onLoadMore={() => void library.fetchNextPage()}
              onRename={handleRename}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onEditTags={openTagEditor}
              onToggleFavorite={handleToggleFavorite}
            />
          ) : (
            <StrategiesContent
              currentItems={currentItems}
              currentLocationId={navigationPath[navigationPath.length - 1].id}
              navigateToFolder={navigateToFolder}
              canManageFolders={canManageFolders}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onDuplicate={handleDuplicateTreeItem}
              onEditTags={handleEditTagsTreeItem}
              onToggleFavorite={handleToggleFavoriteTreeItem}
            />
          )}

          {selectionMode && selectedIds.size > 0 && (
            <BulkActionBar
              selectedCount={selectedIds.size}
              allSelectedFavorite={allSelectedFavorite}
              isPending={bulkUpdatePending || bulkDeletePending}
              onMove={() => setBulkMoveOpen(true)}
              onTags={() => setBulkTagOpen(true)}
              onToggleFavorite={handleBulkFavorite}
              onDelete={() => setBulkDeleteOpen(true)}
              onClear={clearSelection}
            />
          )}

          <Dialog open={bulkMoveOpen} onOpenChange={setBulkMoveOpen}>
            <BulkMoveDialogContent
              strategyIds={Array.from(selectedIds)}
              setOpen={setBulkMoveOpen}
              onDone={clearSelection}
            />
          </Dialog>

          <TagEditorDialog
            open={tagTarget !== null}
            onOpenChange={(open) => {
              if (!open) closeTagEditor();
            }}
            strategyName={tagTarget?.name ?? ""}
            initialTags={tagTarget?.tags ?? []}
            availableTags={availableTags}
            isPending={updateStrategyPending}
            onSave={handleTagEditorSave}
          />

          <BulkTagDialog
            open={bulkTagOpen}
            onOpenChange={setBulkTagOpen}
            selectedCount={selectedIds.size}
            availableTags={availableTags}
            isPending={bulkUpdatePending}
            onSubmit={handleBulkTagsSubmit}
          />

          <BulkDeleteDialog
            open={bulkDeleteOpen}
            onOpenChange={setBulkDeleteOpen}
            count={selectedIds.size}
            isPending={bulkDeletePending}
            onConfirm={handleBulkDeleteConfirm}
          />
        </Suspense>
      </div>
    </div>
  );
};

export default MyStrategiesPage;
