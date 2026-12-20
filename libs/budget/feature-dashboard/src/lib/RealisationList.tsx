import type { CategoryRealisation, CategoryType } from '@coinjar/shared-domain';
import { CategoryProgressRow } from '@coinjar/shared-ui';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { messages } from './messages';

interface RealisationListProps {
  rows: readonly CategoryRealisation[];
  type: CategoryType;
}

// A row with nothing planned and nothing spent says nothing: leave it out.
const hasData = (row: CategoryRealisation) =>
  row.planned !== 0 || row.actual !== 0;

export function RealisationList({ rows, type }: RealisationListProps) {
  const [expanded, setExpanded] = useState<readonly string[]>([]);
  const visible = rows.filter((row) => row.type === type && hasData(row));

  if (visible.length === 0) return null;

  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : [...current, id],
    );

  return (
    <Stack component="section" aria-label={messages.sections[type]} spacing={1}>
      <Typography variant="h6" component="h2">
        {messages.sections[type]}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {visible.map((row) => {
          const children = row.children.filter(hasData);
          const isOpen = expanded.includes(row.categoryId);
          return (
            <li key={row.categoryId}>
              <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1 }}>
                <Box sx={{ width: 34, pt: 0.75, flexShrink: 0 }}>
                  {children.length > 0 ? (
                    <IconButton
                      size="small"
                      aria-expanded={isOpen}
                      aria-label={
                        isOpen
                          ? messages.collapse(row.name)
                          : messages.expand(row.name)
                      }
                      onClick={() => toggle(row.categoryId)}
                    >
                      {isOpen ? (
                        <ExpandLess fontSize="small" />
                      ) : (
                        <ExpandMore fontSize="small" />
                      )}
                    </IconButton>
                  ) : null}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <CategoryProgressRow
                    name={row.name}
                    planned={row.planned}
                    actual={row.actual}
                    type={type}
                  />
                  <Collapse in={isOpen} unmountOnExit>
                    <Box sx={{ pl: 3 }}>
                      {children.map((child) => (
                        <CategoryProgressRow
                          key={child.categoryId}
                          name={child.name}
                          planned={child.planned}
                          actual={child.actual}
                          type={type}
                        />
                      ))}
                    </Box>
                  </Collapse>
                </Box>
              </Stack>
            </li>
          );
        })}
      </Box>
    </Stack>
  );
}
