/**
 * IndexerSelector Component
 * Compact popover-based UI for selecting Prowlarr indexers
 */

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Filter, Search, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProwlarrIndexer } from '@arr-matrix/shared';

interface IndexerSelectorProps {
  indexers: ProwlarrIndexer[];
  selectedIndexerIds: number[];
  onSelectionChange: (indexerIds: number[]) => void;
  disabled?: boolean;
  isLoading?: boolean;
  error?: Error | null;
  className?: string;
}

export function IndexerSelector({
  indexers,
  selectedIndexerIds,
  onSelectionChange,
  disabled = false,
  isLoading = false,
  error = null,
  className,
}: IndexerSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Group indexers by protocol
  const { torrentIndexers, usenetIndexers } = useMemo(() => {
    const torrent: ProwlarrIndexer[] = [];
    const usenet: ProwlarrIndexer[] = [];

    indexers.forEach((indexer) => {
      if (indexer.enable) {
        if (indexer.protocol === 'torrent') {
          torrent.push(indexer);
        } else if (indexer.protocol === 'usenet') {
          usenet.push(indexer);
        }
      }
    });

    return {
      torrentIndexers: torrent.sort((a, b) => a.name.localeCompare(b.name)),
      usenetIndexers: usenet.sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [indexers]);

  // Filter indexers by search
  const filteredTorrentIndexers = useMemo(() => {
    if (!searchQuery.trim()) return torrentIndexers;
    const query = searchQuery.toLowerCase();
    return torrentIndexers.filter((idx) =>
      idx.name.toLowerCase().includes(query)
    );
  }, [torrentIndexers, searchQuery]);

  const filteredUsenetIndexers = useMemo(() => {
    if (!searchQuery.trim()) return usenetIndexers;
    const query = searchQuery.toLowerCase();
    return usenetIndexers.filter((idx) =>
      idx.name.toLowerCase().includes(query)
    );
  }, [usenetIndexers, searchQuery]);

  // Selection state
  const allTorrentSelected = selectedIndexerIds.includes(-2);
  const allUsenetSelected = selectedIndexerIds.includes(-1);
  const selectedIndividualIds = new Set(
    selectedIndexerIds.filter((id) => id !== -1 && id !== -2)
  );

  // Count selections
  const selectionCount = useMemo(() => {
    let count = 0;
    if (allTorrentSelected) count += torrentIndexers.length;
    if (allUsenetSelected) count += usenetIndexers.length;
    count += selectedIndividualIds.size;
    return count;
  }, [allTorrentSelected, allUsenetSelected, selectedIndividualIds, torrentIndexers, usenetIndexers]);

  const totalIndexers = torrentIndexers.length + usenetIndexers.length;

  const handleCategoryToggle = (category: 'torrent' | 'usenet') => {
    const categoryId = category === 'torrent' ? -2 : -1;
    const isCurrentlySelected = category === 'torrent' ? allTorrentSelected : allUsenetSelected;
    const protocolIndexers = category === 'torrent' ? torrentIndexers : usenetIndexers;

    let newIds = [...selectedIndexerIds];

    if (isCurrentlySelected) {
      // Deselect category
      newIds = newIds.filter((id) => id !== categoryId);
    } else {
      // Select category and remove individual indexers of this protocol
      newIds = newIds.filter((id) => {
        if (id === categoryId) return false;
        return !protocolIndexers.some((idx) => idx.id === id);
      });
      newIds.push(categoryId);
    }

    onSelectionChange(newIds);
  };

  const handleIndexerToggle = (indexerId: number, protocol: 'torrent' | 'usenet') => {
    let newIds = [...selectedIndexerIds];
    const categoryId = protocol === 'torrent' ? -2 : -1;

    if (selectedIndividualIds.has(indexerId)) {
      // Deselect indexer
      newIds = newIds.filter((id) => id !== indexerId);
    } else {
      // Select indexer and deselect category if needed
      newIds = newIds.filter((id) => id !== categoryId);
      newIds.push(indexerId);
    }

    onSelectionChange(newIds);
  };

  const handleClearAll = () => {
    onSelectionChange([]);
  };

  const getButtonLabel = () => {
    if (isLoading) return 'Loading...';
    if (error) return 'Error';
    if (selectionCount === 0) return 'All Indexers';
    if (allTorrentSelected && allUsenetSelected) return 'All Indexers';
    if (allTorrentSelected && !allUsenetSelected && selectedIndividualIds.size === 0) return 'All Torrent';
    if (allUsenetSelected && !allTorrentSelected && selectedIndividualIds.size === 0) return 'All Usenet';
    return `${selectionCount} selected`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            'h-10 gap-2 border-0',
            selectionCount > 0 && 'text-primary bg-primary/10',
            className
          )}
          disabled={disabled || isLoading}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Filter className="h-4 w-4" />
          )}
          <span>{getButtonLabel()}</span>
          {selectionCount > 0 && selectionCount < totalIndexers && (
            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
              {selectionCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        {error ? (
          <div className="p-4 text-center text-sm text-destructive">
            Failed to load indexers
          </div>
        ) : totalIndexers === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No indexers configured in Prowlarr
          </div>
        ) : (
          <>
            {/* Header with search */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search indexers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-sm"
                />
              </div>
            </div>

            {/* Indexer list */}
            <div className="max-h-[300px] overflow-y-auto">
              {/* Torrent Section */}
              {filteredTorrentIndexers.length > 0 && (
                <div className="p-2">
                  <label className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer">
                    <Checkbox
                      checked={allTorrentSelected}
                      onCheckedChange={() => handleCategoryToggle('torrent')}
                    />
                    <span className="text-sm font-medium flex-1">Torrent</span>
                    <Badge variant="outline" className="text-xs">
                      {torrentIndexers.length}
                    </Badge>
                  </label>
                  <div className="ml-4 mt-1 space-y-0.5">
                    {filteredTorrentIndexers.map((indexer) => (
                      <label
                        key={indexer.id}
                        className={cn(
                          'flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer text-sm',
                          selectedIndividualIds.has(indexer.id) && 'bg-muted'
                        )}
                      >
                        <Checkbox
                          checked={allTorrentSelected || selectedIndividualIds.has(indexer.id)}
                          onCheckedChange={() => handleIndexerToggle(indexer.id, 'torrent')}
                          disabled={allTorrentSelected}
                        />
                        <span className="flex-1 truncate">{indexer.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Separator */}
              {filteredTorrentIndexers.length > 0 && filteredUsenetIndexers.length > 0 && (
                <Separator />
              )}

              {/* Usenet Section */}
              {filteredUsenetIndexers.length > 0 && (
                <div className="p-2">
                  <label className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer">
                    <Checkbox
                      checked={allUsenetSelected}
                      onCheckedChange={() => handleCategoryToggle('usenet')}
                    />
                    <span className="text-sm font-medium flex-1">Usenet</span>
                    <Badge variant="outline" className="text-xs">
                      {usenetIndexers.length}
                    </Badge>
                  </label>
                  <div className="ml-4 mt-1 space-y-0.5">
                    {filteredUsenetIndexers.map((indexer) => (
                      <label
                        key={indexer.id}
                        className={cn(
                          'flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted cursor-pointer text-sm',
                          selectedIndividualIds.has(indexer.id) && 'bg-muted'
                        )}
                      >
                        <Checkbox
                          checked={allUsenetSelected || selectedIndividualIds.has(indexer.id)}
                          onCheckedChange={() => handleIndexerToggle(indexer.id, 'usenet')}
                          disabled={allUsenetSelected}
                        />
                        <span className="flex-1 truncate">{indexer.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* No results */}
              {filteredTorrentIndexers.length === 0 && filteredUsenetIndexers.length === 0 && searchQuery && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No indexers found
                </div>
              )}
            </div>

            {/* Footer */}
            {selectionCount > 0 && (
              <div className="p-2 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-8 text-xs"
                  onClick={handleClearAll}
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear selection
                </Button>
              </div>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
