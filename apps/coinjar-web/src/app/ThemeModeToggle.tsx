import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlined from '@mui/icons-material/SettingsBrightnessOutlined';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { styled } from '@mui/material/styles';
import { useUiStore, type ThemeMode } from '@coinjar/budget-state';
import { messages } from './messages';

// Sidebar-specific colours: the group sits on the dark sidebar in both modes.
const SidebarToggleButton = styled(ToggleButton)(({ theme }) => ({
  flex: 1,
  color: theme.palette.sidebar.textMuted,
  borderColor: theme.palette.sidebar.divider,
  '&:hover': { backgroundColor: theme.palette.sidebar.hover },
  '&.Mui-selected, &.Mui-selected:hover': {
    color: theme.palette.sidebar.activeText,
    backgroundColor: theme.palette.sidebar.active,
  },
}));

export function ThemeModeToggle() {
  const themeMode = useUiStore((state) => state.themeMode);
  const setThemeMode = useUiStore((state) => state.setThemeMode);

  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      size="small"
      aria-label={messages.theme.label}
      value={themeMode}
      onChange={(_event, value: ThemeMode | null) => {
        // Clicking the selected button yields null: keep the current mode.
        if (value) setThemeMode(value);
      }}
    >
      <SidebarToggleButton value="light" aria-label={messages.theme.light}>
        <LightModeOutlined fontSize="small" />
      </SidebarToggleButton>
      <SidebarToggleButton value="system" aria-label={messages.theme.system}>
        <SettingsBrightnessOutlined fontSize="small" />
      </SidebarToggleButton>
      <SidebarToggleButton value="dark" aria-label={messages.theme.dark}>
        <DarkModeOutlined fontSize="small" />
      </SidebarToggleButton>
    </ToggleButtonGroup>
  );
}
