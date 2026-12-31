import { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Choice,
  Container,
  Empty,
  Grid,
  List,
  ListItem,
  PageHeader,
  PageTransition,
  Progress,
  RadioGroup,
  Ring,
  Row,
  Segmented,
  Select,
  Stack,
  Stat,
} from '../components/ui';
import { AppLink } from '../components/AppLink';
import { AwarenessSubNav } from '../components/AwarenessSubNav';
import { PendulumWaveLoader } from '../components/PendulumWaveLoader';
import { apiClient } from '../api/client';
import { withMinBeat } from '../utils/withMinBeat';
import type { QuizQuestion, QuizQuestionFeedback, QuizSubmitResponse, QuizTrack } from '../types';

type QuizMode = 'practice' | 'assessment';

const QUESTION_TYPE_LABELS: Record<string, string> = {
  scenario_assessment: 'Scenario Assessment',
  legit_or_scam: 'Legitimate vs Scam',
  domain_inspection: 'Domain & URL Forensics',
  incident_response: 'Incident Response Drill',
};

const TYPE_FILTER_ITEMS = [
  { value: 'all', label: 'All Question Types' },
  { value: 'scenario_assessment', label: 'Scenario Assessment' },
  { value: 'legit_or_scam', label: 'Legitimate vs Scam' },
  { value: 'domain_inspection', label: 'Domain & URL Forensics' },
  { value: 'incident_response', label: 'Incident Response Drill' },
];

