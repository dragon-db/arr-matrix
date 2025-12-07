import { useState, useMemo } from 'react';
import { useSearch, useDownload, useConfig, useProwlarrIndexers } from '@/api/hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/useToast';
import { formatBytes, formatAge } from '@/lib/utils';
import {
  Search,
  Download,
  Loader2,
  ExternalLink,
  AlertTriangle,
  ArrowUpDown,
  Settings,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NormalizedSearchResult } from '@arr-matrix/shared';
import { IndexerSelector } from '@/components/IndexerSelector';

type SortField = 'title' | 'size' | 'seeders' | 'age';
type SortDirection = 'asc' | 'desc';

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [source, setSource] = useState<'all' | 'prowlarr' | 'jackett'>('all');
  const [sortField, setSortField] = useState<SortField>('seeders');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filterIndexer, setFilterIndexer] = useState<string>('all');
  const [selectedIndexerIds, setSelectedIndexerIds] = useState<number[]>([]);

  const { toast } = useToast();
  const { data: configData, isLoading: configLoading } = useConfig();
  
  // Check which search services are configured
  const prowlarrConfigured = configData?.data?.services?.find(s => s.name === 'Prowlarr')?.isConfigured ?? false;
  const jackettConfigured = configData?.data?.services?.find(s => s.name === 'Jackett')?.isConfigured ?? false;
  const anySearchConfigured = prowlarrConfigured || jackettConfigured;
  
  const {
    data: indexersData,
    isLoading: indexersLoading,
    error: indexersError,
  } = useProwlarrIndexers(prowlarrConfigured);
  const prowlarrIndexers = indexersData?.data ?? [];
  const { data, isLoading, isFetching, error } = useSearch(
    searchQuery,
    source,
    searchQuery.length > 0,
    // Only pass indexerIds if Prowlarr is selected and we have selections
    source === 'prowlarr' || source === 'all' ? selectedIndexerIds : undefined
  );
  const downloadMutation = useDownload();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchQuery(query.trim());
    }
  };

  const handleDownload = async (result: NormalizedSearchResult) => {
    try {
      await downloadMutation.mutateAsync({
        source: result.source,
        guid: result.id,
        indexerId: result.indexerId,
        title: result.title,
      });
      toast({
        title: 'Download started',
        description: `${result.title} has been sent to the download client`,
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Download failed',
        description: 'Failed to send release to download client',
      });
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Get unique indexers for filtering
  const indexers = useMemo(() => {
    const results = data?.results ?? [];
    const unique = [...new Set(results.map((r) => r.indexerName))];
    return unique.sort();
  }, [data?.results]);

  // Sort and filter results
  const sortedResults = useMemo(() => {
    let results = data?.results ?? [];

    // Filter by indexer
    if (filterIndexer !== 'all') {
      results = results.filter((r) => r.indexerName === filterIndexer);
    }

    // Sort
    return [...results].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'size':
          comparison = a.size - b.size;
          break;
        case 'seeders':
          comparison = (a.seeders ?? 0) - (b.seeders ?? 0);
          break;
        case 'age':
          comparison = a.ageHours - b.ageHours;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [data?.results, sortField, sortDirection, filterIndexer]);

  // Show configuration warning if no search services configured
  if (!configLoading && !anySearchConfigured) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Search</h1>
          <p className="text-muted-foreground">
            Search for releases across Prowlarr and Jackett indexers
          </p>
        </div>

        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertTriangle className="h-16 w-16 text-yellow-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Search Services Configured</h2>
            <p className="text-muted-foreground max-w-md mb-6">
              To use the search feature, you need to configure at least one of:
              <br />
              <strong>Prowlarr</strong> or <strong>Jackett</strong>
            </p>
            <div className="space-y-2 text-sm text-muted-foreground mb-6">
              <p>Set the following environment variables:</p>
              <code className="block bg-muted px-4 py-2 rounded mt-2">
                PROWLARR_URL=http://your-prowlarr:9696
                <br />
                PROWLARR_API_KEY=your_api_key
              </code>
              <p className="mt-2">or</p>
              <code className="block bg-muted px-4 py-2 rounded mt-2">
                JACKETT_URL=http://your-jackett:9117
                <br />
                JACKETT_API_KEY=your_api_key
              </code>
            </div>
            <Button asChild variant="outline">
              <Link to="/settings">
                <Settings className="h-4 w-4 mr-2" />
                View Settings
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          Search for releases across Prowlarr and Jackett indexers
        </p>
      </div>

      {/* Configuration Status */}
      <div className="flex gap-2 text-sm">
        <Badge variant={prowlarrConfigured ? 'success' : 'secondary'}>
          Prowlarr: {prowlarrConfigured ? 'Ready' : 'Not Set'}
        </Badge>
        <Badge variant={jackettConfigured ? 'success' : 'secondary'}>
          Jackett: {jackettConfigured ? 'Ready' : 'Not Set'}
        </Badge>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSearch}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-lg border bg-card p-2"
      >
        <div className="flex-1 w-full sm:w-auto min-w-0">
          <Input
            placeholder="Search for movies, shows, or releases..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-2 h-10"
          />
        </div>
        
        <div className="hidden sm:block h-6 w-px bg-border mx-1" />

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <Select value={source} onValueChange={(v) => setSource(v as typeof source)}>
            <SelectTrigger className="w-full sm:w-[130px] border-0 shadow-none focus:ring-0 h-10 hover:bg-accent hover:text-accent-foreground transition-colors flex-shrink-0 bg-muted/50 sm:bg-transparent">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {prowlarrConfigured && <SelectItem value="prowlarr">Prowlarr</SelectItem>}
              {jackettConfigured && <SelectItem value="jackett">Jackett</SelectItem>}
            </SelectContent>
          </Select>

          {(source === 'prowlarr' || source === 'all') && prowlarrConfigured && (
            <div className="flex items-center justify-center sm:justify-start bg-muted/50 sm:bg-transparent rounded-md">
              <IndexerSelector
                className="w-full sm:w-auto"
                indexers={prowlarrIndexers}
                selectedIndexerIds={selectedIndexerIds}
                onSelectionChange={setSelectedIndexerIds}
                disabled={isLoading}
                isLoading={indexersLoading}
                error={indexersError}
              />
            </div>
          )}
          
          <Button type="submit" disabled={isLoading || !query.trim()} className="col-span-2 sm:col-span-1 h-10 px-6 w-full sm:w-auto sm:ml-1">
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4 mr-2" />
            )}
            Search
          </Button>
        </div>
      </form>

      {/* Error State */}
      {error && (
        <Card className="border-red-500/50 bg-red-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="font-medium">Search failed</p>
                <p className="text-sm text-muted-foreground">
                  {error instanceof Error ? error.message : 'An error occurred while searching'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Partial Error State (when one service fails but we still have results) */}
      {data?.errors && Object.keys(data.errors).length > 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">Some services had errors</p>
                {data.errors.prowlarr && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">Prowlarr:</span> {data.errors.prowlarr}
                  </p>
                )}
                {data.errors.jackett && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">Jackett:</span> {data.errors.jackett}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {searchQuery && !error && (
        <>
          {/* Filter Controls */}
          {sortedResults.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card/50 px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Filter by indexer:</span>
                <Select value={filterIndexer} onValueChange={setFilterIndexer}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All Indexers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Indexers</SelectItem>
                    {indexers.map((indexer) => (
                      <SelectItem key={indexer} value={indexer}>
                        {indexer}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="text-sm text-muted-foreground">
                Showing {sortedResults.length} of {data?.total ?? 0} results
              </div>
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => toggleSort('title')}
                    >
                      Title
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>Indexer</TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => toggleSort('size')}
                    >
                      Size
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => toggleSort('age')}
                    >
                      Age
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => toggleSort('seeders')}
                    >
                      S/L
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                  </TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  // Loading skeletons
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : sortedResults.length > 0 ? (
                  sortedResults.map((result) => (
                    <TableRow key={`${result.source}-${result.id}`}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium break-all line-clamp-3" title={result.title}>
                            {result.title}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="outline" className="text-xs">
                              {result.source}
                            </Badge>
                            <Badge 
                              variant={result.protocol === 'torrent' ? 'default' : 'secondary'} 
                              className="text-xs"
                            >
                              {result.protocol}
                            </Badge>
                            {result.category && (
                              <Badge variant="secondary" className="text-xs">
                                {result.category}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{result.indexerName}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm whitespace-nowrap">
                          {formatBytes(result.size)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm whitespace-nowrap">
                          {formatAge(result.ageHours)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {result.seeders !== undefined ? (
                          <span className="text-sm">
                            <span className="text-green-500">{result.seeders}</span>
                            {' / '}
                            <span className="text-red-400">{result.leechers ?? 0}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDownload(result)}
                            disabled={downloadMutation.isPending}
                            title="Download"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          {result.infoUrl && (
                            <Button
                              size="sm"
                              variant="ghost"
                              asChild
                              title="View info"
                            >
                              <a
                                href={result.infoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <p className="text-muted-foreground">No results found</p>
                      <p className="text-sm text-muted-foreground">
                        Try a different search query
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Initial state */}
      {!searchQuery && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Search className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium">Search for releases</h3>
          <p className="text-muted-foreground max-w-md">
            Enter a search query above to find movies, TV shows, or other releases
            across your configured indexers.
          </p>
        </div>
      )}

      {/* Results count */}
      {searchQuery && data && !error && (
        <div className="text-sm text-muted-foreground">
          Found {data.total} results
          {data.prowlarrCount !== undefined && data.jackettCount !== undefined && (
            <span>
              {' '}({data.prowlarrCount} from Prowlarr, {data.jackettCount} from Jackett)
            </span>
          )}
        </div>
      )}
    </div>
  );
}
