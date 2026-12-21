import { reportError } from '@coinjar/shared-util';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { messages } from './messages';

/** Shown by the router when a route throws while loading or rendering. */
export function RouteErrorPage() {
  const error = useRouteError();

  useEffect(() => {
    // A 4xx response from the router is not an app failure, only real errors go to monitoring.
    if (!isRouteErrorResponse(error)) {
      reportError(error);
    }
  }, [error]);

  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }} role="alert">
      <Typography variant="h4" component="h1">
        {messages.error.title}
      </Typography>
      <Typography>{messages.error.body}</Typography>
      <Stack direction="row" spacing={1}>
        <Button variant="contained" onClick={() => window.location.reload()}>
          {messages.error.retry}
        </Button>
        <Button component={Link} to="/" variant="outlined">
          {messages.error.backHome}
        </Button>
      </Stack>
    </Stack>
  );
}
