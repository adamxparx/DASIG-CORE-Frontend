import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { logActivity } from '../../../activity/api/activityService';
import { kpiSubmissionService } from '../../api/kpiSubmissionService';
import type { AssignableKpi, KpiSubmissionResponse, SubmissionDocumentResponse, SubmissionReviewStatus } from '../../types/kpiSubmission.types';
import { TableSkeleton } from '../../../shared/components';
import RejectionFeedbackPanel from '../../shared/components/RejectionFeedbackPanel';
import SubmissionReviewBadge from '../../shared/components/SubmissionReviewBadge';

const PAGE_SIZE = 6;

const DOWNLOAD_DOCUMENT_FALLBACK = 'Unable to download this document. Please try again later.';
const PREVIEW_DOCUMENT_FALLBACK = 'Unable to preview this document. Please try again later.';

const getFriendlyDocumentErrorMessage = (err: unknown, fallback: string) => {
  if (!(err instanceof Error) || !err.message || err.message === 'Internal Server Error' || err.message.startsWith('{')) {
    return fallback;
  }

  return err.message === DOWNLOAD_DOCUMENT_FALLBACK ? fallback : err.message;
};

const inputFieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    bgcolor: '#fff',
    fontSize: '0.875rem',
    '& fieldset': { borderColor: '#E2E5EC' },
    '&:hover fieldset': { borderColor: '#D1D5DB' },
    '&.Mui-focused fieldset': { borderColor: '#A5B4FC' },
  },
};

const tableHeaderCellSx = {
  color: '#6B7280',
  fontSize: '0.8125rem',
  fontWeight: 600,
  borderBottom: '1px solid #E5E7EB',
  py: 1.75,
  px: 2.5,
  whiteSpace: 'nowrap',
  bgcolor: '#F9FAFB',
};

const tableBodyCellSx = {
  py: 2.25,
  px: 2.5,
  borderBottom: '1px solid #EEF0F4',
  fontSize: '0.875rem',
  color: '#374151',
};

const outlinedActionButtonSx = {
  textTransform: 'none',
  borderRadius: 2,
  borderColor: '#E2E5EC',
  color: '#374151',
  bgcolor: '#fff',
  fontWeight: 500,
  fontSize: '0.875rem',
  px: 2,
  py: 0.85,
  boxShadow: 'none',
  '&:hover': {
    borderColor: '#D1D5DB',
    bgcolor: '#FAFBFC',
    boxShadow: 'none',
  },
};

const primaryActionButtonSx = {
  textTransform: 'none',
  borderRadius: 2,
  bgcolor: '#6366F1',
  color: '#fff',
  fontWeight: 500,
  fontSize: '0.875rem',
  px: 2,
  py: 0.85,
  boxShadow: 'none',
  '&:hover': {
    bgcolor: '#5558E3',
    boxShadow: 'none',
  },
};

const sectionLabelSx = {
  fontWeight: 700,
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  color: '#6B7280',
  lineHeight: 1.6,
};

const formatSubmissionReference = (submission: Pick<KpiSubmissionResponse, 'id' | 'referenceCode'>) =>
  submission.referenceCode ?? String(submission.id);
const formatDisplayDate = (rawDate: string) =>
  new Date(rawDate).toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' });
const formatSubmittedValue = (value: number) =>
  value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDisplayDateTime = (rawDate: string) =>
  new Date(rawDate).toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
