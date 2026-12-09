import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PostAddOutlinedIcon from '@mui/icons-material/PostAddOutlined';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import SummarizeOutlinedIcon from '@mui/icons-material/SummarizeOutlined';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import MenuOpenOutlinedIcon from '@mui/icons-material/MenuOpenOutlined';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { routes } from '../../../../routes';
import dasig_logo from '../../../../assets/dasig_logo.svg';
import { tokenStorage } from '../../../auth/utils/tokenStorage';
import { useMsal } from '@azure/msal-react';
import { useUnacknowledgedAlertCount } from '../../../alerts/hooks/useUnacknowledgedAlertCount';
import { useUnreadNotificationCount } from '../../../notification/hooks/useUnreadNotificationCount';
import { useSubmissionBadgeCounts } from '../../../kpisubmission/hooks/useSubmissionBadgeCounts';
import { useDashboardShell } from '../components/DashboardShellContext';
import type { UserRole } from '../types/dashboard.types';

interface DashboardSidebarProps {
  role: UserRole;
}

interface SidebarChildItem {
  key: string;
  label: string;
  path: string;
}

interface SidebarItem {
  key: string;
  label: string;
  icon: ReactElement;
  path?: string;
  children?: SidebarChildItem[];
}

interface TutorialStep {
  label: string;
  title: string;
  points: string[];
}

