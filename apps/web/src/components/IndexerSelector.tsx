/**
 * IndexerSelector Component
 * Modern Glassmorphism UI for selecting Prowlarr and Jackett indexers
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
import { Filter, Search, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProwlarrIndexer, JackettIndexer } from '@arr-matrix/shared';

type IndexerSource = 'prowlarr' | 'jackett';

interface UnifiedIndexer {
  id: string | number;
  name: string;
  source: IndexerSource;
  protocol: 'torrent' | 'usenet';
  enabled: boolean;
}

interface IndexerSelectorProps {
  prowlarrIndexers?: ProwlarrIndexer[];
  jackettIndexers?: JackettIndexer[];
  selectedProwlarrIds: number[];
  selectedJackettIds: string[];
  onProwlarrSelectionChange: (indexerIds: number[]) => void;
  onJackettSelectionChange: (indexerIds: string[]) => void;
  disabled?: boolean;
  isLoading?: boolean;
  error?: Error | null;
  className?: string;
}

export function IndexerSelector({
  prowlarrIndexers = [],
  jackettIndexers = [],
  selectedProwlarrIds,
  selectedJackettIds,
  onProwlarrSelectionChange,
  onJackettSelectionChange,
  disabled = false,
  isLoading = false,
  error = null,
  className,
}: IndexerSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Convert to unified format
  const unifiedIndexers = useMemo<UnifiedIndexer[]>(() => {
    const result: UnifiedIndexer[] = [];
    
    prowlarrIndexers.forEach((indexer) => {
      if (indexer.enable) {
        result.push({
          id: indexer.id,
          name: indexer.name,
          source: 'prowlarr',
          protocol: indexer.protocol,
          enabled: indexer.enable,
        });
      }
    });

    jackettIndexers.forEach((indexer) => {
      if (indexer.configured) {
        result.push({
          id: indexer.id,
          name: indexer.name,
          source: 'jackett',
          protocol: 'torrent',
          enabled: indexer.configured,
        });
      }
    });

    return result;
  }, [prowlarrIndexers, jackettIndexers]);

  // Group indexers by source and protocol
  const groupedIndexers = useMemo(() => {
    const prowlarrTorrent: UnifiedIndexer[] = [];
    const prowlarrUsenet: UnifiedIndexer[] = [];
    const jackettTorrent: UnifiedIndexer[] = [];

    unifiedIndexers.forEach((indexer) => {
      if (indexer.source === 'prowlarr') {
        if (indexer.protocol === 'torrent') {
          prowlarrTorrent.push(indexer);
        } else {
          prowlarrUsenet.push(indexer);
        }
      } else {
        jackettTorrent.push(indexer);
      }
    });

    return {
      prowlarrTorrent: prowlarrTorrent.sort((a, b) => a.name.localeCompare(b.name)),
      prowlarrUsenet: prowlarrUsenet.sort((a, b) => a.name.localeCompare(b.name)),
      jackettTorrent: jackettTorrent.sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [unifiedIndexers]);

  // Filter by search
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return groupedIndexers;
    const query = searchQuery.toLowerCase();
    
    return {
      prowlarrTorrent: groupedIndexers.prowlarrTorrent.filter((idx) =>
        idx.name.toLowerCase().includes(query)
      ),
      prowlarrUsenet: groupedIndexers.prowlarrUsenet.filter((idx) =>
        idx.name.toLowerCase().includes(query)
      ),
      jackettTorrent: groupedIndexers.jackettTorrent.filter((idx) =>
        idx.name.toLowerCase().includes(query)
      ),
    };
  }, [groupedIndexers, searchQuery]);

  // Selection state
  const selectedProwlarrSet = new Set(selectedProwlarrIds);
  const selectedJackettSet = new Set(selectedJackettIds);
  const allProwlarrTorrentSelected = selectedProwlarrIds.includes(-2);
  const allProwlarrUsenetSelected = selectedProwlarrIds.includes(-1);

  // Count selections
  const selectionCount = useMemo(() => {
    let count = 0;
    if (allProwlarrTorrentSelected) count += groupedIndexers.prowlarrTorrent.length;
    if (allProwlarrUsenetSelected) count += groupedIndexers.prowlarrUsenet.length;
    count += selectedProwlarrSet.size - (selectedProwlarrIds.includes(-1) ? 1 : 0) - (selectedProwlarrIds.includes(-2) ? 1 : 0);
    count += selectedJackettSet.size;
    return count;
  }, [allProwlarrTorrentSelected, allProwlarrUsenetSelected, selectedProwlarrSet, selectedJackettSet, groupedIndexers, selectedProwlarrIds]);

  const totalIndexers = unifiedIndexers.length;

  const handleProwlarrCategoryToggle = (category: 'torrent' | 'usenet') => {
    const categoryId = category === 'torrent' ? -2 : -1;
    const isCurrentlySelected = category === 'torrent' ? allProwlarrTorrentSelected : allProwlarrUsenetSelected;
    const protocolIndexers = category === 'torrent' ? groupedIndexers.prowlarrTorrent : groupedIndexers.prowlarrUsenet;

    let newIds = [...selectedProwlarrIds];

    if (isCurrentlySelected) {
      newIds = newIds.filter((id) => id !== categoryId);
    } else {
      newIds = newIds.filter((id) => {
        if (id === categoryId) return false;
        return !protocolIndexers.some((idx) => idx.id === id);
      });
      newIds.push(categoryId);
    }

    onProwlarrSelectionChange(newIds);
  };

  const handleProwlarrIndexerToggle = (indexerId: number, category: 'torrent' | 'usenet') => {
    let newIds = [...selectedProwlarrIds];
    const categoryId = category === 'torrent' ? -2 : -1;

    if (selectedProwlarrSet.has(indexerId)) {
      newIds = newIds.filter((id) => id !== indexerId);
    } else {
      newIds = newIds.filter((id) => id !== categoryId);
      newIds.push(indexerId);
    }

    onProwlarrSelectionChange(newIds);
  };

  const handleJackettIndexerToggle = (indexerId: string) => {
    let newIds = [...selectedJackettIds];

    if (selectedJackettSet.has(indexerId)) {
      newIds = newIds.filter((id) => id !== indexerId);
    } else {
      newIds.push(indexerId);
    }

    onJackettSelectionChange(newIds);
  };

  const handleClearAll = () => {
    onProwlarrSelectionChange([]);
    onJackettSelectionChange([]);
  };

  const getButtonLabel = () => {
    if (isLoading) return 'Loading...';
    if (error) return 'Error';
    if (selectionCount === 0) return 'All Indexers';
    return `${selectionCount} selected`;
  };

  const hasResults = filtered.prowlarrTorrent.length > 0 || 
                     filtered.prowlarrUsenet.length > 0 || 
                     filtered.jackettTorrent.length > 0;

  // Glassmorphism styles for sections
  const prowlarrGlassStyle = cn(
    "relative overflow-hidden rounded-lg p-3 mb-2",
    "bg-gradient-to-br from-orange-500/5 via-orange-400/10 to-amber-500/5",
    "backdrop-blur-sm border border-orange-500/20",
    "shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]",
    "before:absolute before:inset-0 before:bg-gradient-to-br before:from-orange-400/10 before:to-transparent before:opacity-50"
  );

  const jackettGlassStyle = cn(
    "relative overflow-hidden rounded-lg p-3 mb-2",
    "bg-gradient-to-br from-slate-500/5 via-gray-400/10 to-zinc-500/5",
    "backdrop-blur-sm border border-slate-500/20",
    "shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]",
    "before:absolute before:inset-0 before:bg-gradient-to-br before:from-slate-400/10 before:to-transparent before:opacity-50"
  );

  const indexerItemStyle = (isSelected: boolean, source: IndexerSource) => cn(
    "flex items-center gap-2 px-2.5 py-2 rounded-md cursor-pointer text-sm transition-all duration-200",
    "hover:backdrop-blur-md",
    source === 'prowlarr' && [
      "hover:bg-orange-500/10 hover:shadow-[0_0_15px_rgba(249,115,22,0.15)]",
      isSelected && "bg-orange-500/15 shadow-[0_0_20px_rgba(249,115,22,0.2)] border border-orange-500/30"
    ],
    source === 'jackett' && [
      "hover:bg-slate-500/10 hover:shadow-[0_0_15px_rgba(100,116,139,0.15)]",
      isSelected && "bg-slate-500/15 shadow-[0_0_20px_rgba(100,116,139,0.2)] border border-slate-500/30"
    ]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            'h-10 gap-2 border-0 transition-all duration-200',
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
      <PopoverContent 
        className={cn(
          "w-80 p-0 overflow-hidden",
          "bg-background/80 backdrop-blur-xl",
          "border border-border/50",
          "shadow-2xl shadow-black/20"
        )} 
        align="start"
      >
        {error ? (
          <div className="p-4 text-center text-sm text-destructive">
            Failed to load indexers
          </div>
        ) : totalIndexers === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No indexers configured
          </div>
        ) : (
          <>
            {/* Header with search */}
            <div className="p-3 border-b border-border/50 bg-muted/30">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search indexers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-sm bg-background/50 border-border/50 focus:border-primary/50"
                />
              </div>
            </div>

            {/* Indexer list */}
            <div className="max-h-[350px] overflow-y-auto p-2 space-y-2">
              {/* Prowlarr Torrent Section */}
              {filtered.prowlarrTorrent.length > 0 && (
                <div className={prowlarrGlassStyle}>
                  <label className="relative z-10 flex items-center gap-2 cursor-pointer mb-2">
                    <Checkbox
                      checked={allProwlarrTorrentSelected}
                      onCheckedChange={() => handleProwlarrCategoryToggle('torrent')}
                      className="border-orange-500/50 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                    />
                    <span className="text-sm font-semibold bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">
                      Prowlarr Torrent
                    </span>
                    <span className="ml-auto text-xs text-orange-500/70 font-medium px-2 py-0.5 rounded-full bg-orange-500/10">
                      {groupedIndexers.prowlarrTorrent.length}
                    </span>
                  </label>
                  <div className="relative z-10 space-y-1">
                    {filtered.prowlarrTorrent.map((indexer) => (
                      <label
                        key={`prowlarr-${indexer.id}`}
                        className={indexerItemStyle(
                          allProwlarrTorrentSelected || selectedProwlarrSet.has(indexer.id as number),
                          'prowlarr'
                        )}
                      >
                        <Checkbox
                          checked={allProwlarrTorrentSelected || selectedProwlarrSet.has(indexer.id as number)}
                          onCheckedChange={() => handleProwlarrIndexerToggle(indexer.id as number, 'torrent')}
                          disabled={allProwlarrTorrentSelected}
                          className="border-orange-500/40 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                        />
                        <span className="flex-1 truncate">{indexer.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Prowlarr Usenet Section */}
              {filtered.prowlarrUsenet.length > 0 && (
                <div className={prowlarrGlassStyle}>
                  <label className="relative z-10 flex items-center gap-2 cursor-pointer mb-2">
                    <Checkbox
                      checked={allProwlarrUsenetSelected}
                      onCheckedChange={() => handleProwlarrCategoryToggle('usenet')}
                      className="border-orange-500/50 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                    />
                    <span className="text-sm font-semibold bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">
                      Prowlarr Usenet
                    </span>
                    <span className="ml-auto text-xs text-orange-500/70 font-medium px-2 py-0.5 rounded-full bg-orange-500/10">
                      {groupedIndexers.prowlarrUsenet.length}
                    </span>
                  </label>
                  <div className="relative z-10 space-y-1">
                    {filtered.prowlarrUsenet.map((indexer) => (
                      <label
                        key={`prowlarr-${indexer.id}`}
                        className={indexerItemStyle(
                          allProwlarrUsenetSelected || selectedProwlarrSet.has(indexer.id as number),
                          'prowlarr'
                        )}
                      >
                        <Checkbox
                          checked={allProwlarrUsenetSelected || selectedProwlarrSet.has(indexer.id as number)}
                          onCheckedChange={() => handleProwlarrIndexerToggle(indexer.id as number, 'usenet')}
                          disabled={allProwlarrUsenetSelected}
                          className="border-orange-500/40 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                        />
                        <span className="flex-1 truncate">{indexer.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Jackett Torrent Section */}
              {filtered.jackettTorrent.length > 0 && (
                <div className={jackettGlassStyle}>
                  <div className="relative z-10 flex items-center gap-2 mb-2">
                    <span className="text-sm font-semibold bg-gradient-to-r from-slate-400 to-zinc-500 bg-clip-text text-transparent">
                      Jackett Torrent
                    </span>
                    <span className="ml-auto text-xs text-slate-500/70 font-medium px-2 py-0.5 rounded-full bg-slate-500/10">
                      {groupedIndexers.jackettTorrent.length}
                    </span>
                  </div>
                  <div className="relative z-10 space-y-1">
                    {filtered.jackettTorrent.map((indexer) => (
                      <label
                        key={`jackett-${indexer.id}`}
                        className={indexerItemStyle(
                          selectedJackettSet.has(indexer.id as string),
                          'jackett'
                        )}
                      >
                        <Checkbox
                          checked={selectedJackettSet.has(indexer.id as string)}
                          onCheckedChange={() => handleJackettIndexerToggle(indexer.id as string)}
                          className="border-slate-500/40 data-[state=checked]:bg-slate-500 data-[state=checked]:border-slate-500"
                        />
                        <span className="flex-1 truncate">{indexer.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* No results */}
              {!hasResults && searchQuery && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No indexers found
                </div>
              )}
            </div>

            {/* Footer */}
            {selectionCount > 0 && (
              <div className="p-2 border-t border-border/50 bg-muted/20">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-8 text-xs hover:bg-destructive/10 hover:text-destructive transition-colors"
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
