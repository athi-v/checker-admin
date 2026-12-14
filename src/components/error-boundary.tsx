import { Component, type ErrorInfo, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { ErrorOutlineOutlined as ErrorOutlineIcon } from './poly/icons';
import { EmptyState } from './poly/components/empty-state';

interface Props {
  children: ReactNode;
  onHome?: () => void;
}

/** Catches a crash in one page so the app shows a way back instead of a blank screen. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <Box sx={{ p: 4, maxWidth: 560, mx: 'auto' }}>
        <EmptyState
          icon={<ErrorOutlineIcon />}
          title="Something went wrong on this page"
          description={`Try again, or reload the app. (${this.state.error.message})`}
          action={
            <Stack direction="row" spacing={1}>
              <Button variant="contained" onClick={() => this.setState({ error: null })}>
                Try again
              </Button>
              <Button variant="outlined" onClick={() => location.reload()}>
                Reload
              </Button>
              {this.props.onHome && (
                <Button
                  onClick={() => {
                    this.setState({ error: null });
                    this.props.onHome?.();
                  }}
                >
                  Dashboard
                </Button>
              )}
            </Stack>
          }
        />
      </Box>
    );
  }
}
