import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Banner, ViewMode } from '../../types/banner';
import { BannerCard } from './BannerCard';
import { BannerRow } from './BannerRow';
import { BannerContextMenu } from './BannerContextMenu';
import { FilterBar } from './FilterBar';
import { EmptyState } from './EmptyState';
import { ListToolbar, ListPaginationBottom, listPageClass, LIST_GRID_CLASS, LIST_STACK_CLASS, useListPageSize, LIST_SKELETON_GRID_COUNT, LIST_SKELETON_ROW_COUNT } from './ui/ListToolbar';
import { PresenceUser } from '../../hooks/usePresence';

import { Skeleton } from './ui/skeleton';

interface MainContentProps {
  banners: Banner[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  verticalFilter: string[];
  onVerticalFilterChange: (filter: string[]) => void;
  ratioFilter: string[];
  onRatioFilterChange: (filter: string[]) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  selectedBannerId: string | null;
  selectedBannerIds?: Set<string>;
  onSelectBanner: (id: string, shiftKey: boolean) => void;
  isSidebarCollapsed?: boolean;
  isLoading?: boolean;
  searchQuery?: string;
  highlightId?: string | null;
  onHighlightHandled?: () => void;
  presenceMap?: Record<string, PresenceUser[]>;
  availableRatios: string[];
  availableVerticals: string[];
  templateFilter?: string[];
  onTemplateFilterChange?: (filter: string[]) => void;
  templateOptions?: string[];
  categoryFilter?: string[];
  onCategoryFilterChange?: (filter: string[]) => void;
  categoryOptions?: string[];
  onEditBanner?: (banner: Banner) => void;
  onRenameBanner?: (banner: Banner) => void;
  onResizeBanner?: (banner: Banner) => void;
  onDuplicateBanner?: (banner: Banner) => void;
  onDownloadBanner?: (banner: Banner, scaleFactor: number) => void;
  onDeleteBanner?: (banner: Banner) => void;
  onBulkDelete?: (banners: Banner[]) => void;
  onBulkDuplicate?: (banners: Banner[]) => void;
  onBulkDownload?: (banners: Banner[]) => void;
  onBulkMoveToDrafts?: (banners: Banner[]) => void;
  onBulkPublish?: (banners: Banner[]) => void;
  onClearSelection?: () => void;
  /** Rendered inside the sticky toolbar above the filter row (e.g. Drafts category tabs) */
  headerSlot?: React.ReactNode;
  showCategoryBadge?: boolean;
}

export function MainContent({
  banners,
  viewMode,
  onViewModeChange,
  verticalFilter,
  onVerticalFilterChange,
  ratioFilter,
  onRatioFilterChange,
  sortBy,
  onSortChange,
  selectedBannerId,
  selectedBannerIds,
  onSelectBanner,
  isSidebarCollapsed = false,
  isLoading = false,
  searchQuery = '',
  highlightId,
  onHighlightHandled,
  presenceMap,
  availableRatios,
  availableVerticals,
  templateFilter,
  onTemplateFilterChange,
  templateOptions,
  categoryFilter,
  onCategoryFilterChange,
  categoryOptions,
  onEditBanner,
  onResizeBanner,
  onDuplicateBanner,
  onRenameBanner,
  onDownloadBanner,
  onDeleteBanner,
  onBulkDelete,
  onBulkDuplicate,
  onBulkDownload,
  onBulkMoveToDrafts,
  onBulkPublish,
  onClearSelection,
  headerSlot,
  showCategoryBadge = false,
}: MainContentProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useListPageSize();
  const lastHighlightedIdRef = useRef<string | null>(null);
  const highlightTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      highlightTimersRef.current.forEach(window.clearTimeout);
    };
  }, []);

  // Reset page when banners change (due to filtering)
  useEffect(() => {
    if (!highlightId) {
        setCurrentPage(1);
    }
  }, [banners, highlightId]);

  // Handle Highlight
  useEffect(() => {
      if (!highlightId) {
          lastHighlightedIdRef.current = null;
          return;
      }
      if (banners.length === 0 || lastHighlightedIdRef.current === highlightId) return;

      const index = banners.findIndex(b => b.id === highlightId);
      if (index === -1) return;

      lastHighlightedIdRef.current = highlightId;
      const page = Math.floor(index / itemsPerPage) + 1;
      setCurrentPage(page);
      onSelectBanner(highlightId, false);

      highlightTimersRef.current.forEach(window.clearTimeout);
      highlightTimersRef.current = [];

      const scrollTimer = window.setTimeout(() => {
          const element = document.getElementById(`banner-card-${highlightId}`);
          if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
              element.style.transition = 'box-shadow 0.5s';
              element.style.boxShadow = '0 0 0 4px rgba(0, 123, 255, 0.5)';
              const clearTimer = window.setTimeout(() => {
                  element.style.boxShadow = '';
                  onHighlightHandled?.();
              }, 2000);
              highlightTimersRef.current.push(clearTimer);
          } else {
              onHighlightHandled?.();
          }
      }, 300);
      highlightTimersRef.current.push(scrollTimer);
  }, [highlightId, banners]);

  const totalItems = banners.length;
  
  const currentBanners = banners.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const hasContextActions = onEditBanner || onResizeBanner || onDuplicateBanner || onDownloadBanner || onDeleteBanner;

  const isMultiSelect = selectedBannerIds && selectedBannerIds.size >= 2;
  const bulkBanners = useMemo(
    () => (isMultiSelect ? banners.filter(b => selectedBannerIds!.has(b.id)) : []),
    [banners, selectedBannerIds, isMultiSelect],
  );

  const isBannerSelected = (id: string) => {
    if (selectedBannerIds && selectedBannerIds.size > 0) {
      return selectedBannerIds.has(id);
    }
    return selectedBannerId === id;
  };

  return (
    <div className={`${listPageClass(!!selectedBannerId || (selectedBannerIds?.size ?? 0) > 0)} max-w-full`}
      onClick={(e) => {
        // Click on empty background (not a card, button, input or menu) unselects
        if ((e.target as HTMLElement).closest('button, input, a, select, textarea, [role="menu"], [role="menuitem"], [role="dialog"]')) return;
        onClearSelection?.();
      }}
    >
      <ListToolbar
        top={headerSlot}
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
        pagination={isLoading ? null : { currentPage, totalItems, itemsPerPage, onPageChange: setCurrentPage, onItemsPerPageChange: setItemsPerPage }}
      >
      <FilterBar
        verticalFilter={verticalFilter}
        onVerticalFilterChange={onVerticalFilterChange}
        ratioFilter={ratioFilter}
        onRatioFilterChange={onRatioFilterChange}
        sortBy={sortBy}
        onSortChange={onSortChange}
        availableRatios={availableRatios}
        availableVerticals={availableVerticals}
        templateFilter={templateFilter}
        onTemplateFilterChange={onTemplateFilterChange}
        templateOptions={templateOptions}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={onCategoryFilterChange}
        categoryOptions={categoryOptions}
      />
      </ListToolbar>

      {isLoading ? (
        viewMode === 'grid' ? (
          <div className={`${LIST_GRID_CLASS} items-start auto-rows-min`}>
            {Array.from({ length: LIST_SKELETON_GRID_COUNT }).map((_, i) => (
               <div key={i} className="bg-white flex flex-col gap-[12px] p-[16px] rounded-[12px] shadow-[0px_2px_8px_0px_rgba(48,49,53,0.16)] w-full h-full">
                   <Skeleton className="w-full h-[180px] rounded-[12px]" />
                   <div className="flex items-center justify-between gap-2 mt-auto">
                       <Skeleton className="h-[24px] w-3/4 rounded-[4px]" />
                       <Skeleton className="h-[20px] w-[40px] rounded-full" />
                   </div>
               </div>
            ))}
          </div>
        ) : (
          <div className={LIST_STACK_CLASS}>
            {Array.from({ length: LIST_SKELETON_ROW_COUNT }).map((_, i) => (
                <div key={i} className="flex items-center gap-[20px] p-[16px] bg-white rounded-[12px] shadow-sm border border-[#e9ebef]">
                    <Skeleton className="h-[60px] w-[120px] rounded-[8px]" />
                    <div className="flex-1 space-y-2">
                         <Skeleton className="h-[16px] w-1/3" />
                         <Skeleton className="h-[14px] w-1/4" />
                    </div>
                </div>
            ))}
          </div>
        )
      ) : banners.length === 0 ? (
        <EmptyState type={searchQuery ? 'search' : 'empty'} />
      ) : viewMode === 'grid' ? (
        <div className={`${LIST_GRID_CLASS} items-start auto-rows-min`}>
          {currentBanners.map((banner) => {
            const selected = isBannerSelected(banner.id);
            const isInMultiSelection = isMultiSelect && selectedBannerIds!.has(banner.id);
            return hasContextActions ? (
              <BannerContextMenu
                key={banner.id}
                banner={banner}
                bulkBanners={isInMultiSelection ? bulkBanners : undefined}
                onEdit={onEditBanner}
                onRename={onRenameBanner}
                onResize={onResizeBanner}
                onDuplicate={onDuplicateBanner}
                onDownload={onDownloadBanner}
                onDelete={onDeleteBanner}
                onBulkDelete={onBulkDelete}
                onBulkDuplicate={onBulkDuplicate}
                onBulkDownload={onBulkDownload}
                onBulkMoveToDrafts={onBulkMoveToDrafts}
                onBulkPublish={onBulkPublish}
                onClearSelection={onClearSelection}
              >
                <div className="h-full w-full">
                  <BannerCard
                    banner={banner}
                    isSelected={selected}
                    onClick={(e) => onSelectBanner(banner.id, e.shiftKey)}
                    activeEditors={presenceMap?.[banner.id] || []}
                    showCategoryBadge={showCategoryBadge}
                  />
                </div>
              </BannerContextMenu>
            ) : (
              <BannerCard
                key={banner.id}
                banner={banner}
                isSelected={selected}
                onClick={(e) => onSelectBanner(banner.id, e.shiftKey)}
                activeEditors={presenceMap?.[banner.id] || []}
                    showCategoryBadge={showCategoryBadge}
              />
            );
          })}
        </div>
      ) : (
        <div className={LIST_STACK_CLASS}>
          {currentBanners.map((banner, index) => {
            const selected = isBannerSelected(banner.id);
            const isInMultiSelection = isMultiSelect && selectedBannerIds!.has(banner.id);
            return hasContextActions ? (
              <BannerContextMenu
                key={banner.id}
                banner={banner}
                bulkBanners={isInMultiSelection ? bulkBanners : undefined}
                onEdit={onEditBanner}
                onRename={onRenameBanner}
                onResize={onResizeBanner}
                onDuplicate={onDuplicateBanner}
                onDownload={onDownloadBanner}
                onDelete={onDeleteBanner}
                onBulkDelete={onBulkDelete}
                onBulkDuplicate={onBulkDuplicate}
                onBulkDownload={onBulkDownload}
                onBulkMoveToDrafts={onBulkMoveToDrafts}
                onBulkPublish={onBulkPublish}
                onClearSelection={onClearSelection}
              >
                <div className="w-full">
                  <BannerRow
                    banner={banner}
                    index={(currentPage - 1) * itemsPerPage + index}
                    isSelected={selected}
                    onClick={(e) => onSelectBanner(banner.id, e.shiftKey)}
                    showCategoryBadge={showCategoryBadge}
                  />
                </div>
              </BannerContextMenu>
            ) : (
              <BannerRow
                key={banner.id}
                banner={banner}
                index={(currentPage - 1) * itemsPerPage + index}
                isSelected={selected}
                onClick={(e) => onSelectBanner(banner.id, e.shiftKey)}
                showCategoryBadge={showCategoryBadge}
              />
            );
          })}
        </div>
      )}

      {!isLoading && <ListPaginationBottom pagination={{ currentPage, totalItems, itemsPerPage, onPageChange: setCurrentPage, onItemsPerPageChange: setItemsPerPage }} />}

    </div>
  );
}