import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, RefreshCw, Save } from 'lucide-react';
import configurationService from '@/services/configuration.service';
import PageHeader, { AlertMessage } from '@/components/admin/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const CATEGORY_LABELS = {
  server: 'Server',
  database: 'Database',
  jwt: 'JWT',
  smtp: 'SMTP / Email',
  app: 'App / URLs',
  rate_limit: 'Rate limiting',
  security: 'Security',
  payments: 'Payments',
  dashboard: 'Dashboard (Vite)',
};

const SECRET_PLACEHOLDER = '••••••••';

function formatValueForInput(item) {
  if (item.value === null || item.value === undefined) return '';
  if (typeof item.value === 'boolean') return item.value ? 'true' : 'false';
  if (typeof item.value === 'object') return JSON.stringify(item.value);
  return String(item.value);
}

export default function ConfigurationsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [revealed, setRevealed] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchConfigurations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (category !== 'all') params.category = category;
      const response = await configurationService.getAll(params);
      const rows = response.data?.items || [];
      setItems(rows);
      setCategories(response.data?.categories || []);
      setDrafts(
        Object.fromEntries(rows.map((row) => [row.config_key, formatValueForInput(row)])),
      );
    } catch (err) {
      setError(err.message || 'Failed to load configurations');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchConfigurations();
  }, [fetchConfigurations]);

  useEffect(() => {
    if (!success && !error) return undefined;
    const timer = setTimeout(() => {
      setSuccess('');
      setError('');
    }, 5000);
    return () => clearTimeout(timer);
  }, [success, error]);

  const dirtyKeys = useMemo(() => {
    return items
      .filter((item) => item.editable)
      .filter((item) => {
        const draft = drafts[item.config_key] ?? '';
        const original = formatValueForInput(item);
        if (item.is_secret && draft === SECRET_PLACEHOLDER) return false;
        return draft !== original;
      })
      .map((item) => item.config_key);
  }, [items, drafts]);

  const handleSave = async () => {
    if (!dirtyKeys.length) return;
    try {
      setSaving(true);
      setError('');
      const updates = {};
      dirtyKeys.forEach((key) => {
        updates[key] = drafts[key];
      });
      await configurationService.batchUpdate(updates);
      setSuccess(`Saved ${dirtyKeys.length} configuration${dirtyKeys.length === 1 ? '' : 's'}`);
      await fetchConfigurations();
    } catch (err) {
      setError(err.message || 'Failed to save configurations');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async (overwrite = false) => {
    const message = overwrite
      ? 'Overwrite existing DB values with current process.env? This cannot be undone from here.'
      : 'Sync missing configuration keys from the server environment?';
    if (!window.confirm(message)) return;

    try {
      setSyncing(true);
      setError('');
      const response = await configurationService.syncFromEnv(overwrite);
      const data = response.data || {};
      setSuccess(
        `Synced — created ${data.created || 0}, updated ${data.updated || 0}, skipped ${data.skipped || 0}`,
      );
      await fetchConfigurations();
    } catch (err) {
      setError(err.message || 'Failed to sync from environment');
    } finally {
      setSyncing(false);
    }
  };

  const revealSecret = async (item) => {
    if (revealed[item.config_key]) {
      setRevealed((prev) => ({ ...prev, [item.config_key]: false }));
      setDrafts((prev) => ({ ...prev, [item.config_key]: SECRET_PLACEHOLDER }));
      return;
    }
    try {
      const response = await configurationService.getByKey(item.config_key, { reveal_secrets: true });
      const value = response.data?.item?.value;
      setRevealed((prev) => ({ ...prev, [item.config_key]: true }));
      setDrafts((prev) => ({
        ...prev,
        [item.config_key]: value === null || value === undefined ? '' : String(value),
      }));
    } catch (err) {
      setError(err.message || 'Failed to reveal secret');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Configurations"
        description="Env-backed app constants — editable values live in MongoDB; boot-critical keys stay in .env"
        onRefresh={fetchConfigurations}
        isRefreshing={loading}
        actions={(
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => handleSync(false)} disabled={syncing}>
              <RefreshCw className={`w-4 h-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
              Sync from env
            </Button>
            <Button onClick={handleSave} disabled={saving || !dirtyKeys.length}>
              <Save className="w-4 h-4 mr-2" />
              Save changes{dirtyKeys.length ? ` (${dirtyKeys.length})` : ''}
            </Button>
          </div>
        )}
      />

      <AlertMessage message={error} />
      <AlertMessage type="success" message={success} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {(categories.length ? categories : Object.keys(CATEGORY_LABELS)).map((key) => (
              <SelectItem key={key} value={key}>
                {CATEGORY_LABELS[key] || key}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={() => handleSync(true)} disabled={syncing}>
          Force overwrite from .env
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[22%]">Key</TableHead>
              <TableHead className="w-[38%]">Value</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Flags</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-10">
                  Loading configurations…
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-10">
                  No configurations found. Click “Sync from env” after restarting the API.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const isDirty = dirtyKeys.includes(item.config_key);
                return (
                  <TableRow key={item.config_key} className={isDirty ? 'bg-[#0e782c]/5' : undefined}>
                    <TableCell>
                      <p className="font-medium font-mono text-xs sm:text-sm">{item.config_key}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.label}</p>
                      {item.description && (
                        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {item.value_type === 'boolean' && item.editable ? (
                          <Select
                            value={drafts[item.config_key] || 'false'}
                            onValueChange={(value) =>
                              setDrafts((prev) => ({ ...prev, [item.config_key]: value }))
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="true">true</SelectItem>
                              <SelectItem value="false">false</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            type={item.is_secret && !revealed[item.config_key] ? 'password' : 'text'}
                            value={drafts[item.config_key] ?? ''}
                            disabled={!item.editable}
                            onChange={(e) =>
                              setDrafts((prev) => ({ ...prev, [item.config_key]: e.target.value }))
                            }
                            className="font-mono text-xs"
                            placeholder={item.env_locked ? 'From process.env' : 'Enter value'}
                          />
                        )}
                        {item.is_secret && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => revealSecret(item)}
                            title={revealed[item.config_key] ? 'Hide' : 'Reveal'}
                          >
                            {revealed[item.config_key] ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {item.source || '—'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.value_type}</TableCell>
                    <TableCell className="text-right space-x-1">
                      {item.env_locked && (
                        <Badge variant="outline" className="bg-slate-100 text-slate-700">
                          env locked
                        </Badge>
                      )}
                      {item.is_secret && (
                        <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                          secret
                        </Badge>
                      )}
                      {item.editable && (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200">
                          editable
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
