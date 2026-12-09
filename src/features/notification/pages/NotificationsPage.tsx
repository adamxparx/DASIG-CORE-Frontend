import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import type { SelectChangeEvent } from '@mui/material/Select';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logActivity } from '../../activity/api/activityService';
import { ApiError } from '../../../lib/api/client';
import { committeeAlertsService } from '../../alerts/api/committeeAlertsService';
import ExplainOverdueDialog from '../../alerts/components/ExplainOverdueDialog';
import type { CommitteeOverdueAlert } from '../../alerts/types/alerts.types';
import DashboardHeader from '../../dashboard/shared/components/DashboardHeader';
import { notificationService } from '../api/notificationService';
import NotificationDetailDialog from '../components/NotificationDetailDialog';
import NotificationsList from '../components/NotificationsList';
import { routes } from '../../../routes';
import type { NotificationResponse } from '../types/notification.types';
import { isAlertNotification, isUnreadNotification, sortNotifications } from '../utils/notificationDisplay';

interface NotificationsPageProps {
  /** Committee Lead only: show "Add explanation" on Overdue notifications (UC-4.4). */
  canExplainOverdue?: boolean;
}

/**
 * Committee Lead filter for alert notifications: At Risk alerts, or Overdue alerts by explanation status
 * (only Overdue alerts take an explanation).
 */
type AlertFilter = 'all' | 'AT_RISK' | 'OVERDUE' | 'Awaiting explanation' | 'Explained';