const tutorialStepsByRole: Record<UserRole, TutorialStep[]> = {
  DASIG_ADMIN: [
    {
      label: 'Welcome',
      title: 'Welcome to DASIG-CORE',
      points: [
        "This short tutorial walks you through the main things you can do as an admin.",
        "Use Next and Back to move through the steps, or Skip to close it at any time.",
        "You can reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
    {
      label: 'Track KPIs',
      title: 'Track KPIs from the Dashboard',
      points: [
        "The Admin Dashboard lists every KPI defined for the consortium.",
        "Switch between the Active KPIs and Archived KPIs tabs to see either group.",
        "Use the search box and the organization/status filters to narrow the list down.",
      ],
    },
    {
      label: 'Create a KPI',
      title: 'Create a New KPI',
      points: [
        "From the Active KPIs tab, click Create KPI.",
        "Fill in the name, description, target value, deadline, and owning organization.",
        "Save the form to add it to the active list, where progress will be tracked automatically.",
      ],
    },
    {
      label: 'Manage Users',
      title: 'Manage Users, Organizations & Committees',
      points: [
        "Open User Administration in the sidebar to expand its submenu.",
        "Use Users to add or edit accounts, Organizations to manage consortium units, and Committees to manage committee records.",
      ],
    },
    {
      label: 'Alerts',
      title: 'Review Alerts',
      points: [
        "Open Alerts to see items flagged for your attention across the consortium.",
        "Acknowledge an alert once it's handled — the badge count on the sidebar updates automatically.",
      ],
    },
    {
      label: 'Reports',
      title: 'Generate Reports',
      points: [
        "Open Report Generation to export consortium-wide KPI performance reports.",
        "These reports are useful for sharing progress with stakeholders outside the platform.",
      ],
    },
    {
      label: 'Done',
      title: "You're all set",
      points: [
        "That covers the core admin workflow: tracking KPIs, managing users, handling alerts, and generating reports.",
        "Reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
  ],
  TBI_MANAGER: [
    {
      label: 'Welcome',
      title: 'Welcome to DASIG-CORE',
      points: [
        "This short tutorial walks you through the main things you can do as a Committee Lead.",
        "Use Next and Back to move through the steps, or Skip to close it at any time.",
        "You can reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
    {
      label: 'Track KPIs',
      title: 'Track Your Committee’s KPIs',
      points: [
        "The Committee KPI Dashboard lists the KPIs assigned to your committee.",
        "Review each KPI's progress toward its target and deadline at a glance.",
      ],
    },
    {
      label: 'Update KPI Progress',
      title: 'Submit an Official KPI Entry',
      points: [
        "Open Update KPI Progress, choose the assigned KPI and reporting period, then enter the value achieved.",
        "If a member has already submitted an internal value for that period, it's pre-filled for you to confirm or adjust.",
        "Your submission is saved as an approved official final contribution for Admin dashboards and reports.",
      ],
    },
    {
      label: 'Review Members',
      title: 'Review Member Submissions',
      points: [
        "Open Submission History to see your committee's full submission log.",
        "Pending member (Staff) submissions can be approved to count as official progress, or returned with feedback for correction.",
      ],
    },
    {
      label: 'Notifications',
      title: 'Stay on Top of Deadlines',
      points: [
        "Open Notifications for KPI alerts and updates on your committee's assigned KPIs.",
      ],
    },
    {
      label: 'Done',
      title: "You're all set",
      points: [
        "That covers the core Committee Lead workflow: tracking assigned KPIs, submitting official entries, and reviewing member submissions.",
        "Reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
  ],
  STAFF: [
    {
      label: 'Welcome',
      title: 'Welcome to DASIG-CORE',
      points: [
        "This short tutorial walks you through the main things you can do as a Member.",
        "Use Next and Back to move through the steps, or Skip to close it at any time.",
        "You can reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
    {
      label: 'Track KPIs',
      title: 'Track Your Assigned KPIs',
      points: [
        "The Organization KPI Dashboard lists the KPIs assigned to you.",
        "Review each KPI's progress toward its target and deadline to help stay on top of submissions.",
      ],
    },
    {
      label: 'Update KPI Progress',
      title: 'Submit a KPI Entry',
      points: [
        "Open Update KPI Progress, choose the assigned KPI and reporting period, then enter the value you achieved.",
        "You can attach supporting documents and add notes before submitting.",
        "Your submission starts as Pending — a Committee Lead will review it before it counts as official progress.",
      ],
    },
    {
      label: 'Submission History',
      title: 'Track Your Submission Status',
      points: [
        "Open Submission History to see the status of everything you've submitted.",
        "If a submission is returned, open it to read the Committee Lead's feedback and resubmit with corrections.",
      ],
    },
    {
      label: 'Notifications',
      title: 'Stay on Top of Deadlines',
      points: [
        "Open Notifications for KPI alerts and updates on your assigned KPIs.",
      ],
    },
    {
      label: 'Done',
      title: "You're all set",
      points: [
        "That covers the core Member workflow: tracking assigned KPIs, submitting entries, and following up on review feedback.",
        "Reopen this tutorial anytime from Quick Guide in the sidebar.",
      ],
    },
  ],
};

const adminPaths: Record<string, string> = {
  dashboard: routes.adminDashboard,
  users: routes.adminUsers,
  organizations: routes.adminOrganizations,
  committees: routes.adminCommittees,
  alerts: routes.adminAlerts,
  reports: routes.adminReports,
};

const roleMenus: Record<UserRole, SidebarItem[]> = {
  DASIG_ADMIN: [
    { key: 'dashboard', label: 'Admin Dashboard', icon: <SpaceDashboardOutlinedIcon />, path: adminPaths.dashboard },
    {
      key: 'user-admin',
      label: 'User Administration',
      icon: <ManageAccountsOutlinedIcon />,
      children: [
        { key: 'users', label: 'Users', path: adminPaths.users },
        { key: 'organizations', label: 'Organizations', path: adminPaths.organizations },
        { key: 'committees', label: 'Committees', path: adminPaths.committees },
      ],
    },
    { key: 'alerts', label: 'Alerts', icon: <CampaignOutlinedIcon /> },
    { key: 'reports', label: 'Report Generation', icon: <SummarizeOutlinedIcon /> },
    { key: 'guide', label: 'Quick Guide', icon: <HelpOutlineOutlinedIcon /> },
  ],
  TBI_MANAGER: [
    { key: 'dashboard', label: 'Committee Lead Dashboard', icon: <SpaceDashboardOutlinedIcon /> },
    { key: 'notifications', label: 'Notifications', icon: <NotificationsOutlinedIcon /> },
    { key: 'submit', label: 'Update KPI Progress', icon: <PostAddOutlinedIcon /> },
    { key: 'history', label: 'Submission History', icon: <AssignmentTurnedInOutlinedIcon /> },
    { key: 'guide', label: 'Quick Guide', icon: <HelpOutlineOutlinedIcon /> },
  ],
  STAFF: [
    { key: 'dashboard', label: 'Member Dashboard', icon: <SpaceDashboardOutlinedIcon /> },
    { key: 'notifications', label: 'Notifications', icon: <NotificationsOutlinedIcon /> },
    { key: 'submit', label: 'Update KPI Progress', icon: <PostAddOutlinedIcon /> },
    { key: 'history', label: 'Submission History', icon: <AssignmentTurnedInOutlinedIcon /> },
    { key: 'guide', label: 'Quick Guide', icon: <HelpOutlineOutlinedIcon /> },
  ],
};

const staffPaths: Record<string, string> = {
  dashboard: routes.staffDashboard,
  notifications: routes.staffNotifications,
  submit: routes.staffSubmitKpi,
  history: routes.staffSubmissionHistory,
};

const tbiPaths: Record<string, string> = {
  dashboard: routes.tbiManagerDashboard,
  notifications: routes.tbiManagerNotifications,
  submit: routes.tbiManagerSubmitKpi,
  history: routes.tbiManagerSubmissionHistory,
};

const CloseButton = () => {
  const { toggleSidebar } = useDashboardShell();

  return (
    <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
      <IconButton
        onClick={toggleSidebar}
        size="small"
        sx={{ color: 'rgba(255,255,255,0.75)', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.12)' } }}
      >
        <ArrowBackOutlinedIcon fontSize="small" />
      </IconButton>
    </Box>
  );
};

function isItemSelected(pathname: string, item: SidebarItem): boolean {
  if (!item.path) {
    return false;
  }

  if (item.path === routes.adminDashboard || item.path === routes.staffDashboard || item.path === routes.tbiManagerDashboard) {
    return pathname === item.path;
  }

  return pathname === item.path || pathname.startsWith(`${item.path}/`);
}

// Role-specific sidebar background colours (using existing theme colours)
const roleAccent: Record<UserRole, { main: string; dark: string; label: string }> = {
  DASIG_ADMIN: { main: '#426ef0', dark: '#2f55c7', label: 'Admin' },
  TBI_MANAGER: { main: '#7C3AED', dark: '#5b28b0', label: 'Committee Lead' },
  STAFF: { main: '#059669', dark: '#047350', label: 'Member' },
};

const RailLogo = ({ color }: { color: string }) => {
  const { toggleSidebar } = useDashboardShell();
  const [hovered, setHovered] = useState(false);

  return (
    <Tooltip title="Expand sidebar" placement="right">
      <IconButton
        onClick={toggleSidebar}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        size="small"
        aria-label="Expand sidebar"
        sx={{
          width: 44,
          height: 44,
          borderRadius: 2,
          bgcolor: '#ffffff',
          border: '2.5px solid rgba(255,255,255,0.95)',
          boxShadow: '0 0 0 4px rgba(255,255,255,0.25), 0 4px 16px rgba(0,0,0,0.25)',
          color,
          p: 0,
          transition: 'all 0.2s ease',
          '&:hover': {
            color,
            bgcolor: '#ffffff',
          },
        }}
      >
        {hovered ? (
          <MenuOpenOutlinedIcon sx={{ fontSize: 24 }} />
        ) : (
          <Box
            component="img"
            src={dasig_logo}
            alt="DASIG Logo"
            sx={{ width: 38, height: 38, objectFit: 'contain', borderRadius: 1 }}
          />
        )}
      </IconButton>
    </Tooltip>
  );
};

const DashboardSidebar = ({ role }: DashboardSidebarProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { sidebarOpen, toggleSidebar, setMobileOpen } = useDashboardShell();
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const expanded = isDesktop ? sidebarOpen : true;
  const isRail = !expanded;
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [guideDialogOpen, setGuideDialogOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const showNotificationBadge = role === 'STAFF' || role === 'TBI_MANAGER';
  const { unreadCount } = useUnreadNotificationCount(showNotificationBadge);
  const showAlertBadge = role === 'DASIG_ADMIN';
  const { unacknowledgedCount } = useUnacknowledgedAlertCount(showAlertBadge);
  const { pendingCount, unreadReviewCount } = useSubmissionBadgeCounts(role);
  const submissionHistoryBadgeCount =
    role === 'TBI_MANAGER' ? pendingCount : role === 'STAFF' ? unreadReviewCount : 0;

  const accent = roleAccent[role];
  const tutorialSteps = tutorialStepsByRole[role] ?? [];
  const currentTutorialStep = tutorialSteps[tutorialStep] ?? tutorialSteps[0];

  const pathByKey =
    role === 'DASIG_ADMIN' ? adminPaths : role === 'STAFF' ? staffPaths : tbiPaths;

  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    roleMenus[role].forEach((item) => {
      if (item.children) {
        const hasActiveChild = item.children.some(
          (child) => pathname === child.path || pathname.startsWith(`${child.path}/`)
        );
        if (hasActiveChild) {
          initial[item.key] = true;
        }
      }
    });
    return initial;
  });

  const menuItems = roleMenus[role].map((item) => {
    if (item.children) {
      return item;
    }
    return {
      ...item,
      path: item.path ?? pathByKey[item.key],
    };
  });

  const closeMobileDrawer = () => {
    if (!isDesktop) {
      setMobileOpen(false);
    }
  };

  const { instance, accounts } = useMsal();

  const handleLogout = () => {
    setLogoutDialogOpen(false);
    
    // 1. Clear local application storage
    tokenStorage.clear();
    
    // 2. Clear Microsoft session if user logged in via Entra ID
    if (accounts.length > 0) {
      instance.logoutRedirect({
        postLogoutRedirectUri: window.location.origin + routes.auth,
      });
    } else {
      // Standard logout redirect for non-Microsoft users
      navigate(routes.auth, { replace: true });
    }
  };

  const handleNavClick = (item: SidebarItem) => {
    if (item.key === 'guide') {
      setTutorialStep(0);
      setGuideDialogOpen(true);
      closeMobileDrawer();
      return;
    }
    if (item.children) {
      if (isRail) {
        toggleSidebar();
        return;
      }
      setExpandedMenus((prev) => ({
        ...prev,
        [item.key]: !prev[item.key],
      }));
      return;
    }
    const target = item.path;
    if (target) {
      navigate(target);
      closeMobileDrawer();
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        bgcolor: accent.main,
        border: 'none',
      }}
    >
      {/* ── Header ── */}
      {isRail ? (
        <Box
          sx={{
            py: 3,
            px: 0,
            display: 'flex',
            justifyContent: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          <RailLogo color={accent.main} />
        </Box>
      ) : (
        <Box
          sx={{
            p: 3,
            pb: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.75,
            borderBottom: '1px solid rgba(255,255,255,0.15)',
            position: 'relative',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: '#ffffff',
                  border: '2.5px solid rgba(255,255,255,0.95)',
                  boxShadow: '0 0 0 4px rgba(255,255,255,0.25), 0 4px 16px rgba(0,0,0,0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Box
                  component="img"
                  src={dasig_logo}
                  alt="DASIG Logo"
                  sx={{
                    width: 38,
                    height: 38,
                    objectFit: 'contain',
                    borderRadius: 1,
                  }}
                />
              </Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 800, letterSpacing: '0.25px', color: '#fff' }}
              >
                DASIG-CORE
              </Typography>
            </Box>
            <CloseButton />
          </Box>

          {/* Subtitle */}
          <Box sx={{ pl: 0.25 }}>
            <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}>
              Consortium KPI Platform
            </Typography>
          </Box>
        </Box>
      )}

      {/* ── Nav items ── */}
      <List sx={{ px: isRail ? 1 : 1.5, py: 1.5, flexGrow: 1, overflowY: 'auto' }}>
        {menuItems.map((item) => {
          const hasChildren = !!item.children;
          const isExpanded = !!expandedMenus[item.key];

          const iconNode = (
            <ListItemIcon
              sx={{
                minWidth: isRail ? 0 : 38,
                color: 'inherit',
                justifyContent: 'center',
              }}
            >
              {item.key === 'notifications' && showNotificationBadge ? (
                <Badge
                  badgeContent={unreadCount}
                  color="error"
                  invisible={unreadCount === 0}
                  max={99}
                >
                  {item.icon}
                </Badge>
              ) : item.key === 'alerts' && showAlertBadge ? (
                <Badge
                  badgeContent={unacknowledgedCount}
                  color="error"
                  invisible={unacknowledgedCount === 0}
                  overlap="circular"
                  max={99}
                  sx={{
                    '& .MuiBadge-badge': {
                      boxShadow: '0 0 0 2px #fff',
                    },
                  }}
                >
                  {item.icon}
                </Badge>
              ) : item.key === 'history' && submissionHistoryBadgeCount > 0 ? (
                <Badge
                  badgeContent={submissionHistoryBadgeCount}
                  color="error"
                  max={99}
                  sx={{
                    '& .MuiBadge-badge': {
                      boxShadow: '0 0 0 2px #fff',
                    },
                  }}
                >
                  {item.icon}
                </Badge>
              ) : (
                item.icon
              )}
            </ListItemIcon>
          );

          const buttonNode = (
            <ListItemButton
              selected={!hasChildren && isItemSelected(pathname, item)}
              onClick={() => handleNavClick(item)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                justifyContent: isRail ? 'center' : 'flex-start',
                color: 'rgba(255,255,255,0.85)',
                '& .MuiListItemIcon-root': { color: 'rgba(255,255,255,0.75)' },
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.12)',
                  color: '#fff',
                  '& .MuiListItemIcon-root': { color: '#fff' },
                },
                '&.Mui-selected': {
                  bgcolor: 'rgba(255,255,255,0.22)',
                  color: '#fff',
                  fontWeight: 700,
                  '& .MuiListItemIcon-root': { color: '#fff' },
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.28)',
                  },
                },
              }}
            >
              {iconNode}
              {!isRail && <ListItemText primary={item.label} />}
              {!isRail && hasChildren && (isExpanded ? <ExpandLess /> : <ExpandMore />)}
            </ListItemButton>
          );

          return (
            <Box key={item.key}>
              {isRail ? (
                <Tooltip title={item.label} placement="right">
                  {buttonNode}
                </Tooltip>
              ) : (
                buttonNode
              )}

              {!isRail && hasChildren && item.children && (
                <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding sx={{ pl: 2.5 }}>
                    {item.children.map((child) => {
                      const isChildSelected = pathname === child.path || pathname.startsWith(`${child.path}/`);
                      return (
                        <ListItemButton
                          key={child.key}
                          selected={isChildSelected}
                          onClick={() => {
                            navigate(child.path);
                            closeMobileDrawer();
                          }}
                          sx={{
                            borderRadius: 2,
                            mb: 0.5,
                            py: 0.75,
                            color: 'rgba(255,255,255,0.75)',
                            '&:hover': {
                              bgcolor: 'rgba(255,255,255,0.08)',
                              color: '#fff',
                            },
                            '&.Mui-selected': {
                              bgcolor: 'rgba(255,255,255,0.18)',
                              color: '#fff',
                              fontWeight: 700,
                              '&:hover': {
                                bgcolor: 'rgba(255,255,255,0.24)',
                              },
                            },
                          }}
                        >
                          <ListItemText 
                            primary={
                              <Typography sx={{ fontSize: '0.875rem', fontWeight: isChildSelected ? 600 : 400 }}>
                                {child.label}
                              </Typography>
                            } 
                          />
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Collapse>
              )}
            </Box>
          );
        })}
      </List>

      {/* ── Logout ── */}
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.15)' }} />
      <List sx={{ p: isRail ? 1 : 1.5 }}>
        <Tooltip title="Logout" placement="right">
          <ListItemButton
            sx={{
              borderRadius: 2,
              justifyContent: isRail ? 'center' : 'flex-start',
              color: 'rgba(255,255,255,0.8)',
              '& .MuiListItemIcon-root': { color: 'rgba(255,255,255,0.7)' },
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.12)',
                color: '#fff',
                '& .MuiListItemIcon-root': { color: '#fff' },
              },
            }}
            onClick={() => setLogoutDialogOpen(true)}
          >
            <ListItemIcon sx={{ minWidth: isRail ? 0 : 38, justifyContent: 'center' }}>
              <LogoutOutlinedIcon />
            </ListItemIcon>
            {!isRail && <ListItemText primary="Logout" />}
          </ListItemButton>
        </Tooltip>
      </List>

      {/* ── Logout dialog ── */}
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3.5,
              p: 1.5,
              boxShadow: '0px 8px 32px rgba(0, 0, 0, 0.08)',
              maxWidth: 400,
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '1.25rem', pb: 1, color: '#1A1C1E' }}>
          Confirm Logout
        </DialogTitle>
        <DialogContent sx={{ pb: 2 }}>
          <DialogContentText sx={{ color: 'text.secondary', fontSize: '0.95rem' }}>
            Are you sure you want to log out? You will need to sign back in to access your dashboard.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 1, gap: 1.5 }}>
          <Button
            onClick={() => setLogoutDialogOpen(false)}
            sx={{
              color: '#5F6368',
              fontWeight: 600,
              textTransform: 'none',
              fontSize: '0.9rem',
              '&:hover': { bgcolor: 'transparent', color: '#1A1C1E' },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleLogout}
            variant="contained"
            sx={{
              bgcolor: '#D93025',
              color: '#fff',
              fontWeight: 600,
              px: 3,
              py: 0.75,
              borderRadius: '24px',
              textTransform: 'none',
              fontSize: '0.9rem',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#B8251B', boxShadow: 'none' },
            }}
          >
            Logout
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Quick Guide tutorial dialog ── */}
      <Dialog
        open={guideDialogOpen}
        onClose={() => setGuideDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3.5,
              p: 1.5,
              boxShadow: '0px 8px 32px rgba(0, 0, 0, 0.08)',
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: '1.25rem', pb: 1, color: '#1A1C1E' }}>
          Quick Guide
        </DialogTitle>
        <DialogContent sx={{ pb: 2 }}>
          <Stepper activeStep={tutorialStep} alternativeLabel sx={{ mb: 3 }}>
            {tutorialSteps.map((step) => (
              <Step key={step.label}>
                <StepLabel
                  sx={{
                    '& .MuiStepLabel-label': { fontSize: '0.7rem' },
                    '& .MuiStepLabel-label.Mui-active': { color: accent.main, fontWeight: 700 },
                    '& .MuiStepIcon-root.Mui-active': { color: accent.main },
                    '& .MuiStepIcon-root.Mui-completed': { color: accent.main },
                  }}
                >
                  {step.label}
                </StepLabel>
              </Step>
            ))}
          </Stepper>

          <Typography sx={{ fontWeight: 700, fontSize: '1.05rem', color: '#1A1C1E', mb: 1 }}>
            {currentTutorialStep?.title}
          </Typography>
          <List sx={{ py: 0, listStyleType: 'disc', pl: 3 }}>
            {currentTutorialStep?.points.map((point) => (
              <Box component="li" key={point} sx={{ display: 'list-item', mb: 0.75 }}>
                <Typography sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>{point}</Typography>
              </Box>
            ))}
          </List>
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 1, justifyContent: 'space-between' }}>
          <Button
            onClick={() => setGuideDialogOpen(false)}
            sx={{
              color: '#5F6368',
              fontWeight: 600,
              textTransform: 'none',
              fontSize: '0.9rem',
              '&:hover': { bgcolor: 'transparent', color: '#1A1C1E' },
            }}
          >
            Skip
          </Button>
          <Stack direction="row" spacing={1.5}>
            <Button
              onClick={() => setTutorialStep((step) => step - 1)}
              disabled={tutorialStep === 0}
              sx={{
                color: accent.main,
                fontWeight: 600,
                textTransform: 'none',
                fontSize: '0.9rem',
              }}
            >
              Back
            </Button>
            <Button
              onClick={() => {
                if (tutorialStep === tutorialSteps.length - 1) {
                  setGuideDialogOpen(false);
                  return;
                }
                setTutorialStep((step) => step + 1);
              }}
              variant="contained"
              sx={{
                bgcolor: accent.main,
                color: '#fff',
                fontWeight: 600,
                px: 3,
                py: 0.75,
                borderRadius: '24px',
                textTransform: 'none',
                fontSize: '0.9rem',
                boxShadow: 'none',
                '&:hover': { bgcolor: accent.dark, boxShadow: 'none' },
              }}
            >
              {tutorialStep === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default DashboardSidebar;