export function QuizPage() {
  const [tracks, setTracks] = useState<QuizTrack[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [quizMode, setQuizMode] = useState<QuizMode>('practice');
  const [started, setStarted] = useState<boolean>(false);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [instantFeedback, setInstantFeedback] = useState<Record<string, QuizQuestionFeedback>>({});
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [result, setResult] = useState<QuizSubmitResponse | null>(null);

  const [tracksLoading, setTracksLoading] = useState<boolean>(true);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  const [checkingOne, setCheckingOne] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTracksLoading(true);
    apiClient
      .getQuizTracks()
      .then(setTracks)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load quiz tracks'))
      .finally(() => setTracksLoading(false));
  }, []);

  const startTrack = async () => {
    setLoadingQuestions(true);
    setError(null);
    setAnswers({});
    setInstantFeedback({});
    setCurrentIdx(0);
    setResult(null);
    try {
      const qs = await withMinBeat(apiClient.getQuizQuestions(selectedTrack, selectedType), 260);
      setQuestions(qs);
      setStarted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quiz questions');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const handleSelect = (questionId: string, optionIdx: number) => {
    if (quizMode === 'practice' && instantFeedback[questionId]) {
      return;
    }
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    setError(null);
  };

  const handleCheckCurrent = async () => {
    if (!currentQuestion || answers[currentQuestion.id] === undefined) {
      setError('Select an option first to check your answer');
      return;
    }
    setCheckingOne(true);
    setError(null);
    try {
      const fb = await withMinBeat(
        apiClient.checkQuizQuestion(currentQuestion.id, answers[currentQuestion.id]),
        240
      );
      setInstantFeedback((prev) => ({ ...prev, [currentQuestion.id]: fb }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check answer');
    } finally {
      setCheckingOne(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!allAnswered) {
      setError('Please answer every question before submitting the quiz');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = questions.map((q) => ({
        question_id: q.id,
        selected_option_index: answers[q.id],
      }));
      const res = await withMinBeat(apiClient.submitQuiz(payload, false), 300);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to score quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetToTracks = () => {
    setStarted(false);
    setQuestions([]);
    setAnswers({});
    setInstantFeedback({});
    setCurrentIdx(0);
    setResult(null);
    setError(null);
  };

  if (tracksLoading) {
    return (
      <Container narrow>
        <PendulumWaveLoader label="Loading quiz tracks" />
      </Container>
    );
  }

  return (
    <PageTransition>
      <Container narrow>
        <Stack gap={6}>
          <AwarenessSubNav />
          <PageHeader>
            <Stack gap={2}>
              <h1 className="ui-title">Cyber Awareness Quiz</h1>
              <p className="ui-text ui-muted">
                Choose a study track, pick Practice Mode (instant explanations) or Assessment Mode
                (graded summary), and practise across scenarios, domain forensics, legitimate
                alerts, and incident containment.
              </p>
            </Stack>
            {started ? (
              <Button variant="outline" size="sm" onClick={handleResetToTracks}>
                Change Track / Mode
              </Button>
            ) : null}
          </PageHeader>

          {error ? (
            <Alert tone="danger" title="Check your selection">
              {error}
            </Alert>
          ) : null}

          {!started ? (
            <Card>
              <CardHeader>
                <CardTitle>Configure Your Quiz Session</CardTitle>
                <CardDescription>
                  Select a focused topic track, optional question format filter, and feedback style
                </CardDescription>
              </CardHeader>

              <CardBody>
                <Stack gap={6}>
                  <Stack gap={2}>
                    <span className="ui-subheading">Feedback Mode</span>
                    <Segmented
                      aria-label="Quiz feedback mode"
                      value={quizMode}
                      onValueChange={(val) => setQuizMode(val as QuizMode)}
                      items={[
                        { value: 'practice', label: 'Practice (Instant Check)' },
                        { value: 'assessment', label: 'Assessment (Score at End)' },
                      ]}
                    />
                  </Stack>

                  <Stack gap={2}>
                    <span className="ui-subheading">Question Type Filter</span>
                    <Select
                      aria-label="Filter by question type"
                      items={TYPE_FILTER_ITEMS}
                      value={selectedType}
                      onValueChange={setSelectedType}
                    />
                  </Stack>

                  <Stack gap={2}>
                    <span className="ui-subheading">Select Study Track</span>
                    <RadioGroup
                      aria-label="Select quiz study track"
                      value={selectedTrack}
                      onValueChange={setSelectedTrack}
                    >
                      <Stack gap={2}>
                        {tracks.map((track) => (
                          <Choice
                            key={track.id}
                            type="radio"
                            value={track.id}
                            title={`${track.name} (${track.question_count} questions)`}
                            description={track.description}
                          />
                        ))}
                      </Stack>
                    </RadioGroup>
                  </Stack>
                </Stack>
              </CardBody>

              <CardFooter>
                <Row between gap={3} style={{ width: '100%' }}>
                  {loadingQuestions ? (
                    <PendulumWaveLoader compact label="Preparing quiz track" />
                  ) : (
                    <span className="ui-small ui-muted">
                      {quizMode === 'practice'
                        ? 'Check answers immediately after each question'
                        : 'Complete all questions before viewing your score'}
                    </span>
                  )}
                  <Button variant="primary" loading={loadingQuestions} onClick={startTrack}>
                    Start Quiz Session
                  </Button>
                </Row>
              </CardFooter>
            </Card>
          ) : result ? (
            <Stack gap={8}>
              <Row between gap={4}>
                <Row gap={4}>
                  <Ring
                    value={Math.round((result.score / Math.max(1, result.total_questions)) * 100)}
                    size="lg"
                    label="Quiz score"
                  />
                  <Stack gap={1}>
                    <h2 className="ui-heading">
                      {result.score} of {result.total_questions} Correct
                    </h2>
                  </Stack>
                </Row>
                <Row gap={2}>
                  <Button variant="outline" onClick={handleResetToTracks}>
                    Pick Another Track
                  </Button>
                  <Button variant="primary" onClick={startTrack}>
                    Retake Track
                  </Button>
                </Row>
              </Row>

              {result.improvement_areas.length > 0 ? (
                <Alert tone="warning" title="Recommended Topics to Review">
                  <Stack gap={2}>
                    <span>
                      Review these categories in the Scam Library: {result.improvement_areas.join(', ')}.
                    </span>
                    <div>
                      <AppLink to="/library" className="ui-link">
                        Open Scam Library
                      </AppLink>
                    </div>
                  </Stack>
                </Alert>
              ) : (
                <Alert tone="success" title="All categories answered correctly">
                  Strong performance across this track — stay cautious as real scams evolve
                </Alert>
              )}

              <Grid min="12rem">
                {result.category_breakdown.map((cat) => (
                  <Stat
                    key={cat.category}
                    label={cat.category}
                    value={`${cat.correct} / ${cat.total}`}
                    note={cat.needs_review ? 'Needs review' : 'Strong'}
                  />
                ))}
              </Grid>

              <Stack gap={4}>
                <h3 className="ui-heading">Question-by-Question Review</h3>
                <List>
                  {questions.map((q, idx) => {
                    const fb = result.feedback.find((f) => f.question_id === q.id);
                    if (!fb) return null;
                    return (
                      <ListItem key={q.id}>
                        <Stack gap={3} style={{ width: '100%' }}>
                          <Row between gap={2}>
                            <Row gap={2}>
                              <span className="ui-small ui-mono ui-muted">Q{idx + 1}</span>
                              <Badge tone="outline">
                                {QUESTION_TYPE_LABELS[q.question_type] ?? q.question_type}
                              </Badge>
                              <Badge tone="neutral">{q.category}</Badge>
                            </Row>
                            <Badge tone={fb.is_correct ? 'success' : 'danger'}>
                              {fb.is_correct ? 'Correct' : 'Incorrect'}
                            </Badge>
                          </Row>
                          <p className="ui-strong">{q.prompt}</p>
                          <blockquote className="ca-quote">{q.message_excerpt}</blockquote>
                          <p className="ui-small">
                            <span className="ui-strong">Correct Answer:</span>{' '}
                            {q.options[fb.correct_option_index]}
                          </p>
                          <p className="ui-small ui-muted">{fb.explanation}</p>
                          {fb.warning_signs.length > 0 ? (
                            <ul className="ca-bullet-list ui-small ui-muted">
                              {fb.warning_signs.map((sign, i) => (
                                <li key={i}>{sign}</li>
                              ))}
                            </ul>
                          ) : null}
                          {fb.related_scam_slug ? (
                            <div>
                              <AppLink to={`/library/${fb.related_scam_slug}`} className="ui-link ui-small">
                                Read full guide in Scam Library
                              </AppLink>
                            </div>
                          ) : null}
                        </Stack>
                      </ListItem>
                    );
                  })}
                </List>
              </Stack>
            </Stack>
          ) : questions.length === 0 ? (
            <Empty
              title="No questions matched this track and type combination"
              text="Try selecting 'All Question Types' or choosing another study track"
            >
              <Button onClick={handleResetToTracks}>Back to Track Setup</Button>
            </Empty>
          ) : currentQuestion ? (
            <Stack gap={6}>
              <Progress
                value={progressPct}
                label={`Question ${currentIdx + 1} of ${questions.length} (${answeredCount} answered)`}
                showValue
              />

              <Row gap={1}>
                {questions.map((q, idx) => {
                  const fb = instantFeedback[q.id];
                  return (
                    <Button
                      key={q.id}
                      size="sm"
                      variant={
                        idx === currentIdx
                          ? 'primary'
                          : fb || answers[q.id] !== undefined
                          ? 'default'
                          : 'outline'
                      }
                      aria-label={`Jump to question ${idx + 1}`}
                      onClick={() => setCurrentIdx(idx)}
                    >
                      {idx + 1}
                    </Button>
                  );
                })}
              </Row>

              <Card key={currentQuestion.id}>
                <CardHeader>
                  <Row between gap={2}>
                    <Row gap={2}>
                      <Badge tone="primary">
                        {QUESTION_TYPE_LABELS[currentQuestion.question_type] ??
                          currentQuestion.question_type}
                      </Badge>
                      <Badge tone="outline">{currentQuestion.category}</Badge>
                    </Row>
                    <Badge tone="neutral">{currentQuestion.difficulty}</Badge>
                  </Row>
                  <CardTitle>{currentQuestion.prompt}</CardTitle>
                </CardHeader>

                <CardBody>
                  <Stack gap={4}>
                    <blockquote className="ca-quote">{currentQuestion.message_excerpt}</blockquote>

                    <RadioGroup
                      aria-label="Answer choices"
                      value={
                        answers[currentQuestion.id] !== undefined
                          ? String(answers[currentQuestion.id])
                          : ''
                      }
                      onValueChange={(val) => handleSelect(currentQuestion.id, Number(val))}
                    >
                      <Stack gap={2}>
                        {currentQuestion.options.map((option, optIdx) => (
                          <Choice
                            key={optIdx}
                            type="radio"
                            value={String(optIdx)}
                            disabled={quizMode === 'practice' && !!instantFeedback[currentQuestion.id]}
                            title={`${String.fromCharCode(65 + optIdx)}. ${option}`}
                          />
                        ))}
                      </Stack>
                    </RadioGroup>

                    {quizMode === 'practice' && instantFeedback[currentQuestion.id] ? (
                      <Alert
                        tone={instantFeedback[currentQuestion.id].is_correct ? 'success' : 'danger'}
                        title={
                          instantFeedback[currentQuestion.id].is_correct
                            ? 'Correct Answer'
                            : 'Incorrect — Review Explanation'
                        }
                      >
                        <Stack gap={2}>
                          <p className="ui-small">
                            <span className="ui-strong">Right Choice:</span>{' '}
                            {
                              currentQuestion.options[
                                instantFeedback[currentQuestion.id].correct_option_index
                              ]
                            }
                          </p>
                          <p className="ui-small">{instantFeedback[currentQuestion.id].explanation}</p>
                          {instantFeedback[currentQuestion.id].warning_signs.length > 0 ? (
                            <ul className="ca-bullet-list ui-small">
                              {instantFeedback[currentQuestion.id].warning_signs.map((sign, i) => (
                                <li key={i}>{sign}</li>
                              ))}
                            </ul>
                          ) : null}
                          {instantFeedback[currentQuestion.id].related_scam_slug ? (
                            <div>
                              <AppLink
                                to={`/library/${instantFeedback[currentQuestion.id].related_scam_slug}`}
                                className="ui-link ui-small"
                              >
                                Read full guide in Scam Library
                              </AppLink>
                            </div>
                          ) : null}
                        </Stack>
                      </Alert>
                    ) : null}
                    {checkingOne || submitting ? (
                      <PendulumWaveLoader
                        compact
                        label={submitting ? 'Scoring session' : 'Checking answer'}
                      />
                    ) : null}
                  </Stack>
                </CardBody>

                <CardFooter>
                  <Row between gap={3} style={{ width: '100%' }}>
                    <Button
                      variant="ghost"
                      disabled={currentIdx === 0}
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    >
                      Previous
                    </Button>
                    <Row gap={2}>
                      {quizMode === 'practice' && !instantFeedback[currentQuestion.id] ? (
                        <Button
                          variant="default"
                          loading={checkingOne}
                          disabled={answers[currentQuestion.id] === undefined}
                          onClick={handleCheckCurrent}
                        >
                          Check Answer
                        </Button>
                      ) : null}
                      {currentIdx < questions.length - 1 ? (
                        <Button
                          variant={
                            quizMode === 'practice' && instantFeedback[currentQuestion.id]
                              ? 'primary'
                              : 'default'
                          }
                          onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                        >
                          Next Question
                        </Button>
                      ) : null}
                      <Button
                        variant="primary"
                        disabled={!allAnswered}
                        loading={submitting}
                        onClick={handleSubmitQuiz}
                      >
                        {submitting ? 'Scoring...' : 'Finish & View Summary'}
                      </Button>
                    </Row>
                  </Row>
                </CardFooter>
              </Card>
            </Stack>
          ) : null}
        </Stack>
      </Container>
    </PageTransition>
  );
}