const NotificationsPage = ({ canExplainOverdue = false }: NotificationsPageProps) => {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [markingReadId, setMarkingReadId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [overdueByAlertId, setOverdueByAlertId] = useState<Record<number, CommitteeOverdueAlert>>({});
  const [explaining, setExplaining] = useState<CommitteeOverdueAlert | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [explanationFilter, setExplanationFilter] = useState<AlertFilter>('all');
  const [openNotification, setOpenNotification] = useState<NotificationResponse | null>(null);
  const navigate = useNavigate();

  // Explanation status for each Overdue alert, so its notification can show "Add explanation" or "Explained"
  const loadOverdueAlerts = useCallback(() => {
    if (!canExplainOverdue) {
      return;
    }
    committeeAlertsService
      .getOverdue()
      .then((items) => setOverdueByAlertId(Object.fromEntries(items.map((item) => [item.alertId, item]))))
      .catch(() => setOverdueByAlertId({}));
  }, [canExplainOverdue]);

  const loadNotifications = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await notificationService.getAll();
      setNotifications(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load notifications.');
    } finally {
      if (silent) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    }
  }, []);

  // Validation study: page-open event (task start)
  useEffect(() => {
    logActivity('OPEN_NOTIFICATIONS');
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    loadOverdueAlerts();
  }, [loadOverdueAlerts]);

  const handleExplanationSubmitted = async (updated: CommitteeOverdueAlert) => {
    setOverdueByAlertId((prev) => ({ ...prev, [updated.alertId]: updated }));
    setExplaining(null);

    // Explaining an Overdue alert also reads its notification(s), so they no longer count as unread
    const unreadForAlert = notifications.filter(
      (item) => item.alertId === updated.alertId && isUnreadNotification(item.status),
    );
    const results = await Promise.allSettled(
      unreadForAlert.map((item) => notificationService.markAsRead(item.id)),
    );
    const readIds = new Set(
      unreadForAlert.filter((_, index) => results[index].status === 'fulfilled').map((item) => item.id),
    );
    if (readIds.size > 0) {
      setNotifications((prev) =>
        prev.map((item) => (readIds.has(item.id) ? { ...item, status: 'READ' } : item)),
      );
    }

    setSuccessMessage(
      readIds.size > 0
        ? 'Explanation submitted and the notification marked as read. The Admin can now see it on the alert.'
        : 'Explanation submitted. The Admin can now see it on the alert.',
    );
  };

  const handleExplanationFilterChange = (event: SelectChangeEvent) => {
    setExplanationFilter(event.target.value as AlertFilter);
  };

  const sortedNotifications = useMemo(
    () => sortNotifications(notifications),
    [notifications],
  );

  // Committee Lead: keep only At Risk alerts, only Overdue alerts, or Overdue alerts with a given explanation status
  const visibleNotifications = useMemo(() => {
    if (!canExplainOverdue || explanationFilter === 'all') {
      return sortedNotifications;
    }
    return sortedNotifications.filter((item) => {
      if (explanationFilter === 'AT_RISK' || explanationFilter === 'OVERDUE') {
        return item.notificationType === explanationFilter;
      }
      if (item.notificationType !== 'OVERDUE' || item.alertId == null) {
        return false;
      }
      return overdueByAlertId[item.alertId]?.explanationStatus === explanationFilter;
    });
  }, [canExplainOverdue, explanationFilter, overdueByAlertId, sortedNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => isUnreadNotification(item.status)).length,
    [notifications],
  );

  const unreadAlertCount = useMemo(
    () =>
      notifications.filter(
        (item) => isUnreadNotification(item.status) && isAlertNotification(item.notificationType),
      ).length,
    [notifications],
  );

  // Opening a notification shows its details; it stays unread until "Mark as read" (R13)
  const handleOpen = (notification: NotificationResponse) => {
    logActivity('OPEN_NOTIFICATION', `/notifications/${notification.id}`);
    setOpenNotification(notification);
  };

  /** Marks one notification as read; returns whether it succeeded. */
  const handleMarkRead = async (notification: NotificationResponse): Promise<boolean> => {
    if (!isUnreadNotification(notification.status)) {
      return true;
    }

    setMarkingReadId(notification.id);
    setActionError(null);

    try {
      const updated = await notificationService.markAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                status: updated.status,
                message: updated.message,
              }
            : item,
        ),
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Unable to mark notification as read.',
      );
      return false;
    } finally {
      setMarkingReadId(null);
    }
  };

  // Members and Committee Leads each have their own KPI details route
  const handleViewKpi = (notification: NotificationResponse) => {
    const kpiDetailRoute = canExplainOverdue ? routes.tbiManagerKpiDetail : routes.staffKpiDetail;
    navigate(kpiDetailRoute.replace(':id', String(notification.kpiDefinitionId)));
  };

  const openOverdueAlert =
    canExplainOverdue && openNotification?.notificationType === 'OVERDUE' && openNotification.alertId != null
      ? overdueByAlertId[openNotification.alertId]
      : undefined;

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}
      >
        <Box>
          <DashboardHeader
            title="Notifications"
            subtitle="KPI alerts and updates for your organization"
          />
          {!isLoading && unreadCount > 0 && (
            <Stack direction="row" sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
              <Chip label={`${unreadCount} unread`} size="small" color="primary" sx={{ fontWeight: 600 }} />
              {unreadAlertCount > 0 && (
                <Chip
                  label={`${unreadAlertCount} ${unreadAlertCount === 1 ? 'alert needs' : 'alerts need'} attention`}
                  size="small"
                  color="error"
                  sx={{ fontWeight: 600 }}
                />
              )}
            </Stack>
          )}
        </Box>

        <Tooltip title="Refresh notifications">
          <span>
            <IconButton
              onClick={() => {
                void loadNotifications(true);
                loadOverdueAlerts();
              }}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh notifications"
              sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}
            >
              <RefreshOutlinedIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      <Divider />

      {error && <Alert severity="error">{error}</Alert>}

      {canExplainOverdue && !isLoading && notifications.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 240 }, alignSelf: 'flex-start' }}>
          <InputLabel id="explanation-filter-label">Filter by Alert</InputLabel>
          <Select
            labelId="explanation-filter-label"
            id="explanation-filter"
            value={explanationFilter}
            label="Filter by Alert"
            onChange={handleExplanationFilterChange}
            sx={{ borderRadius: 2 }}
          >
            <MenuItem value="all">All notifications</MenuItem>
            <MenuItem value="AT_RISK">At Risk alerts</MenuItem>
            <MenuItem value="OVERDUE">Overdue alerts (all)</MenuItem>
            <MenuItem value="Awaiting explanation">Overdue: needs explanation</MenuItem>
            <MenuItem value="Explained">Overdue: explained</MenuItem>
          </Select>
        </FormControl>
      )}

      <NotificationsList
        notifications={visibleNotifications}
        emptyMessage={
          {
            all: undefined,
            AT_RISK: 'No At Risk alerts.',
            OVERDUE: 'No Overdue alerts.',
            'Awaiting explanation': 'No Overdue notifications need an explanation.',
            Explained: 'No Overdue notifications have been explained yet.',
          }[explanationFilter]
        }
        isLoading={isLoading}
        markingReadId={markingReadId}
        onOpen={handleOpen}
        onMarkRead={(notification) => void handleMarkRead(notification)}
        overdueByAlertId={canExplainOverdue ? overdueByAlertId : undefined}
        onExplain={setExplaining}
      />

      <NotificationDetailDialog
        key={openNotification?.id ?? 'none'}
        notification={openNotification}
        overdueAlert={openOverdueAlert}
        isMarking={openNotification !== null && markingReadId === openNotification.id}
        onClose={() => setOpenNotification(null)}
        onMarkRead={handleMarkRead}
        onViewKpi={handleViewKpi}
        onExplain={setExplaining}
      />

      <ExplainOverdueDialog
        key={explaining?.alertId ?? 'none'}
        alert={explaining}
        onClose={() => setExplaining(null)}
        onSubmitted={(updated) => void handleExplanationSubmitted(updated)}
      />

      <Typography variant="caption" color="text.secondary">
        Click a notification to see its details, then use Mark as read when you are done with it.
      </Typography>

      <Snackbar
        open={!!actionError}
        autoHideDuration={4000}
        onClose={() => setActionError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="error" onClose={() => setActionError(null)} sx={{ borderRadius: 2 }}>
          {actionError}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!successMessage}
        autoHideDuration={4000}
        onClose={() => setSuccessMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" onClose={() => setSuccessMessage(null)} sx={{ borderRadius: 2 }}>
          {successMessage}
        </Alert>
      </Snackbar>
    </Stack>
  );
};

export default NotificationsPage;
