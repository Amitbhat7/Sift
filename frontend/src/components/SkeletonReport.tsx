import { Card, CardBody, CardHeader, Grid, Skeleton, Stack } from './ui';

export function SkeletonReport() {
  return (
    <Stack gap={6} aria-label="Analyzing submission">
      <Card>
        <CardHeader>
          <Skeleton style={{ height: '1.5rem', width: '12rem' }} />
          <Skeleton style={{ height: '1rem', width: '70%' }} />
        </CardHeader>
        <CardBody>
          <Stack gap={3}>
            <Skeleton style={{ height: '1rem', width: '90%' }} />
            <Skeleton style={{ height: '3.5rem', width: '100%' }} />
          </Stack>
        </CardBody>
      </Card>

      <Grid min="18rem">
        <Stack gap={3}>
          <Skeleton style={{ height: '1.25rem', width: '14rem' }} />
          <Skeleton style={{ height: '8rem', width: '100%' }} />
        </Stack>
        <Stack gap={3}>
          <Skeleton style={{ height: '1.25rem', width: '14rem' }} />
          <Skeleton style={{ height: '8rem', width: '100%' }} />
        </Stack>
      </Grid>
    </Stack>
  );
}
