import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Button,
  ChipButton,
  Empty,
  Inset,
  PageHeader,
  PageTransition,
  Row,
  SearchInput,
  Segmented,
  Skeleton,
  Stack,
} from '../components/ui';
import { apiClient } from '../api/client';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import type { CyberTip } from '../types';

export function TipsPage() {
  const [tips, setTips] = useState<CyberTip[]>([]);
  const [category, setCategory] = useState<string>('all');
  const [priority, setPriority] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiClient
      .getCyberTips()
      .then((data) => {
        setTips(data);
        if (data[0]) setExpandedIds([data[0].id]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load cyber tips'))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => Array.from(new Set(tips.map((t) => t.category))), [tips]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tips.filter((tip) => {
      if (category !== 'all' && tip.category !== category) return false;
      if (priority !== 'all' && tip.priority_level !== priority) return false;
      if (q) {
        const hay = `${tip.title} ${tip.content} ${tip.action_step} ${tip.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tips, category, priority, search]);

  const allExpanded = visible.length > 0 && visible.every((t) => expandedIds.includes(t.id));

  return (
    <PageTransition>
      <Stack gap={6}>
        <AwarenessSubNav />
        <PageHeader>
          <Stack gap={2}>
            <span className="ui-overline">Practical Digital Hygiene</span>
            <h1 className="ui-title">Daily Cyber Tips</h1>
            <p className="ui-text ui-muted">
              {tips.length || 24} concise, everyday cybersecurity habits organized cleanly by topic
              and priority. Select any tip below to view its practical action habit.
            </p>
          </Stack>
        </PageHeader>

        <Stack gap={4}>
          <Row between gap={3}>
            <SearchInput
              aria-label="Search cyber tips"
              value={search}
              onValueChange={setSearch}
              placeholder="Search tips (e.g., OTP, Aadhaar, UPI, APK, AnyDesk, 1930)..."
              style={{ flex: '1 1 18rem' }}
            />
            <Segmented
              aria-label="Filter tips by priority"
              value={priority}
              onValueChange={setPriority}
              items={[
                { value: 'all', label: 'All Priorities' },
                { value: 'Critical', label: 'Critical' },
                { value: 'Essential', label: 'Essential' },
              ]}
            />
          </Row>

          <Row between gap={2}>
            <Row gap={2}>
              <ChipButton
                pressed={category === 'all'}
                onPressedChange={(pressed) => {
                  if (pressed) setCategory('all');
                }}
              >
                All Topics ({tips.length})
              </ChipButton>
              {categories.map((cat) => (
                <ChipButton
                  key={cat}
                  pressed={category === cat}
                  onPressedChange={(pressed) => setCategory(pressed ? cat : 'all')}
                >
                  {cat}
                </ChipButton>
              ))}
            </Row>

            {visible.length > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setExpandedIds(allExpanded ? [] : visible.map((t) => t.id))}
              >
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </Button>
            ) : null}
          </Row>
        </Stack>

        {error ? (
          <Alert tone="danger" title="Error loading tips">
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <Stack gap={3}>
            <Skeleton style={{ height: '4rem', width: '100%' }} />
            <Skeleton style={{ height: '4rem', width: '100%' }} />
            <Skeleton style={{ height: '4rem', width: '100%' }} />
          </Stack>
        ) : visible.length === 0 ? (
          <Empty
            title="No cyber tips matched your filters"
            text="Try clearing the search box or choosing All Topics"
          >
            <Button
              onClick={() => {
                setCategory('all');
                setPriority('all');
                setSearch('');
              }}
            >
              Reset filters
            </Button>
          </Empty>
        ) : (
          <Accordion multiple value={expandedIds} onValueChange={setExpandedIds}>
            {visible.map((tip) => (
              <AccordionItem
                key={tip.id}
                value={tip.id}
                title={
                  <Row between gap={3} style={{ width: '100%' }}>
                    <span>{tip.title}</span>
                    <Row gap={2} nowrap>
                      <Badge tone="outline">{tip.category}</Badge>
                      <Badge tone={tip.priority_level === 'Critical' ? 'danger' : 'neutral'}>
                        {tip.priority_level}
                      </Badge>
                    </Row>
                  </Row>
                }
              >
                <Stack gap={3}>
                  <p className="ui-small ui-muted">{tip.content}</p>
                  <Inset>
                    <p className="ui-small">
                      <span className="ui-strong">Action Habit:</span> {tip.action_step}
                    </p>
                  </Inset>
                </Stack>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </Stack>
    </PageTransition>
  );
}
