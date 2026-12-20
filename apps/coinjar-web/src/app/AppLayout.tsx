import MenuIcon from '@mui/icons-material/Menu';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import { toMonthKey } from '@coinjar/shared-util';
import { useState } from 'react';
import { Outlet, useParams } from 'react-router';
import { messages } from './messages';
import { SidebarContent } from './SidebarContent';

const SIDEBAR_WIDTH = 248;

export function AppLayout() {
  // The selected month lives in the URL (CLAUDE.md section 7), not in a store.
  // Views without a month (year, categories) fall back to the current one.
  const { month = toMonthKey(new Date()) } = useParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <Link
        href="#main"
        sx={{
          position: 'absolute',
          left: 8,
          top: -48,
          zIndex: 'tooltip',
          bgcolor: 'background.paper',
          p: 1,
          borderRadius: 1,
          '&:focus': { top: 8 },
        }}
      >
        {messages.skipToContent}
      </Link>

      {/* Permanent sidebar on desktop, temporary drawer on small screens. */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            border: 0,
            bgcolor: 'sidebar.background',
          },
        }}
      >
        <SidebarContent month={month} />
      </Drawer>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{ root: { keepMounted: true } }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            border: 0,
            bgcolor: 'sidebar.background',
          },
        }}
      >
        <SidebarContent month={month} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <IconButton
          aria-label={messages.openMenu}
          onClick={() => setMobileOpen(true)}
          sx={{ display: { md: 'none' }, m: 1 }}
        >
          <MenuIcon />
        </IconButton>
        <Box
          component="main"
          id="main"
          tabIndex={-1}
          sx={{ p: { xs: 2, md: 4 }, outline: 'none' }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
