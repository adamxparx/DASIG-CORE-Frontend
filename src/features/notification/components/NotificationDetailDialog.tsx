import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CommitteeOverdueAlert } from '../../alerts/types/alerts.types';
import { notificationService } from '../api/notificationService';
import type { NotificationDetailResponse, NotificationResponse } from '../types/notification.types';
import {
  formatNotificationDate,
  formatNotificationDateTime,
  formatNotificationTypeLabel,
  getDaysLeftLabel,
  getNotificationTypeColor,
  isUnreadNotification,
} from '../utils/notificationDisplay';

interface NotificationDetailDialogProps {
  /** The notification to show; null keeps the dialog closed. */
  notification: NotificationResponse | null;
  /** Committee Lead only: the Overdue alert behind this notification, for its explanation. */
  overdueAlert?: CommitteeOverdueAlert;
  isMarking: boolean;
  onClose: () => void;
  /** Marks the notification as read; the dialog closes when this resolves to true. */
  onMarkRead: (notification: NotificationResponse) => Promise<boolean>;
  onViewKpi: (notification: NotificationResponse) => void;
  onExplain?: (alert: CommitteeOverdueAlert) => void;
}

const DetailRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.25, sm: 2 }}>
    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, minWidth: 130 }}>
      {label}
    </Typography>
    <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
  </Stack>
);

/**
 * Details of one notification (R13): opening a notification shows its details without marking it as read;
 * "Mark as read" is a separate action.
 */
const NotificationDetailDialog = ({
  notification,
  overdueAlert,
  isMarking,
  onClose,
  onMarkRead,
  onViewKpi,
  onExplain,
}: NotificationDetailDialogProps) => {
  const [detail, setDetail] = useState<NotificationDetailResponse | null>(null);
  // The parent remounts this dialog per notification (key), so loading starts true when one is open
  const [isLoadingDetail, setIsLoadingDetail] = useState(notification !== null);

  // KPI description and organization come from the notification's detail endpoint
  useEffect(() => {
    if (!notification) {
      return;
    }
    let cancelled = false;
    notificationService
      .getById(notification.id)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [notification]);

  if (!notification) {
    return null;
  }

  const unread = isUnreadNotification(notification.status);
  const daysLeft = getDaysLeftLabel(notification.deadline);

  const handleMarkRead = async () => {
    const marked = await onMarkRead(notification);
    if (marked) {
      onClose();
    }
  };

  return (
    <Dialog
      open
      onClose={isMarking ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Chip
            label={formatNotificationTypeLabel(notification.notificationType)}
            size="small"
            color={getNotificationTypeColor(notification.notificationType)}
            sx={{ fontWeight: 700 }}
          />
          <Chip
            label={unread ? 'Unread' : 'Read'}
            size="small"
            variant="outlined"
            color={unread ? 'primary' : 'default'}
            sx={{ fontWeight: 600 }}
          />
        </Stack>
        <Typography variant="h6" sx={{ fontWeight: 700, mt: 1.25, lineHeight: 1.3 }}>
          {notification.kpiName}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={1.75}>
          <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.6 }}>
            {notification.message}
          </Typography>

          <Divider />

          <DetailRow label="KPI description">
            {isLoadingDetail ? (
              <Skeleton variant="text" width="80%" />
            ) : (
              <Typography variant="body2">{detail?.kpiDescription || '—'}</Typography>
            )}
          </DetailRow>
          <DetailRow label="Organization">
            {isLoadingDetail ? (
              <Skeleton variant="text" width="50%" />
            ) : (
              <Typography variant="body2">{detail?.organizationName || '—'}</Typography>
            )}
          </DetailRow>
          <DetailRow label="Deadline">
            <Typography variant="body2">
              {formatNotificationDate(notification.deadline)}
              {daysLeft && (
                <Box component="span" sx={{ color: 'text.secondary' }}>
                  {' '}({daysLeft})
                </Box>
              )}
            </Typography>
          </DetailRow>
          <DetailRow label="Received">
            <Typography variant="body2">{formatNotificationDateTime(notification.createdAt)}</Typography>
          </DetailRow>

          {/* Committee Lead: explanation of an Overdue alert (UC-4.4) */}
          {overdueAlert && (
            <DetailRow label="Explanation">
              {overdueAlert.explanationStatus === 'Explained' ? (
                <Stack spacing={0.75}>
                  <Chip
                    label="Explained"
                    size="small"
                    color="success"
                    variant="outlined"
                    sx={{ fontWeight: 600, alignSelf: 'flex-start' }}
                  />
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {overdueAlert.explanation}
                  </Typography>
                </Stack>
              ) : (
                <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <Typography variant="body2" color="text.secondary">
                    Awaiting your explanation for the Admin.
                  </Typography>
                  <Button
                    onClick={() => {
                      onClose();
                      onExplain?.(overdueAlert);
                    }}
                    variant="contained"
                    size="small"
                    sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, boxShadow: 'none' }}
                  >
                    Add explanation
                  </Button>
                </Stack>
              )}
            </DetailRow>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1, gap: 1, flexWrap: 'wrap' }}>
        <Button
          onClick={() => onViewKpi(notification)}
          disabled={isMarking}
          sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, mr: 'auto' }}
        >
          View KPI details
        </Button>
        <Button
          onClick={onClose}
          disabled={isMarking}
          variant="outlined"
          sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, px: 2.5, borderColor: 'divider', color: 'text.primary' }}
        >
          Close
        </Button>
        {unread && (
          <Button
            onClick={() => void handleMarkRead()}
            disabled={isMarking}
            variant="contained"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, px: 2.5, boxShadow: 'none' }}
          >
            {isMarking ? <CircularProgress size={22} color="inherit" /> : 'Mark as read'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default NotificationDetailDialog;
