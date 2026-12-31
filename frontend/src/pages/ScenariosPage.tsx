import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionItem,
  Alert,
  Button,
  ChipButton,
  Empty,
  Grid,
  PageHeader,
  PageTransition,
  Row,
  SearchInput,
  Stack,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import { PendulumWaveLoader } from '../components/PendulumWaveLoader';
import { apiClient } from '../api/client';
import type { ScamScenario } from '../types';

export function ScenariosPage() {
  const [scenarios, setScenarios] = useState<ScamScenario[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .getScenarios()
      .then(setScenarios)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load scenarios'))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(scenarios.map((s) => s.category))),
    [scenarios]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (selectedCategory !== 'all' && sc.category !== selectedCategory) return false;
      if (q) {
        const hay = `${sc.title} ${sc.category} ${sc.victim_profile} ${sc.lure_channel} ${sc.what_happened}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scenarios, selectedCategory, search]);

  return (
    <PageTransition>
      <Stack gap={6}>
        <AwarenessSubNav />
        <PageHeader>
          <Stack gap={2}>
            <h1 className="ui-title">Real-World Scam Scenarios</h1>
            <p className="ui-text ui-muted">
              Study {scenarios.length || 10} realistic fictional situations to see how social
              engineering unfolds step by step, the turning point where victims get trapped or stay
              safe, and what checks stop the attack.
            </p>
          </Stack>
        </PageHeader>

        <Stack gap={4}>
          <SearchInput
            aria-label="Search scenarios"
            value={search}
            onValueChange={setSearch}
            placeholder="Search scenarios (e.g., pension, QR, AnyDesk, APK, voice clone, crypto)..."
          />

          <Row gap={2}>
            <ChipButton
              pressed={selectedCategory === 'all'}
              onPressedChange={(pressed) => {
                if (pressed) setSelectedCategory('all');
              }}
            >
              All Scenarios ({scenarios.length})
            </ChipButton>
            {categories.map((cat) => (
              <ChipButton
                key={cat}
                pressed={selectedCategory === cat}
                onPressedChange={(pressed) => setSelectedCategory(pressed ? cat : 'all')}
              >
                {cat}
              </ChipButton>
            ))}
          </Row>
        </Stack>

        {error ? (
          <Alert tone="danger" title="Error loading scenarios">
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <PendulumWaveLoader label="Loading scenarios" />
        ) : visible.length === 0 ? (
          <Empty
            title="No scenarios matched your filter"
            text="Clear your search query or select All Scenarios"
          >
            <Button
              onClick={() => {
                setSelectedCategory('all');
                setSearch('');
              }}
            >
              Reset filters
            </Button>
          </Empty>
        ) : (
          <Accordion multiple defaultValue={visible[0] ? [visible[0].id] : []}>
            {visible.map((sc) => (
              <AccordionItem
                key={sc.id}
                value={sc.id}
                title={
                  <Row between gap={2} className="ca-accordion-head">
                    <span>{sc.title}</span>
                    <span className="ui-small ui-muted">{sc.category}</span>
                  </Row>
                }
              >
                <Stack gap={4}>
                  <Row between gap={2}>
                    <span className="ui-small ui-muted">
                      <span className="ui-strong">Profile:</span> {sc.victim_profile}
                    </span>
                    <span className="ui-small ui-mono ui-muted">{sc.lure_channel}</span>
                  </Row>

                  <Stack gap={1}>
                    <h4 className="ui-subheading">What Happened (Fictional Educational Scenario)</h4>
                    <p className="ui-small">{sc.what_happened}</p>
                  </Stack>

                  {sc.turning_point ? (
                    <Alert tone="warning" title="Key Turning Point">
                      {sc.turning_point}
                    </Alert>
                  ) : null}

                  <Grid min="15rem" top>
                    <Stack gap={2}>
                      <h4 className="ui-subheading">Warning Signs Present</h4>
                      <ul className="ca-bullet-list ui-small ui-muted">
                        {sc.warning_signs.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </Stack>

                    <Stack gap={2}>
                      <h4 className="ui-subheading">What to Check</h4>
                      <ul className="ca-bullet-list ui-small ui-muted">
                        {sc.what_to_check.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </Stack>

                    <Stack gap={2}>
                      <h4 className="ui-subheading">Safe Response</h4>
                      <ul className="ca-bullet-list ui-small ui-muted">
                        {sc.safe_response.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </Stack>
                  </Grid>

                  {sc.related_scam_slug ? (
                    <div>
                      <AppLink to={`/library/${sc.related_scam_slug}`} className="ui-link ui-small">
                        Read detailed pattern breakdown in Scam Library
                      </AppLink>
                    </div>
                  ) : null}
                </Stack>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </Stack>
    </PageTransition>
  );
}
