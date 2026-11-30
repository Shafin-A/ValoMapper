import { fireEvent, render, screen } from "@testing-library/react";
import MyStrategiesPage from "@/app/strategies/page";
import { useBulkDeleteStrategies } from "@/hooks/api/use-bulk-delete-strategies";
import { useBulkUpdateStrategies } from "@/hooks/api/use-bulk-update-strategies";
import { useDeleteStrategy } from "@/hooks/api/use-delete-strategy";
import { useDuplicateStrategy } from "@/hooks/api/use-duplicate-strategy";
import { useFolders } from "@/hooks/api/use-folder";
import { useStrategyLibrary } from "@/hooks/api/use-strategy-library";
import { useStrategyTags } from "@/hooks/api/use-strategy-tags";
import { useUpdateStrategy } from "@/hooks/api/use-update-strategy";
import { useUser } from "@/hooks/api/use-user";
import { useFirebaseAuth } from "@/hooks/use-firebase-auth";
import type { StrategyData } from "@/lib/types";

jest.mock("@/hooks/use-firebase-auth", () => ({
  useFirebaseAuth: jest.fn(),
}));

jest.mock("@/hooks/api/use-folder", () => ({ useFolders: jest.fn() }));
jest.mock("@/hooks/api/use-user", () => ({ useUser: jest.fn() }));
jest.mock("@/hooks/api/use-strategy-library", () => ({
  useStrategyLibrary: jest.fn(),
}));
jest.mock("@/hooks/api/use-strategy-tags", () => ({
  useStrategyTags: jest.fn(),
}));
jest.mock("@/hooks/api/use-duplicate-strategy", () => ({
  useDuplicateStrategy: jest.fn(),
}));
jest.mock("@/hooks/api/use-update-strategy", () => ({
  useUpdateStrategy: jest.fn(),
}));
jest.mock("@/hooks/api/use-delete-strategy", () => ({
  useDeleteStrategy: jest.fn(),
}));
jest.mock("@/hooks/api/use-bulk-update-strategies", () => ({
  useBulkUpdateStrategies: jest.fn(),
}));
jest.mock("@/hooks/api/use-bulk-delete-strategies", () => ({
  useBulkDeleteStrategies: jest.fn(),
}));
jest.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (value: unknown) => value,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

jest.mock("@/components/shared/back-to-home-button", () => ({
  BackToHomeButton: () => <span>Back home</span>,
}));

jest.mock("@/components/strategies/strategies-header", () => ({
  StrategiesHeader: () => <div data-testid="strategies-header" />,
}));

jest.mock("@/components/strategies/library-toolbar", () => ({
  LibraryToolbar: ({
    view,
    onViewChange,
    onToggleSelectionMode,
  }: {
    view: string;
    onViewChange: (view: "folders" | "library") => void;
    onToggleSelectionMode: () => void;
  }) => (
    <div data-testid="library-toolbar">
      <span data-testid="current-view">{view}</span>
      <button type="button" onClick={() => onViewChange("library")}>
        switch to library
      </button>
      <button type="button" onClick={onToggleSelectionMode}>
        toggle selection
      </button>
    </div>
  ),
}));

jest.mock("@/components/strategies/strategies-content", () => ({
  StrategiesContent: ({
    onToggleSelect,
  }: {
    onToggleSelect: (id: number) => void;
  }) => (
    <div data-testid="strategies-content">
      <button type="button" onClick={() => onToggleSelect(1)}>
        select strategy
      </button>
    </div>
  ),
}));

jest.mock("@/components/strategies/library-view", () => ({
  LibraryView: () => <div data-testid="library-view" />,
}));

jest.mock("@/components/strategies/bulk-action-bar", () => ({
  BulkActionBar: () => <div data-testid="bulk-action-bar" />,
}));

jest.mock("@/components/strategies/bulk-tag-dialog", () => ({
  BulkTagDialog: () => null,
}));
jest.mock("@/components/strategies/bulk-move-dialog-content", () => ({
  BulkMoveDialogContent: () => null,
}));
jest.mock("@/components/strategies/bulk-delete-dialog", () => ({
  BulkDeleteDialog: () => null,
}));
jest.mock("@/components/strategies/tag-editor-dialog", () => ({
  TagEditorDialog: () => null,
}));

