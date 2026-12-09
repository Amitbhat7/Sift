import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  ChipButton,
  Empty,
  List,
  ListItem,
  PageHeader,
  PageTransition,
  Row,
  SearchInput,
  Skeleton,
  Stack,
  buttonClass,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import { apiClient } from '../api/client';
import type { ScamArticleSummary, ScamCategory } from '../types';

export function LibraryPage() {
  const [categories, setCategories] = useState<ScamCategory[]>([]);
  const [articles, setArticles] = useState<ScamArticleSummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .getScamCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      apiClient
        .getScamArticles(selectedCategory, searchQuery)
        .then((data) => {
          if (active) setArticles(data);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Unable to load scam library');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedCategory, searchQuery]);

  const totalCount = categories.reduce((sum, c) => sum + c.article_count, 0);

  return (
    <PageTransition>
      <Stack gap={6}>
        <AwarenessSubNav />
        <PageHeader>
          <Stack gap={2}>
            <span className="ui-overline">Cyber Awareness Reference</span>
            <h1 className="ui-title">Scam Library</h1>
            <p className="ui-text ui-muted">
              Explore {totalCount || 22} documented real-life-inspired scam patterns across 9
              categories. Every example is fictionalized for educational recognition and can be
              tested directly in the Scam Inspector.
            </p>
          </Stack>
        </PageHeader>

        <Stack gap={4}>
          <SearchInput
            aria-label="Search scam library"
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="Search by keyword (e.g., UPI, APK, electricity, AEPS, TRAI, laptop, customs)..."
          />

          <Row gap={2}>
            <ChipButton
              pressed={selectedCategory === 'all'}
              onPressedChange={(pressed) => {
                if (pressed) setSelectedCategory('all');
              }}
            >
              All Categories{totalCount ? ` (${totalCount})` : ''}
            </ChipButton>
            {categories.map((cat) => (
              <ChipButton
                key={cat.id}
                pressed={selectedCategory === cat.id}
                onPressedChange={(pressed) => setSelectedCategory(pressed ? cat.id : 'all')}
              >
                {cat.name} ({cat.article_count})
              </ChipButton>
            ))}
          </Row>
        </Stack>

        {error ? (
          <Alert tone="danger" title="Library error">
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <Stack gap={3}>
            <Skeleton style={{ height: '5rem', width: '100%' }} />
            <Skeleton style={{ height: '5rem', width: '100%' }} />
            <Skeleton style={{ height: '5rem', width: '100%' }} />
          </Stack>
        ) : articles.length === 0 ? (
          <Empty
            title="No scam guides matched your filter"
            text="Try clearing your search query or switching back to all categories"
          >
            <button
              type="button"
              className={buttonClass()}
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            >
              Reset filters
            </button>
          </Empty>
        ) : (
          <List>
            {articles.map((article) => (
              <ListItem key={article.id}>
                <Row between gap={4} style={{ width: '100%' }}>
                  <Stack gap={1}>
                    <Row gap={2}>
                      <Badge tone="outline">{article.category_name}</Badge>
                      <Badge tone="neutral">{article.attack_channel}</Badge>
                      <span className="ui-small ui-muted">{article.target_region}</span>
                    </Row>
                    <AppLink to={`/library/${article.id}`} className="ui-link ui-subheading">
                      {article.title}
                    </AppLink>
                    <p className="ui-small ui-muted">{article.summary}</p>
                  </Stack>
                  <AppLink to={`/library/${article.id}`} className={buttonClass({ size: 'sm' })}>
                    Read Guide
                  </AppLink>
                </Row>
              </ListItem>
            ))}
          </List>
        )}
      </Stack>
    </PageTransition>
  );
}
