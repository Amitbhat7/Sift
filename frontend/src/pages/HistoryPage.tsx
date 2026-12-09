import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import {
  Alert,
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTrigger,
  Button,
  Empty,
  Icon,
  PageHeader,
  PageTransition,
  Row,
  Select,
  Skeleton,
  Stack,
  Table,
  buttonClass,
  toast,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { RiskBadge } from '../components/RiskBadge';
import { ThreePartReport } from '../components/ThreePartReport';
import { apiClient } from '../api/client';
import type { HistoryDetailResponse, HistorySummaryItem } from '../types';

const RISK_OPTIONS = [
  { value: 'all', label: 'All Risk Levels' },
  { value: 'HIGH_RISK', label: 'High Risk' },
  { value: 'MEDIUM_RISK', label: 'Medium Risk' },
  { value: 'LOW_RISK', label: 'Low Risk' },
  { value: 'INSUFFICIENT_EVIDENCE', label: 'Insufficient Evidence' },
];

export function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<HistorySummaryItem[]>([]);
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<HistoryDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  const loadHistory = useCallback(async (filter: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getHistory(filter === 'all' ? undefined : filter);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load analysis history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(riskFilter);
  }, [riskFilter, loadHistory]);

  const openDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setError(null);
    try {
      const detail = await apiClient.getHistoryDetail(id);
      setSelectedReport(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load saved report');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const queryId = searchParams.get('report');
    if (queryId) {
      openDetail(queryId);
    }
  }, [searchParams, openDetail]);

  const handleDelete = async (id: string) => {
    try {
      await apiClient.deleteHistoryItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedReport?.id === id) {
        setSelectedReport(null);
        setSearchParams({});
      }
      toast.success({ title: 'Report deleted from history' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete record');
    }
  };

  const handleClearAll = async () => {
    try {
      await apiClient.clearHistory();
      setItems([]);
      setSelectedReport(null);
      setSearchParams({});
      toast.success({ title: 'All saved analysis reports cleared' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear history');
    }
  };

  return (
    <PageTransition>
      <Stack gap={8}>
        <PageHeader>
          <Stack gap={2}>
            <span className="ui-overline">Opt-In Records</span>
            <h1 className="ui-title">Analysis History</h1>
            <p className="ui-text ui-muted">
              Only inspections where you explicitly opted in are saved here, with long digit
              sequences masked in previews. You can inspect or delete any record at any time.
            </p>
          </Stack>

          <Row gap={2}>
            <Select
              aria-label="Filter history by risk level"
              items={RISK_OPTIONS}
              value={riskFilter}
              onValueChange={setRiskFilter}
            />

            {items.length > 0 ? (
              <AlertDialog>
                <AlertDialogTrigger render={<Button variant="danger" />}>
                  Clear All History
                </AlertDialogTrigger>
                <AlertDialogContent
                  title="Clear all saved analysis history?"
                  description="This permanently removes every saved report from Analysis History and cannot be undone."
                >
                  <AlertDialogClose className={buttonClass({ variant: 'ghost' })}>
                    Cancel
                  </AlertDialogClose>
                  <AlertDialogClose
                    value="confirm"
                    data-agent-confirm="Permanently deletes all saved analysis history reports"
                    className={buttonClass({ variant: 'danger' })}
                    afterClose={handleClearAll}
                  >
                    Delete all reports
                  </AlertDialogClose>
                </AlertDialogContent>
              </AlertDialog>
            ) : null}
          </Row>
        </PageHeader>

        {error ? (
          <Alert tone="danger" title="History error">
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <Stack gap={3}>
            <Skeleton style={{ height: '3.5rem', width: '100%' }} />
            <Skeleton style={{ height: '3.5rem', width: '100%' }} />
          </Stack>
        ) : items.length === 0 ? (
          <Empty
            icon={<Icon icon={HistoryIcon} size="lg" />}
            title="No saved analysis reports"
            text="Sift does not store submissions automatically. Enable the opt-in checkbox in the Scam Inspector when you want to keep a record."
          >
            <AppLink to="/inspector" className={buttonClass({ variant: 'primary' })}>
              Go to Scam Inspector
            </AppLink>
          </Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Risk</th>
                <th>Preview (Masked)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="ui-mono">{new Date(item.created_at).toLocaleString()}</td>
                  <td className="ui-mono">{item.input_type.toUpperCase()}</td>
                  <td>
                    <RiskBadge category={item.risk_category} />
                  </td>
                  <td className="ca-wrap-anywhere">{item.redacted_preview}</td>
                  <td>
                    <Row gap={2} nowrap>
                      <Button size="sm" onClick={() => openDetail(item.id)}>
                        Open Report
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger
                          render={
                            <Button
                              icon
                              size="sm"
                              variant="ghost"
                              aria-label={`Delete report ${item.id}`}
                            >
                              <Trash2 className="ui-icon" aria-hidden="true" />
                            </Button>
                          }
                        />
                        <AlertDialogContent
                          title="Delete this saved report?"
                          description="This removes the selected inspection record permanently."
                        >
                          <AlertDialogClose className={buttonClass({ variant: 'ghost' })}>
                            Cancel
                          </AlertDialogClose>
                          <AlertDialogClose
                            value="confirm"
                            data-agent-confirm={`Deletes saved report ${item.id}`}
                            className={buttonClass({ variant: 'danger' })}
                            afterClose={() => handleDelete(item.id)}
                          >
                            Delete permanently
                          </AlertDialogClose>
                        </AlertDialogContent>
                      </AlertDialog>
                    </Row>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}

        {detailLoading ? (
          <Skeleton style={{ height: '12rem', width: '100%' }} />
        ) : null}

        {selectedReport && !detailLoading ? (
          <section className="ca-section-rule">
            <Stack gap={6}>
              <Row between gap={3}>
                <h2 className="ui-heading">
                  Saved Report &middot; {new Date(selectedReport.created_at).toLocaleString()}
                </h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedReport(null);
                    setSearchParams({});
                  }}
                >
                  Close Report
                </Button>
              </Row>
              <ThreePartReport report={selectedReport.report} />
            </Stack>
          </section>
        ) : null}
      </Stack>
    </PageTransition>
  );
}
