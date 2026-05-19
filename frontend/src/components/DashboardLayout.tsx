'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { notificationAPI } from '@/lib/api';
import {
  Box, Drawer, AppBar, Toolbar, Typography, IconButton,
  List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Avatar, Menu, MenuItem, Divider, Badge, Chip, Tooltip,
  useMediaQuery, useTheme,
} from '@mui/material';
import {
  Menu as MenuIcon, Dashboard as DashboardIcon,
  TrackChanges as GoalIcon, CheckCircle as CheckInIcon,
  People as PeopleIcon,
  EventNote as CycleIcon, History as AuditIcon,
  BarChart as AnalyticsIcon, Notifications as NotifyIcon,
  Logout as LogoutIcon, Warning as EscalationIcon,
  KeyboardArrowRight as ArrowIcon,
} from '@mui/icons-material';

const DRAWER_WIDTH = 250;

interface NavItem { label: string; path: string; icon: React.ReactNode; }

const NAV_ITEMS: Record<string, NavItem[]> = {
  EMPLOYEE: [
    { label: 'Dashboard', path: '/employee/dashboard', icon: <DashboardIcon /> },
    { label: 'My Goals', path: '/employee/goals/create', icon: <GoalIcon /> },
    { label: 'Q1 Check-in', path: '/employee/checkin/Q1', icon: <CheckInIcon /> },
    { label: 'Q2 Check-in', path: '/employee/checkin/Q2', icon: <CheckInIcon /> },
    { label: 'Q3 Check-in', path: '/employee/checkin/Q3', icon: <CheckInIcon /> },
    { label: 'Q4 Annual', path: '/employee/checkin/Q4_ANNUAL', icon: <CheckInIcon /> },
  ],
  MANAGER: [
    { label: 'Dashboard', path: '/manager/dashboard', icon: <DashboardIcon /> },
    { label: 'Check-ins', path: '/manager/checkin', icon: <CheckInIcon /> },
  ],
  ADMIN: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: <DashboardIcon /> },
    { label: 'Cycles', path: '/admin/cycles', icon: <CycleIcon /> },
    { label: 'Users', path: '/admin/users', icon: <PeopleIcon /> },
    { label: 'Audit Log', path: '/admin/audit-log', icon: <AuditIcon /> },
    { label: 'Escalations', path: '/admin/escalations', icon: <EscalationIcon /> },
    { label: 'Analytics', path: '/admin/analytics', icon: <AnalyticsIcon /> },
  ],
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    notificationAPI.getAll(true)
      .then(({ data }) => setUnreadCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
  }, [pathname]);

  if (!user) return null;

  const navItems = NAV_ITEMS[user.role] || [];
  const roleColor = user.role === 'ADMIN' ? '#FF3CAC' : user.role === 'MANAGER' ? '#FFAB00' : '#00F0FF';

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Logo */}
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{
          width: 36, height: 36, borderRadius: 1.5, flexShrink: 0,
          background: 'linear-gradient(135deg, #00F0FF 0%, #FF3CAC 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1rem', fontWeight: 800,
        }}>
          ⚡
        </Box>
        <Box>
          <Typography sx={{
            fontFamily: '"Sora"', fontWeight: 800, fontSize: '0.95rem',
            lineHeight: 1.2, letterSpacing: '-0.02em',
          }}>
            AtomQuest
          </Typography>
          <Typography className="mono" sx={{
            fontSize: '0.58rem', color: 'text.secondary',
            letterSpacing: '0.1em', textTransform: 'uppercase',
          }}>
            v1.0 portal
          </Typography>
        </Box>
      </Box>

      <Box sx={{ mx: 2, mb: 1 }}>
        <Divider sx={{ borderColor: 'rgba(107,122,141,0.06)' }} />
      </Box>

      {/* Role badge */}
      <Box sx={{ px: 2.5, mb: 2 }}>
        <Typography className="label" sx={{ mb: 0.8, fontSize: '0.6rem' }}>
          NAVIGATION
        </Typography>
      </Box>

      {/* Nav Items */}
      <List sx={{ flex: 1, px: 1.5, py: 0 }}>
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <ListItem key={item.path + item.label} disablePadding sx={{ mb: 0.3 }}>
              <ListItemButton
                onClick={() => { router.push(item.path); if (isMobile) setMobileOpen(false); }}
                sx={{
                  borderRadius: 1.5, px: 2, py: 1,
                  transition: 'all 0.2s cubic-bezier(0.4,0,0.2,1)',
                  ...(isActive ? {
                    background: `${roleColor}08`,
                    borderLeft: `2px solid ${roleColor}`,
                    '& .MuiListItemIcon-root': { color: roleColor },
                    '& .MuiListItemText-primary': { fontWeight: 600, color: '#E8ECF1' },
                  } : {
                    borderLeft: '2px solid transparent',
                    '&:hover': { background: 'rgba(107,122,141,0.04)', borderLeftColor: 'rgba(107,122,141,0.15)' },
                  }),
                }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: 'text.secondary', '& svg': { fontSize: '1.1rem' } }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontSize: '0.82rem', letterSpacing: '0.01em' }}
                />
                {isActive && <ArrowIcon sx={{ fontSize: '0.9rem', color: roleColor, opacity: 0.6 }} />}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      {/* User Card */}
      <Box sx={{ p: 2 }}>
        <Box sx={{
          p: 1.5, borderRadius: 2,
          background: 'rgba(107,122,141,0.03)',
          border: '1px solid rgba(107,122,141,0.06)',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{
              width: 32, height: 32, fontSize: '0.7rem', fontWeight: 700,
              fontFamily: '"Sora"',
              background: `linear-gradient(135deg, ${roleColor}, ${roleColor}66)`,
              color: user.role === 'MANAGER' ? '#07080C' : '#07080C',
            }}>
              {user.name.split(' ').map(n => n[0]).join('')}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{
                fontSize: '0.78rem', fontWeight: 600,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                {user.name}
              </Typography>
              <Chip
                label={user.role}
                size="small"
                sx={{
                  height: 18, fontSize: '0.55rem', fontWeight: 700,
                  fontFamily: '"JetBrains Mono"', letterSpacing: '0.08em',
                  background: `${roleColor}12`, color: roleColor,
                  border: `1px solid ${roleColor}25`,
                }}
              />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isMobile ? (
          <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
          >
            {drawer}
          </Drawer>
        ) : (
          <Drawer variant="permanent" sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }} open>
            {drawer}
          </Drawer>
        )}
      </Box>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ gap: 1, minHeight: { xs: 56 } }}>
            {isMobile && (
              <IconButton color="inherit" onClick={() => setMobileOpen(true)} edge="start">
                <MenuIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1 }} />

            <Tooltip title="Notifications">
              <IconButton size="small" sx={{ color: 'text.secondary' }}>
                <Badge badgeContent={unreadCount} color="error"
                  sx={{ '& .MuiBadge-badge': { fontSize: '0.6rem', minWidth: 16, height: 16 } }}>
                  <NotifyIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small">
              <Avatar sx={{
                width: 30, height: 30, fontSize: '0.65rem', fontWeight: 700,
                fontFamily: '"Sora"',
                background: `linear-gradient(135deg, ${roleColor}, ${roleColor}66)`,
                color: '#07080C',
              }}>
                {user.name.split(' ').map(n => n[0]).join('')}
              </Avatar>
            </IconButton>

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem disabled>
                <Typography className="mono" variant="body2" sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                  {user.email}
                </Typography>
              </MenuItem>
              <Divider />
              <MenuItem onClick={() => { logout(); router.push('/login'); setAnchorEl(null); }}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                <Typography sx={{ fontSize: '0.85rem' }}>Logout</Typography>
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" className="mesh-bg-2" sx={{
          flex: 1, p: { xs: 2, sm: 3 },
          maxWidth: 1400, width: '100%', mx: 'auto',
        }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
