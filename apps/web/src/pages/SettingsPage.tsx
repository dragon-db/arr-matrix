import { useHealth, useConfig } from '@/api/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, XCircle, AlertTriangle, Settings2, Key, Link } from 'lucide-react';

export function SettingsPage() {
  const { data: health, isLoading: healthLoading } = useHealth();
  const { data: configData, isLoading: configLoading } = useConfig();

  const config = configData?.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          View system status and configuration
        </p>
      </div>

      {/* Services Health Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Services Status
          </CardTitle>
          <CardDescription>
            Real-time health status of configured ARR services
          </CardDescription>
        </CardHeader>
        <CardContent>
          {healthLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-6 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {health?.services?.map((service) => {
                const isNotConfigured = service.error?.includes('Not configured');
                return (
                  <div
                    key={service.name}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-3">
                      {service.healthy ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : isNotConfigured ? (
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <div>
                        <p className="font-medium">{service.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {service.url}
                        </p>
                        {service.error && !isNotConfigured && (
                          <p className="text-xs text-red-400 mt-1">{service.error}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {service.version && (
                        <span className="text-xs text-muted-foreground">
                          v{service.version}
                        </span>
                      )}
                      <Badge
                        variant={
                          service.healthy
                            ? 'success'
                            : isNotConfigured
                            ? 'warning'
                            : 'destructive'
                        }
                      >
                        {service.healthy
                          ? 'Connected'
                          : isNotConfigured
                          ? 'Not Configured'
                          : 'Error'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Current Configuration
          </CardTitle>
          <CardDescription>
            Loaded environment variables (API keys are masked for security)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {configLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : config?.services ? (
            <div className="space-y-4">
              {config.services.map((service) => (
                <div
                  key={service.name}
                  className={`rounded-lg border p-4 ${
                    service.isConfigured
                      ? 'bg-green-500/5 border-green-500/20'
                      : 'bg-muted/50 border-muted'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold">{service.name}</h4>
                    <Badge variant={service.isConfigured ? 'success' : 'secondary'}>
                      {service.isConfigured ? 'Configured' : 'Not Set'}
                    </Badge>
                  </div>
                  <div className="grid gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Link className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground w-16">URL:</span>
                      <code className="flex-1 bg-background px-2 py-1 rounded text-xs">
                        {service.url || 'Not set'}
                      </code>
                    </div>
                    <div className="flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground w-16">API Key:</span>
                      <code className="flex-1 bg-background px-2 py-1 rounded text-xs font-mono">
                        {service.apiKey}
                      </code>
                    </div>
                  </div>
                </div>
              ))}
              <div className="text-xs text-muted-foreground mt-4 p-3 bg-muted/30 rounded-lg">
                <p className="font-medium mb-1">Environment: {config.environment}</p>
                <p>API keys are masked for security. Only the first 4 and last 2 characters are shown.</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Unable to load configuration</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Environment Variable Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Environment Variables Reference</CardTitle>
          <CardDescription>
            Required environment variables for arr-matrix
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4 font-mono text-sm">
            <p className="text-muted-foreground mb-2"># Authentication</p>
            <p>AUTH_USERNAME=admin</p>
            <p>AUTH_PASSWORD=your_password</p>
            <Separator className="my-3" />
            <p className="text-muted-foreground mb-2"># Prowlarr</p>
            <p>PROWLARR_URL=http://localhost:9696</p>
            <p>PROWLARR_API_KEY=your_prowlarr_api_key</p>
            <Separator className="my-3" />
            <p className="text-muted-foreground mb-2"># Jackett</p>
            <p>JACKETT_URL=http://localhost:9117</p>
            <p>JACKETT_API_KEY=your_jackett_api_key</p>
            <Separator className="my-3" />
            <p className="text-muted-foreground mb-2"># Radarr</p>
            <p>RADARR_URL=http://localhost:7878</p>
            <p>RADARR_API_KEY=your_radarr_api_key</p>
            <Separator className="my-3" />
            <p className="text-muted-foreground mb-2"># Sonarr</p>
            <p>SONARR_URL=http://localhost:8989</p>
            <p>SONARR_API_KEY=your_sonarr_api_key</p>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle>About</CardTitle>
          <CardDescription>arr-matrix dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Version</span>
              <span>1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Health Check</span>
              <span>
                {health?.timestamp
                  ? new Date(health.timestamp).toLocaleString()
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">System Status</span>
              <Badge
                variant={
                  health?.status === 'healthy'
                    ? 'success'
                    : health?.status === 'degraded'
                    ? 'warning'
                    : 'destructive'
                }
              >
                {health?.status || 'Unknown'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
