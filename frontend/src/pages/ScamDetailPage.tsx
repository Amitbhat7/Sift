import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Breadcrumb,
  Container,
  CopyButton,
  Grid,
  PageTransition,
  Row,
  Stack,
  buttonClass,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { PendulumWaveLoader } from '../components/PendulumWaveLoader';
import { apiClient } from '../api/client';
import { withMinBeat } from '../utils/withMinBeat';
import type { ScamArticleDetail } from '../types';

export function ScamDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<ScamArticleDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    withMinBeat(apiClient.getScamArticleDetail(slug), 220)
      .then((data) => {
        setArticle(data);
        document.title = `${data.title} — Sift`;
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load article'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <Container narrow>
        <PendulumWaveLoader label="Loading guide" />
      </Container>
    );
  }

  if (error || !article) {
    return (
      <Container narrow>
        <Alert tone="danger" title="Guide not found">
          <Stack gap={3}>
            <span>{error || 'Scam guide not found'}</span>
            <div>
              <AppLink to="/library" className={buttonClass({ size: 'sm' })}>
                Back to Scam Library
              </AppLink>
            </div>
          </Stack>
        </Alert>
      </Container>
    );
  }

  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={8}>
          <Breadcrumb
            items={[
              { label: <AppLink to="/library">Scam Library</AppLink> },
              { label: article.title },
            ]}
          />

          <Stack gap={3}>
            <Row gap={2}>
              <Badge tone="primary">{article.category_name}</Badge>
              <Badge tone="outline">{article.attack_channel}</Badge>
              <Badge tone="neutral">{article.target_region}</Badge>
            </Row>
            <h1 className="ui-title">{article.title}</h1>
            <p className="ui-lead ui-muted">{article.description}</p>
          </Stack>

          <Alert tone="warning" title={article.example_label}>
            <Stack gap={3}>
              <blockquote className="ca-quote">{article.example_message}</blockquote>
              <Row gap={2}>
                <CopyButton text={article.example_message} size="sm" />
                <AppLink
                  to={`/inspector?sample=${encodeURIComponent(article.example_message)}&autorun=1`}
                  className={buttonClass({ variant: 'primary', size: 'sm' })}
                >
                  Test Example in Scam Inspector
                </AppLink>
              </Row>
            </Stack>
          </Alert>

          <Grid min="16rem" top>
            <Stack gap={3}>
              <h2 className="ui-heading">How This Scam Works</h2>
              <ol className="ca-ordered-list ui-small">
                {article.how_it_works.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </Stack>

            <Stack gap={3}>
              <h2 className="ui-heading">Common Warning Signs</h2>
              <ul className="ca-bullet-list ui-small">
                {article.warning_signs.map((sign, idx) => (
                  <li key={idx}>{sign}</li>
                ))}
              </ul>
            </Stack>
          </Grid>

          <Grid min="16rem" top>
            <Stack gap={3}>
              <h2 className="ui-heading">How to Protect Yourself</h2>
              <ul className="ca-bullet-list ui-small">
                {article.protection_advice.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </Stack>

            <Stack gap={3}>
              <h2 className="ui-heading">If You Encounter It</h2>
              <ul className="ca-bullet-list ui-small">
                {article.recommended_actions.map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ul>
              <div>
                <AppLink to="/reporting" className="ui-link ui-small">
                  Open India Reporting Guide (1930 &amp; cybercrime.gov.in)
                </AppLink>
              </div>
            </Stack>
          </Grid>
        </Stack>
      </Container>
    </PageTransition>
  );
}