const mockUseFirebaseAuth = jest.mocked(useFirebaseAuth);
const mockUseFolders = jest.mocked(useFolders);
const mockUseUser = jest.mocked(useUser);
const mockUseStrategyLibrary = jest.mocked(useStrategyLibrary);
const mockUseStrategyTags = jest.mocked(useStrategyTags);
const mockUseDuplicateStrategy = jest.mocked(useDuplicateStrategy);
const mockUseUpdateStrategy = jest.mocked(useUpdateStrategy);
const mockUseDeleteStrategy = jest.mocked(useDeleteStrategy);
const mockUseBulkUpdateStrategies = jest.mocked(useBulkUpdateStrategies);
const mockUseBulkDeleteStrategies = jest.mocked(useBulkDeleteStrategies);

const treeData: StrategyData[] = [
  {
    id: "folder-1",
    name: "Folder",
    type: "folder",
    children: [
      {
        id: "strategy-1",
        strategyId: 1,
        name: "Strategy",
        type: "strategy",
        tags: [],
        isFavorite: false,
      },
    ],
  },
];

const mutation = () => ({ mutate: jest.fn(), isPending: false });

const setup = ({
  authLoading = false,
  user = { uid: "user-1" },
  foldersLoading = false,
  foldersError = false,
}: {
  authLoading?: boolean;
  user?: { uid: string } | null;
  foldersLoading?: boolean;
  foldersError?: boolean;
} = {}) => {
  mockUseFirebaseAuth.mockReturnValue({
    user,
    loading: authLoading,
  } as never);
  mockUseFolders.mockReturnValue({
    data: treeData,
    isLoading: foldersLoading,
    isError: foldersError,
    error: foldersError ? new Error("Network down") : null,
    refetch: jest.fn(),
  } as never);
  mockUseUser.mockReturnValue({
    data: {
      isSubscribed: false,
      subscriptionPlan: null,
      subscriptionEndedAt: null,
      premiumTrialDaysLeft: null,
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
  } as never);
  mockUseStrategyLibrary.mockReturnValue({
    items: [],
    total: 0,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  } as never);
  mockUseStrategyTags.mockReturnValue({
    tags: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
  } as never);
  mockUseDuplicateStrategy.mockReturnValue(mutation() as never);
  mockUseUpdateStrategy.mockReturnValue(mutation() as never);
  mockUseDeleteStrategy.mockReturnValue(mutation() as never);
  mockUseBulkUpdateStrategies.mockReturnValue(mutation() as never);
  mockUseBulkDeleteStrategies.mockReturnValue(mutation() as never);

  return render(<MyStrategiesPage />);
};

describe("MyStrategiesPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the authentication loading state", () => {
    setup({ authLoading: true });

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("renders the auth-required state", () => {
    setup({ user: null });

    expect(screen.getByText("Authentication Required")).toBeInTheDocument();
    expect(screen.getByText("Log in")).toBeInTheDocument();
  });

  it("renders the folders view when authenticated", () => {
    setup();

    expect(screen.getByTestId("strategies-header")).toBeInTheDocument();
    expect(screen.getByTestId("library-toolbar")).toBeInTheDocument();
    expect(screen.getByTestId("strategies-content")).toBeInTheDocument();
    expect(screen.queryByTestId("library-view")).not.toBeInTheDocument();
  });

  it("switches to the library view", () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: "switch to library" }));

    expect(screen.getByTestId("current-view")).toHaveTextContent("library");
    expect(screen.getByTestId("library-view")).toBeInTheDocument();
    expect(screen.queryByTestId("strategies-content")).not.toBeInTheDocument();
  });

  it("shows bulk actions after entering selection mode and selecting", () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: "toggle selection" }));
    expect(screen.queryByTestId("bulk-action-bar")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "select strategy" }));

    expect(screen.getByTestId("bulk-action-bar")).toBeInTheDocument();
  });

  it("renders the folder load error state", () => {
    setup({ foldersError: true });

    expect(screen.getByText("Failed to load data")).toBeInTheDocument();
    expect(screen.getByText(/Network down/)).toBeInTheDocument();
  });
});
