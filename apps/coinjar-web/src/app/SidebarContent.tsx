import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined';
import GridOnOutlined from '@mui/icons-material/GridOnOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';
import { MonthSwitcher } from '@coinjar/shared-ui';
import { addMonths, formatMonthLabel } from '@coinjar/shared-util';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { env } from '../env';
import { messages } from './messages';
import { ThemeModeToggle } from './ThemeModeToggle';

const NavItem = styled(NavLink)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  width: '100%',
  padding: theme.spacing(0.875, 1.5),
  borderRadius: theme.shape.borderRadius,
  color: theme.palette.sidebar.text,
  textDecoration: 'none',
  fontSize: theme.typography.body2.fontSize,
  '&:hover': { backgroundColor: theme.palette.sidebar.hover },
  '&:focus-visible': {
    outline: `2px solid ${theme.palette.primary.light}`,
    outlineOffset: 2,
  },
  '&[aria-current="page"]': {
    color: theme.palette.sidebar.activeText,
    backgroundColor: theme.palette.sidebar.active,
    fontWeight: 600,
    // Active marker in the primary colour, readable on the dark sidebar.
    boxShadow: `inset 3px 0 0 ${theme.palette.primary.light}`,
  },
  '& svg': { flexShrink: 0 },
}));

interface NavLinkItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface SidebarContentProps {
  month: string;
  /** Called after navigation, so a mobile drawer can close itself. */
  onNavigate?: () => void;
}

export function SidebarContent({ month, onNavigate }: SidebarContentProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const year = month.slice(0, 4);

  const monthLinks: NavLinkItem[] = [
    {
      to: `/month/${month}`,
      label: messages.nav.dashboard,
      icon: <SpaceDashboardOutlined fontSize="small" />,
      end: true,
    },
    {
      to: `/month/${month}/transactions`,
      label: messages.nav.transactions,
      icon: <ReceiptLongOutlined fontSize="small" />,
    },
    {
      to: `/month/${month}/grid`,
      label: messages.nav.grid,
      icon: <GridOnOutlined fontSize="small" />,
    },
    {
      to: `/month/${month}/plan`,
      label: messages.nav.plan,
      icon: <EventNoteOutlined fontSize="small" />,
    },
  ];
  const otherLinks: NavLinkItem[] = [
    {
      to: `/year/${year}`,
      label: messages.nav.year,
      icon: <BarChartOutlined fontSize="small" />,
    },
    {
      to: '/categories',
      label: messages.nav.categories,
      icon: <CategoryOutlined fontSize="small" />,
    },
  ];

  // Switching month keeps the current view (e.g. transactions); views without
  // a month (year, categories) land on the dashboard of the new month.
  function goToMonth(target: string) {
    const inMonthView = pathname.startsWith(`/month/${month}`);
    const rest = inMonthView ? pathname.slice(`/month/${month}`.length) : '';
    void navigate(`/month/${target}${rest}`);
    onNavigate?.();
  }

  function renderLinks(links: NavLinkItem[]) {
    return links.map((link) => (
      <ListItem key={link.to} disablePadding>
        <NavItem to={link.to} end={link.end} onClick={onNavigate}>
          {link.icon}
          {link.label}
        </NavItem>
      </ListItem>
    ));
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 2,
        p: 2,
        bgcolor: 'sidebar.background',
        color: 'sidebar.text',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1 }}>
        {/* The source image is a small jar centred on a large canvas: crop to it. */}
        <Box
          sx={{
            position: 'relative',
            width: 36,
            height: 36,
            flexShrink: 0,
            overflow: 'hidden',
            borderRadius: 1,
          }}
        >
          <Box
            component="img"
            src="/logo-no-title.jpeg"
            alt=""
            sx={{
              position: 'absolute',
              width: 71,
              top: -13,
              left: -17.5,
              maxWidth: 'none',
            }}
          />
        </Box>
        <Typography variant="h6" component="span">
          {messages.appName}
        </Typography>
      </Box>

      <MonthSwitcher
        label={formatMonthLabel(month)}
        previousLabel={messages.month.previous}
        nextLabel={messages.month.next}
        onPrevious={() => goToMonth(addMonths(month, -1))}
        onNext={() => goToMonth(addMonths(month, 1))}
      />

      <Box component="nav" aria-label={messages.navLabel} sx={{ flex: 1 }}>
        <List disablePadding sx={{ display: 'grid', gap: 0.5 }}>
          {renderLinks(monthLinks)}
        </List>
        <Divider sx={{ my: 1.5, borderColor: 'sidebar.divider' }} />
        <List disablePadding sx={{ display: 'grid', gap: 0.5 }}>
          {renderLinks(otherLinks)}
        </List>
      </Box>

      {env.VITE_ENABLE_MSW ? (
        <Typography
          variant="caption"
          sx={{ px: 0.5, color: 'sidebar.textMuted' }}
        >
          {messages.demoNotice}
        </Typography>
      ) : null}

      <ThemeModeToggle />
    </Box>
  );
}
