import { useState, type ReactNode } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { UnfoldMore as UnfoldMoreIcon } from '../icons';
import { Close as CloseIcon } from '../icons';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { ChevronLeft as ChevronLeftIcon } from '../icons';
import { ChevronRight as ChevronRightIcon } from '../icons';

export interface SidebarItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: number | string;
  disabled?: boolean;
}

export interface SidebarSection {
  title?: string;
  items: SidebarItem[];
}

export interface SidebarProps {
  sections: SidebarSection[];
  value: string;
  onChange: (id: string) => void;
  header?: ReactNode;
  footer?: ReactNode;
  user?: { name: string; email?: string; avatar?: string };
  width?: number | string;
  /** Shows a close button in the header, for the full-screen phone menu. */
  onClose?: () => void;
  collapsedWidth?: number;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Items in the menu that opens from the user block, such as Sign out. */
  userMenu?: { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean }[];
}

/** Poly Sidebar: groups, icons, badges, signed-in user and an icons-only collapsed mode. */
export function Sidebar({
  sections,
  value,
  onChange,
  header,
  footer,
  user,
  width = 280,
  collapsedWidth = 68,
  collapsed = false,
  onCollapsedChange,
  userMenu,
  onClose,
}: SidebarProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  return (
    <Box
      component="nav"
      aria-label="Sidebar"
      sx={{
        width: collapsed ? collapsedWidth : width,
        transition: (t) => t.transitions.create('width', { duration: 180 }),
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRight: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {(header || onCollapsedChange || onClose) && (
        <Box
          sx={{
            px: collapsed ? 1.5 : 2,
            py: 2,
            minHeight: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: 1,
          }}
        >
          {header && !collapsed && <Box sx={{ minWidth: 0, flex: 1 }}>{header}</Box>}
          {onCollapsedChange && (
            <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
              <IconButton size="small" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => onCollapsedChange(!collapsed)}>
                {collapsed ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          )}
          {onClose && (
            <IconButton aria-label="Close menu" onClick={onClose} edge="end">
              <CloseIcon />
            </IconButton>
          )}
        </Box>
      )}

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, pb: 2 }}>
        {sections.map((section, i) => (
          <Box key={section.title ?? i} sx={{ mt: i === 0 ? 0 : 2 }}>
            {section.title && !collapsed && (
              <Typography variant="caption" sx={{ px: 1.5, color: 'text.secondary', fontWeight: 500 }}>
                {section.title}
              </Typography>
            )}
            <List dense disablePadding sx={{ mt: 0.5, display: 'grid', gap: 0.25 }}>
              {section.items.map((item) => {
                const selected = item.id === value;
                const button = (
                  <ListItemButton
                    key={item.id}
                    selected={selected}
                    disabled={item.disabled}
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => onChange(item.id)}
                    sx={{
                      minHeight: 36,
                      px: 1.5,
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      color: selected ? 'text.primary' : 'text.secondary',
                      '&:hover': { color: 'text.primary' },
                    }}
                  >
                    {item.icon && (
                      <ListItemIcon
                        sx={{ minWidth: collapsed ? 0 : 32, color: 'inherit', '& svg': { fontSize: 20 } }}
                      >
                        {item.icon}
                      </ListItemIcon>
                    )}
                    {!collapsed && (
                      <ListItemText
                        primary={item.label}
                        slotProps={{ primary: { variant: 'body2', noWrap: true, sx: { fontWeight: selected ? 600 : 500 } } }}
                      />
                    )}
                    {!collapsed && item.badge !== undefined && (
                      <Chip
                        size="small"
                        label={item.badge}
                        color={typeof item.badge === 'string' ? 'primary' : 'default'}
                        variant={typeof item.badge === 'string' ? 'filled' : 'outlined'}
                        sx={{ ml: 1, height: 20, '& .MuiChip-label': { px: 0.75 } }}
                      />
                    )}
                  </ListItemButton>
                );
                return collapsed ? (
                  <Tooltip key={item.id} title={item.label} placement="right">
                    {button}
                  </Tooltip>
                ) : (
                  button
                );
              })}
            </List>
          </Box>
        ))}
      </Box>

      {footer && !collapsed && <Box sx={{ px: 2, pb: 2 }}>{footer}</Box>}

      {user && (
        <Box sx={{ borderTop: 1, borderColor: 'divider', p: 1 }}>
          <Tooltip title={collapsed ? user.name : ''} placement="right">
            <ButtonBase
              id="sidebar-user"
              aria-label={userMenu?.length ? `Account: ${user.name}` : undefined}
              aria-haspopup={userMenu?.length ? 'menu' : undefined}
              aria-controls={menuAnchor ? 'sidebar-user-menu' : undefined}
              aria-expanded={menuAnchor ? 'true' : undefined}
              disabled={!userMenu?.length}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              sx={{
                width: '100%',
                p: 0.5,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                textAlign: 'left',
                justifyContent: collapsed ? 'center' : 'flex-start',
                '&:hover': { bgcolor: 'action.hover' },
                '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main' },
              }}
            >
              <Avatar src={user.avatar} alt={user.name} sx={{ width: 32, height: 32, fontSize: 14, fontWeight: 600, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                {user.name[0]?.toUpperCase()}
              </Avatar>
              {!collapsed && (
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                    {user.name}
                  </Typography>
                  {user.email && (
                    <Typography variant="caption" noWrap component="div" sx={{ color: 'text.secondary' }}>
                      {user.email}
                    </Typography>
                  )}
                </Box>
              )}
              {!collapsed && !!userMenu?.length && <UnfoldMoreIcon fontSize="small" sx={{ color: 'text.secondary' }} />}
            </ButtonBase>
          </Tooltip>
          {!!userMenu?.length && (
            <Menu
              id="sidebar-user-menu"
              anchorEl={menuAnchor}
              open={!!menuAnchor}
              onClose={() => setMenuAnchor(null)}
              anchorOrigin={{ vertical: 'top', horizontal: collapsed ? 'right' : 'left' }}
              transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
              slotProps={{ paper: { sx: { minWidth: 220, mt: -1 } }, list: { 'aria-labelledby': 'sidebar-user' } }}
            >
              {userMenu.map((m) => (
                <MenuItem
                  key={m.label}
                  onClick={() => {
                    setMenuAnchor(null);
                    m.onClick();
                  }}
                  sx={{ color: m.danger ? 'error.main' : undefined }}
                >
                  {m.icon && <ListItemIcon sx={{ color: 'inherit', '& svg': { fontSize: 18 } }}>{m.icon}</ListItemIcon>}
                  <ListItemText slotProps={{ primary: { variant: 'body2' } }}>{m.label}</ListItemText>
                </MenuItem>
              ))}
            </Menu>
          )}
        </Box>
      )}
    </Box>
  );
}