const formatSubmissionDateTime = (submissionDate: string, createdAt: string) => {
  const submittedDate = formatDisplayDate(submissionDate);
  const submittedTime = new Date(createdAt).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${submittedDate}, ${submittedTime}`;
};
const compareBySubmissionDateTimeDesc = (a: KpiSubmissionResponse, b: KpiSubmissionResponse) => {
  const dateComparison = b.submissionDate.localeCompare(a.submissionDate);
  if (dateComparison !== 0) return dateComparison;
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
};

const mapStatus = (status: string) => {
  if (status === 'COMPLETED') {
    return { label: 'Completed', bg: '#DDF4E8', color: '#14945F', achievementColor: '#14945F' };
  }
  if (status === 'ON_TRACK') {
    return { label: 'On Track', bg: '#DDF4E8', color: '#14945F', achievementColor: '#14945F' };
  }
  if (status === 'AT_RISK') {
    return { label: 'At Risk', bg: '#FFF1D6', color: '#B06000', achievementColor: '#D97706' };
  }
  return { label: 'Overdue', bg: '#FFE2E2', color: '#C62828', achievementColor: '#DC2626' };
};

const StaffSubmissionHistoryPage = () => {
  const [search, setSearch] = useState('');
  const [selectedReviewStatus, setSelectedReviewStatus] = useState<'ALL' | SubmissionReviewStatus>('ALL');
  const [selectedKpiName, setSelectedKpiName] = useState<'ALL' | string>('ALL');
  const [submissions, setSubmissions] = useState<KpiSubmissionResponse[]>([]);
  const [assignableKpis, setAssignableKpis] = useState<AssignableKpi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<KpiSubmissionResponse | null>(null);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [newlyReviewedIds, setNewlyReviewedIds] = useState<Set<number>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast;
    if (!toast) return;
    setToastMessage(toast);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [submissionData, assignableData] = await Promise.all([
        kpiSubmissionService.getSubmissions(),
        kpiSubmissionService.getAssignableKpis(),
      ]);
      setSubmissions(submissionData);
      setAssignableKpis(assignableData);

      const unviewedIds = submissionData
        .filter(
          (s) =>
            s.memberViewed === false &&
            (s.reviewStatus === 'APPROVED' || s.reviewStatus === 'REJECTED')
        )
        .map((s) => s.id);

      if (unviewedIds.length > 0) {
        setNewlyReviewedIds((prev) => new Set([...prev, ...unviewedIds]));
        void kpiSubmissionService.markSubmissionsAsViewed(unviewedIds);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submission history.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Validation study: page-open event (task start)
  useEffect(() => {
    logActivity('OPEN_SUBMISSION_HISTORY');
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const assignableById = useMemo(() => {
    return new Map(assignableKpis.map((item) => [item.id, item]));
  }, [assignableKpis]);

  const kpiOptions = useMemo(() => ['ALL', ...new Set(submissions.map((item) => item.kpiName))], [submissions]);

  const filteredSubmissions = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    return submissions.filter((submission) => {
      if (selectedReviewStatus !== 'ALL' && submission.reviewStatus !== selectedReviewStatus) {
        return false;
      }

      if (selectedKpiName !== 'ALL' && submission.kpiName !== selectedKpiName) {
        return false;
      }

      if (!normalized) {
        return true;
      }

      return (
        submission.kpiName.toLowerCase().includes(normalized) ||
        formatSubmissionReference(submission).toLowerCase().includes(normalized) ||
        submission.reportingPeriod.toLowerCase().includes(normalized)
      );
    }).sort(compareBySubmissionDateTimeDesc);
  }, [search, selectedReviewStatus, selectedKpiName, submissions]);

  const totalPages = Math.max(1, Math.ceil(filteredSubmissions.length / PAGE_SIZE));
  const pagedSubmissions = filteredSubmissions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const selectedKpiMeta = selectedSubmission
    ? assignableById.get(selectedSubmission.kpiDefinitionId) ?? null
    : null;

  const handleExportCsv = () => {
    const header = ['reference', 'kpiName', 'deadline', 'submittedValue', 'unit', 'targetValue', 'status', 'submittedAt'];
    const rows = filteredSubmissions.map((submission) => {
      const kpiMeta = assignableById.get(submission.kpiDefinitionId);
      return [
        formatSubmissionReference(submission),
        submission.kpiName,
        kpiMeta?.deadline ? formatDisplayDate(kpiMeta.deadline) : '',
        String(submission.submittedValue),
        kpiMeta?.unit ?? '',
        String(kpiMeta?.targetValue ?? ''),
        mapStatus(submission.performanceStatus).label,
        formatSubmissionDateTime(submission.submissionDate, submission.createdAt),
      ];
    });

    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'submission-history.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadDocumentBlob = useCallback(async (document: SubmissionDocumentResponse) => {
    const blob = await kpiSubmissionService.downloadDocument(document.id);
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = document.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleDocumentPreview = useCallback(async (document: SubmissionDocumentResponse) => {
    setDocumentError(null);
    setIsDocumentLoading(true);
    const previewWindow = window.open('', '_blank');

    if (!previewWindow) {
      setDocumentError('Unable to open preview. Please allow pop-ups for this site.');
      setIsDocumentLoading(false);
      return;
    }
    previewWindow.opener = null;

    try {
      const blob = await kpiSubmissionService.downloadDocument(document.id);
      const url = URL.createObjectURL(blob);
      previewWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      previewWindow.close();
      setDocumentError(getFriendlyDocumentErrorMessage(err, PREVIEW_DOCUMENT_FALLBACK));
    } finally {
      setIsDocumentLoading(false);
    }
  }, []);

  const handleDocumentDownload = useCallback(async (document: SubmissionDocumentResponse) => {
    setDocumentError(null);
    setIsDocumentLoading(true);
    try {
      await downloadDocumentBlob(document);
    } catch (err) {
      setDocumentError(getFriendlyDocumentErrorMessage(err, DOWNLOAD_DOCUMENT_FALLBACK));
    } finally {
      setIsDocumentLoading(false);
    }
  }, [downloadDocumentBlob]);

  const handleDownloadAllDocuments = useCallback(async () => {
    if (!selectedSubmission || selectedSubmission.documents.length === 0) {
      return;
    }

    setDocumentError(null);
    setIsDocumentLoading(true);
    try {
      for (const document of selectedSubmission.documents) {
        await downloadDocumentBlob(document);
      }
    } catch (err) {
      setDocumentError(getFriendlyDocumentErrorMessage(err, 'Unable to download supporting documents. Please try again later.'));
    } finally {
      setIsDocumentLoading(false);
    }
  }, [downloadDocumentBlob, selectedSubmission]);

  const handleCloseDetails = useCallback(() => {
    setDocumentError(null);
    setSelectedSubmission(null);
  }, []);

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: '#F7F8FB' }}>
        <Box sx={{ flex: 1, p: { xs: 2, md: 3.5, lg: 4 } }}>
          <Stack spacing={3} sx={{ maxWidth: 1280, mx: 'auto' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
              <Box>
                <Typography
                  variant="h4"
                  sx={{ fontWeight: 700, color: '#111827', fontSize: { xs: '1.65rem', md: '1.85rem' }, lineHeight: 1.2 }}
                >
                  My Submission History
                </Typography>
                <Typography variant="body2" sx={{ color: '#6B7280', mt: 0.75, lineHeight: 1.6 }}>
                  View and track the status of your past KPI submissions.
                </Typography>
              </Box>

              <Stack direction="row" spacing={1.25} sx={{ flexShrink: 0 }}>
                <Button
                  variant="outlined"
                  startIcon={<DownloadOutlinedIcon sx={{ fontSize: 18 }} />}
                  onClick={handleExportCsv}
                  sx={outlinedActionButtonSx}
                >
                  Export CSV
                </Button>
                <Button
                  variant="contained"
                  startIcon={<RefreshOutlinedIcon sx={{ fontSize: 18 }} />}
                  onClick={() => void loadData()}
                  sx={primaryActionButtonSx}
                >
                  Refresh
                </Button>
              </Stack>
            </Stack>

            {newlyReviewedIds.size > 0 && (
              <Alert
                severity="info"
                sx={{
                  borderRadius: 2.5,
                  bgcolor: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                  color: '#1E40AF',
                  '& .MuiAlert-icon': { color: '#3B82F6' },
                  fontWeight: 500,
                }}
              >
                You have {newlyReviewedIds.size} submission{newlyReviewedIds.size > 1 ? 's' : ''} with recent review decisions from your Committee Lead.
              </Alert>
            )}

            <Paper
              elevation={0}
              sx={{ border: '1px solid #E2E5EC', borderRadius: 2.5, p: { xs: 1.5, md: 2 }, bgcolor: '#fff' }}
            >
              <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ alignItems: { lg: 'center' } }}>
                <TextField
                  placeholder="Search by ID, KPI, or Period..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  fullWidth
                  sx={{ flex: 1.4, ...inputFieldSx }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ color: '#9BA1AE', fontSize: 20 }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  select
                  value={selectedReviewStatus}
                  onChange={(event) => setSelectedReviewStatus(event.target.value as 'ALL' | SubmissionReviewStatus)}
                  sx={{ minWidth: { xs: '100%', lg: 150 }, ...inputFieldSx }}
                >
                  {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((status) => (
                    <MenuItem key={status} value={status}>
                      {status === 'ALL' ? 'All Reviews' : status.charAt(0) + status.slice(1).toLowerCase()}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  value={selectedKpiName}
                  onChange={(event) => setSelectedKpiName(event.target.value)}
                  sx={{ minWidth: { xs: '100%', lg: 160 }, ...inputFieldSx }}
                >
                  {kpiOptions.map((kpiName) => (
                    <MenuItem key={kpiName} value={kpiName}>
                      {kpiName === 'ALL' ? 'All KPIs' : kpiName}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Paper>

            {isLoading ? (
              <TableSkeleton
                rows={5}
                columns={5}
                headers={['Reference', 'KPI Name', 'Submitted Value', 'Review', 'Submitted At']}
                showPagination
              />
            ) : (
              <Paper
                elevation={0}
                sx={{
                  border: '1px solid #E2E5EC',
                  borderRadius: 3,
                  overflow: 'hidden',
                  bgcolor: '#fff',
                  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                }}
              >
                {error && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }}>{error}</Alert>}

                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        {['Reference', 'KPI Name', 'Submitted Value', 'Review', 'Submitted At'].map((header) => (
                          <TableCell key={header} sx={tableHeaderCellSx}>
                            {header}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedSubmissions.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} sx={{ borderBottom: 0 }}>
                            <Typography sx={{ textAlign: 'center', py: 4, color: '#9BA1AE', lineHeight: 1.6 }}>
                              No submission records found.
                            </Typography>
                          </TableCell>
                        </TableRow>
                      )}

                      {pagedSubmissions.map((submission) => {
                        const kpiMeta = assignableById.get(submission.kpiDefinitionId);
                        return (
                          <TableRow
                            key={submission.id}
                            hover
                            onClick={() => {
                              setSelectedSubmission(submission);
                              logActivity('OPEN_SUBMISSION_DETAIL', `/submissions/${submission.id}`);
                            }}
                            sx={{
                              cursor: 'pointer',
                              transition: 'background-color 0.15s ease',
                              '&:hover': { bgcolor: '#FAFBFD' },
                              '&:last-child td': { borderBottom: 0 },
                            }}
                          >
                          <TableCell sx={{ ...tableBodyCellSx, fontWeight: 600, color: '#111827' }}>
                            {formatSubmissionReference(submission)}
                          </TableCell>
                          <TableCell sx={{ ...tableBodyCellSx, color: '#374151' }}>{submission.kpiName}</TableCell>
                          <TableCell sx={tableBodyCellSx}>
                            <Typography sx={{ fontWeight: 700, lineHeight: 1.4, color: '#111827', fontSize: '0.875rem' }}>
                              {formatSubmittedValue(submission.submittedValue)}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.5 }}>
                              {kpiMeta?.unit ?? 'units'}
                            </Typography>
                          </TableCell>
                          <TableCell sx={tableBodyCellSx}>
                            {newlyReviewedIds.has(submission.id) || submission.memberViewed === false ? (
                              <Tooltip title="Recently reviewed by Committee Lead" arrow placement="top">
                                <Badge
                                  variant="dot"
                                  color="error"
                                  overlap="circular"
                                  sx={{
                                    '& .MuiBadge-badge': {
                                      bgcolor: '#EF4444',
                                      boxShadow: '0 0 0 2px #fff',
                                      top: 2,
                                      right: 2,
                                      width: 8,
                                      height: 8,
                                      minWidth: 8,
                                      borderRadius: '50%',
                                    },
                                  }}
                                >
                                  <SubmissionReviewBadge status={submission.reviewStatus} />
                                </Badge>
                              </Tooltip>
                            ) : (
                              <SubmissionReviewBadge status={submission.reviewStatus} />
                            )}
                          </TableCell>
                          <TableCell sx={{ ...tableBodyCellSx, color: '#6B7280' }}>
                            {formatDisplayDate(submission.submissionDate)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <Divider sx={{ borderColor: '#EEF0F4' }} />

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ px: 2.5, py: 2, justifyContent: 'space-between', alignItems: 'center' }}
              >
                <Typography variant="body2" sx={{ color: '#9BA1AE', fontSize: '0.8125rem', lineHeight: 1.6 }}>
                  Showing {pagedSubmissions.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1} to{' '}
                  {Math.min(currentPage * PAGE_SIZE, filteredSubmissions.length)} of {filteredSubmissions.length} entries
                </Typography>

                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Button
                    size="small"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((page) => page - 1)}
                    sx={{
                      textTransform: 'none',
                      minWidth: 72,
                      px: 1.5,
                      py: 0.65,
                      borderRadius: 1.5,
                      border: '1px solid #E2E5EC',
                      color: currentPage === 1 ? '#C4C9D4' : '#6B7280',
                      fontWeight: 500,
                      fontSize: '0.8125rem',
                      bgcolor: '#fff',
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#F9FAFB', boxShadow: 'none' },
                    }}
                  >
                    Previous
                  </Button>

                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                    <Button
                      key={pageNumber}
                      size="small"
                      onClick={() => setCurrentPage(pageNumber)}
                      sx={{
                        minWidth: 34,
                        width: 34,
                        height: 34,
                        p: 0,
                        borderRadius: 1.5,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '0.8125rem',
                        color: currentPage === pageNumber ? '#fff' : '#6B7280',
                        bgcolor: currentPage === pageNumber ? '#6366F1' : '#fff',
                        border: currentPage === pageNumber ? 'none' : '1px solid #E2E5EC',
                        boxShadow: 'none',
                        '&:hover': {
                          bgcolor: currentPage === pageNumber ? '#5558E3' : '#F9FAFB',
                          boxShadow: 'none',
                        },
                      }}
                    >
                      {pageNumber}
                    </Button>
                  ))}

                  <Button
                    size="small"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((page) => page + 1)}
                    sx={{
                      textTransform: 'none',
                      minWidth: 60,
                      px: 1.5,
                      py: 0.65,
                      borderRadius: 1.5,
                      border: '1px solid #E2E5EC',
                      color: currentPage === totalPages ? '#C4C9D4' : '#6B7280',
                      fontWeight: 500,
                      fontSize: '0.8125rem',
                      bgcolor: '#fff',
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#F9FAFB', boxShadow: 'none' },
                    }}
                  >
                    Next
                  </Button>
                </Stack>
              </Stack>
            </Paper>
            )}
          </Stack>
        </Box>

        <Typography
          variant="caption"
          sx={{
            textAlign: 'center',
            color: '#9BA1AE',
            py: 2.5,
            px: 2,
            fontSize: '0.75rem',
            lineHeight: 1.6,
          }}
        >
          © 2026 Committee Lead Management System. All rights reserved.
        </Typography>
      </Box>

      <Drawer
        anchor="right"
        open={Boolean(selectedSubmission)}
        onClose={handleCloseDetails}
        sx={{
          '& .MuiDrawer-paper': {
            width: { xs: '100%', sm: 560 },
            boxShadow: '-12px 0 40px rgba(15, 23, 42, 0.08)',
            borderLeft: '1px solid #E2E5EC',
          },
        }}
      >
        {!selectedSubmission ? null : (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 3, sm: 4 } }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700, color: '#111827', fontSize: '1.2rem', lineHeight: 1.4 }}
                >
                  Submission Details
                </Typography>
                <Typography variant="body2" sx={{ color: '#9BA1AE', lineHeight: 1.7, mt: 0.5 }}>
                  Reference: {formatSubmissionReference(selectedSubmission)} • {mapStatus(selectedSubmission.performanceStatus).label}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <SubmissionReviewBadge status={selectedSubmission.reviewStatus} />
                </Box>
              </Box>
              <IconButton
                onClick={handleCloseDetails}
                sx={{
                  color: '#6B7280',
                  border: '1px solid #E2E5EC',
                  borderRadius: 2,
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  '&:hover': { bgcolor: '#F9FAFB' },
                }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Stack>

            <Divider sx={{ borderColor: '#EEF0F4', my: 2.5 }} />

            <Stack spacing={3.5}>
              <Box>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 1.75 }}>
                  <FlagOutlinedIcon sx={{ fontSize: 16, color: '#6B7280' }} />
                  <Typography sx={sectionLabelSx}>KPI METRICS</Typography>
                </Stack>
                <Paper
                  variant="outlined"
                  sx={{ p: 2.5, borderRadius: 2.5, borderColor: '#E2E5EC', bgcolor: '#fff' }}
                >
                  <Typography sx={{ fontWeight: 700, lineHeight: 1.6, color: '#111827', fontSize: '0.95rem' }}>
                    {selectedSubmission.kpiName}
                  </Typography>
                  <Stack spacing={0.75} sx={{ mt: 0.75, mb: 2.5 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <CalendarTodayOutlinedIcon sx={{ fontSize: 14, color: '#9BA1AE' }} />
                      <Typography variant="body2" sx={{ color: '#6B7280', lineHeight: 1.6 }}>
                        Period: {selectedSubmission.reportingPeriod}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <AccessTimeOutlinedIcon sx={{ fontSize: 14, color: '#9BA1AE' }} />
                      <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.6 }}>
                        Submitted at: {formatSubmissionDateTime(selectedSubmission.submissionDate, selectedSubmission.createdAt)}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5, mb: 2.5 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.6, display: 'block', mb: 0.75 }}>
                        Target Value
                      </Typography>
                      <Typography sx={{ fontWeight: 700, lineHeight: 1.6, color: '#111827', fontSize: '1.05rem' }}>
                        {selectedKpiMeta?.targetValue ?? '--'}
                        {selectedKpiMeta?.unit ? ` ${selectedKpiMeta.unit}` : ''}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.6, display: 'block', mb: 0.75 }}>
                        Submitted Value
                      </Typography>
                      <Typography sx={{ fontWeight: 700, lineHeight: 1.6, color: '#6366F1', fontSize: '1.05rem' }}>
                        {selectedSubmission.submittedValue}
                        {selectedKpiMeta?.unit ? ` ${selectedKpiMeta.unit}` : ''}
                      </Typography>
                    </Box>
                  </Box>

                  <Divider sx={{ borderColor: '#EEF0F4', mb: 2 }} />

                  <Box>
                    <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.6, display: 'block', mb: 0.5 }}>
                      Organization Cumulative Progress
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#6B7280', lineHeight: 1.6, mb: 1.25 }}>
                      {(selectedSubmission.achievementRate ?? 0).toFixed(1)}% of this organization's target met after this submission
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, Math.max(0, selectedSubmission.achievementRate ?? 0))}
                      sx={{
                        height: 8,
                        borderRadius: 999,
                        bgcolor: '#EEF0FF',
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 999,
                          bgcolor: '#6366F1',
                        },
                      }}
                    />
                  </Box>
                </Paper>
              </Box>

              <Box>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 1.75 }}>
                  <AttachFileOutlinedIcon sx={{ fontSize: 16, color: '#6B7280' }} />
                  <Typography sx={sectionLabelSx}>SUPPORTING EVIDENCE</Typography>
                </Stack>
                <Stack spacing={1.25}>
                  {selectedSubmission.documents.length === 0 && (
                    <Typography variant="body2" sx={{ color: '#9BA1AE', lineHeight: 1.7 }}>
                      No supporting documents uploaded.
                    </Typography>
                  )}
                  {selectedSubmission.documents.map((document) => (
                    <Paper
                      key={document.id}
                      variant="outlined"
                      sx={{
                        p: 1.75,
                        borderRadius: 2.5,
                        borderColor: '#E2E5EC',
                        bgcolor: '#fff',
                        '&:hover': {
                          borderColor: '#C7D2FE',
                          bgcolor: '#F8FAFF',
                        },
                      }}
                    >
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            bgcolor: '#EEF0FF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <DescriptionOutlinedIcon sx={{ color: '#6366F1', fontSize: 20 }} />
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography
                            noWrap
                            sx={{ fontWeight: 600, lineHeight: 1.5, color: '#111827', fontSize: '0.9rem' }}
                          >
                            {document.fileName}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#9BA1AE', lineHeight: 1.6, display: 'block', mt: 0.25 }}>
                            {(document.fileSize / (1024 * 1024)).toFixed(1)} MB
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                          <Tooltip title="Preview document">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => void handleDocumentPreview(document)}
                                disabled={isDocumentLoading}
                                aria-label={`Preview ${document.fileName}`}
                              >
                                <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Download document">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => void handleDocumentDownload(document)}
                                disabled={isDocumentLoading}
                                aria-label={`Download ${document.fileName}`}
                              >
                                <DownloadOutlinedIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
              </Stack>
            </Paper>
                    ))}
                </Stack>

                {isDocumentLoading && <LinearProgress sx={{ mt: 1.5 }} />}

                {documentError && (
                  <Alert severity="error" sx={{ mt: 1.5 }}>
                    {documentError}
                  </Alert>
                )}

              </Box>

              <Box>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 1.75 }}>
                  <ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 16, color: '#6B7280' }} />
                  <Typography sx={sectionLabelSx}>SUBMISSION NOTES</Typography>
                </Stack>
                <Paper
                  variant="outlined"
                  sx={{ p: 2.5, borderRadius: 2.5, borderColor: '#E2E5EC', bgcolor: '#fff' }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontStyle: selectedSubmission.notes ? 'italic' : 'normal',
                      color: '#4E5563',
                      lineHeight: 1.85,
                      fontSize: '0.9rem',
                    }}
                  >
                    {selectedSubmission.notes ? `"${selectedSubmission.notes}"` : 'No notes provided.'}
                  </Typography>
                </Paper>
                {selectedSubmission.reviewStatus === 'APPROVED' && selectedSubmission.reviewedByName && (
                  <Box sx={{ mt: 2 }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        borderColor: '#A7F3D0',
                        bgcolor: '#ECFDF5',
                      }}
                    >
                      <Typography sx={{ fontWeight: 600, color: '#065F46', fontSize: '0.875rem' }}>
                        Approved by {selectedSubmission.reviewedByName}
                        {selectedSubmission.reviewedAt ? ` on ${formatDisplayDateTime(selectedSubmission.reviewedAt)}` : ''}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#047857', display: 'block', mt: 0.5 }}>
                        This contribution has been approved as an official record for consortium KPIs.
                      </Typography>
                    </Paper>
                  </Box>
                )}
                {selectedSubmission.reviewStatus === 'REJECTED' && (
                  <Box sx={{ mt: 2 }}>
                    <RejectionFeedbackPanel
                      rejectionReason={selectedSubmission.rejectionReason}
                      reviewedByName={selectedSubmission.reviewedByName}
                      reviewedAt={selectedSubmission.reviewedAt}
                    />
                  </Box>
                )}
              </Box>
            </Stack>
            </Box>
            <Box
              sx={{
                px: { xs: 3, sm: 4 },
                py: 2.5,
                borderTop: '1px solid #EEF0F4',
                bgcolor: '#fff',
              }}
            >
              <Stack direction="row" spacing={1.25} sx={{ justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  startIcon={<DownloadOutlinedIcon sx={{ fontSize: 18 }} />}
                  onClick={() => void handleDownloadAllDocuments()}
                  disabled={selectedSubmission.documents.length === 0 || isDocumentLoading}
                  sx={outlinedActionButtonSx}
                >
                  Download
                </Button>
              </Stack>
            </Box>
          </Box>
        )}
      </Drawer>
      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={5000}
        onClose={() => setToastMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity="success"
          onClose={() => setToastMessage(null)}
          sx={{ borderRadius: 3, fontWeight: 600 }}
        >
          {toastMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

export default StaffSubmissionHistoryPage;
