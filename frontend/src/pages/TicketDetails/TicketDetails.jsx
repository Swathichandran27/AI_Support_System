import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Stack,
  Divider,
  Button,
  TextField,
  MenuItem,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  IconButton,
  Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AttachmentIcon from '@mui/icons-material/Attachment';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SaveIcon from '@mui/icons-material/Save';
import TimelineIcon from '@mui/icons-material/Timeline';
import SendIcon from '@mui/icons-material/Send';
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import { commentService } from '../../services/commentService';
import { isMockEnabled } from '../../services/apiClient';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge/PriorityBadge';
import ConfirmationDialog from '../../components/ConfirmationDialog/ConfirmationDialog';
import { STATUSES } from '../MyTickets/MyTickets';

const TicketDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Engineer action states
  const [statusVal, setStatusVal] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // AI Suggestions lists based on ticket category (Simulated)
  const [aiSolutions, setAiSolutions] = useState([]);
  const [aiSimilarTickets, setAiSimilarTickets] = useState([]);

  // Comments / chat state
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const commentsEnabled = isMockEnabled();

  const fetchTicketDetails = async () => {
    try {
      setLoading(true);
      const data = await ticketService.getById(id);
      setTicket(data);
      setStatusVal(data.status);
      setResolutionNotes(data.resolutionNotes || '');
      generateAiSuggestions(data.category);

      if (commentsEnabled) {
        const ticketComments = await commentService.getComments(id);
        setComments(ticketComments);
      }
    } catch (err) {
      showNotification(err.message || 'Failed to load ticket details', 'error');
      navigate('/tickets/my');
    } finally {
      setLoading(false);
    }
  };

  const generateAiSuggestions = (category) => {
    const cat = category?.toLowerCase();
    if (cat === 'vpn') {
      setAiSolutions([
        'Reset MTU size on local network adapter to 1350.',
        'Flush DNS cache using "ipconfig /flushdns".',
        'Verify if Cisco AnyConnect is updated to v4.10+.',
      ]);
      setAiSimilarTickets([
        { id: 'TKT-0892', title: 'AnyConnect drops connection post 1 PM', status: 'Resolved' },
        { id: 'TKT-0754', title: 'VPN authentication failure on Windows 11', status: 'Resolved' },
      ]);
    } else if (cat === 'password') {
      setAiSolutions([
        'Check if account is locked out in Active Directory.',
        'Trigger temporary password expiration bypass.',
        'Verify employee phone number for SMS authentication reset.',
      ]);
      setAiSimilarTickets([
        { id: 'TKT-0994', title: 'ADP login account locked', status: 'Resolved' },
      ]);
    } else if (cat === 'hardware') {
      setAiSolutions([
        'Printer spooler service needs restart on print server.',
        'Clear error jam queue via HP Web Jetadmin panel.',
        'Hardware reset printer (unplug for 60 seconds).',
      ]);
      setAiSimilarTickets([
        { id: 'TKT-0955', title: '2nd floor printer shows spooler fault', status: 'Resolved' },
      ]);
    } else {
      setAiSolutions([
        'Reboot client workstation to refresh DHCP and sessions.',
        'Inspect department firewall logs for blocked ports.',
      ]);
      setAiSimilarTickets([]);
    }
  };

  useEffect(() => {
    fetchTicketDetails();
  }, [id]);

  const handlePostComment = async () => {
    if (!commentsEnabled) {
      showNotification('Comments are only available in sandbox mode.', 'info');
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;
    setCommentLoading(true);
    try {
      const newComment = await commentService.addComment(ticket.id, trimmed, user);
      setComments((prev) => [...prev, newComment]);
      setCommentText('');
    } catch (err) {
      showNotification('Failed to post comment', 'error');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleSelfAssign = async () => {
    setActionLoading(true);
    try {
      const updated = await ticketService.assign(ticket.id, user.id);
      setTicket(updated);
      setStatusVal(updated.status);
      showNotification('Ticket successfully assigned to you', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to assign ticket', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = (e) => {
    setStatusVal(e.target.value);
  };

  const handleSaveChanges = async () => {
    // If transitioning to Resolved, check if resolution notes are provided
    if (statusVal === 'Resolved' && !resolutionNotes.trim()) {
      showNotification('Resolution notes are required when status is Resolved', 'warning');
      return;
    }

    setConfirmOpen(true);
  };

  const executeSaveChanges = async () => {
    setConfirmOpen(false);
    setActionLoading(true);
    try {
      let updated = ticket;
      
      // Update status if changed
      if (statusVal !== ticket.status) {
        updated = await ticketService.updateStatus(ticket.id, statusVal);
      }
      
      // Add resolution notes if provided/changed
      if (resolutionNotes.trim() !== (ticket.resolutionNotes || '')) {
        updated = await ticketService.addResolution(ticket.id, resolutionNotes);
      }
      
      setTicket(updated);
      showNotification('Ticket successfully updated', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to save updates', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !ticket) {
    return <LoadingSpinner message="Retrieving ticket configuration..." />;
  }

  const isEngineer = user.role === 'Support Engineer';
  const isAssignedToMe = ticket.assignedTo?.id === user.id;

  const formattedDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Box>
      {/* Top back actions */}
      <Box mb={3}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/tickets/my')} sx={{ color: 'text.secondary' }}>
          Back to list
        </Button>
      </Box>

      {/* Ticket Header */}
      <Box mb={4} display="flex" flexDirection={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} gap={2}>
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
            <Typography variant="h6" fontWeight={800} color="primary.main">
              {ticket.id}
            </Typography>
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </Stack>
          <Typography variant="h4" fontWeight={800}>
            {ticket.title}
          </Typography>
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Category: <strong>{ticket.category}</strong>
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={4}>
        {/* Left Column: Details & Timeline */}
        <Grid item xs={12} lg={8}>
          <Stack spacing={4}>
            {/* Description */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Description
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
                {ticket.description}
              </Typography>

              {/* Attachment */}
              {ticket.attachment && (
                <Box mt={4} sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)', backgroundColor: 'background.cardLight', width: 'fit-content' }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <AttachmentIcon color="action" />
                    <Box>
                      <Typography variant="body2" fontWeight={700}>
                        {ticket.attachment.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ticket.attachment.size}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              )}
            </Paper>

            {/* Resolution Notes Display */}
            {ticket.resolutionNotes && (
              <Alert severity="success" variant="outlined" icon={<CheckCircleIcon />} sx={{ borderRadius: 3, p: 2 }}>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Resolution Notes
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                  {ticket.resolutionNotes}
                </Typography>
              </Alert>
            )}

            {/* History Timeline */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={2.5} display="flex" alignItems="center" gap={1.5}>
                <TimelineIcon color="primary" /> Ticket History Timeline
              </Typography>
              <Divider sx={{ mb: 3 }} />

              <Stack spacing={3} sx={{ position: 'relative', pl: 2, '&:before': { content: '""', position: 'absolute', top: 0, bottom: 0, left: 15, width: 2, backgroundColor: 'divider' } }}>
                {ticket.history?.map((event, idx) => (
                  <Box key={idx} sx={{ position: 'relative', display: 'flex', gap: 3 }}>
                    {/* Node Dot */}
                    <Box
                      sx={{
                        position: 'absolute',
                        left: -9,
                        top: 4,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: 'primary.main',
                        border: '2px solid #090d16',
                      }}
                    />
                    <Box sx={{ pl: 2 }}>
                      <Typography variant="body2" fontWeight={700} color="text.primary">
                        {event.event}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        By {event.user} • {formattedDate(event.date)}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Paper>

            {/* Comments / Thread */}
            <Paper sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <ChatBubbleOutlineRounded color="action" />
                <Typography variant="h6" fontWeight={700}>
                  Comments & Communication
                </Typography>
                {comments.length > 0 && (
                  <Box
                    sx={{
                      ml: 'auto',
                      px: 1,
                      py: 0.25,
                      borderRadius: 99,
                      backgroundColor: 'primary.main',
                      color: 'white',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    {comments.length}
                  </Box>
                )}
              </Box>
              <Divider sx={{ mb: 3 }} />

              {/* Comment list */}
              {commentsEnabled ? (
                <Stack spacing={2.5} mb={3}>
                  {comments.length === 0 ? (
                    <Box textAlign="center" py={4}>
                      <ChatBubbleOutlineRounded sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                      <Typography variant="body2" color="text.disabled">
                        No comments yet. Start the conversation.
                      </Typography>
                    </Box>
                  ) : (
                    comments.map((c) => {
                    const isMe = c.author?.id === user.id;
                    return (
                      <Box
                        key={c.id}
                        display="flex"
                        gap={1.5}
                        flexDirection={isMe ? 'row-reverse' : 'row'}
                      >
                        <Avatar
                          sx={{
                            width: 32,
                            height: 32,
                            flexShrink: 0,
                            fontSize: '13px',
                            fontWeight: 700,
                            backgroundColor: isMe ? 'primary.dark' : 'rgba(255,255,255,0.1)',
                          }}
                        >
                          {c.author?.name?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <Box sx={{ maxWidth: '75%' }}>
                          <Box
                            display="flex"
                            gap={1}
                            alignItems="center"
                            mb={0.5}
                            flexDirection={isMe ? 'row-reverse' : 'row'}
                          >
                            <Typography variant="caption" fontWeight={700}>
                              {isMe ? 'You' : c.author?.name}
                            </Typography>
                            <Typography variant="caption" color="text.disabled">
                              {c.author?.role === 'Support Engineer' ? '🔧' : '👤'}
                              {' '}{new Date(c.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              p: 1.5,
                              borderRadius: isMe ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                              backgroundColor: isMe
                                ? 'rgba(167, 139, 250, 0.12)'
                                : 'rgba(255,255,255,0.04)',
                              border: isMe
                                ? '1px solid rgba(167, 139, 250, 0.2)'
                                : '1px solid rgba(255,255,255,0.06)',
                            }}
                          >
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                              {c.text}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    );
                  })
                )}
              </Stack>
              ) : (
                <Alert severity="info" sx={{ mb: 3, borderRadius: 3 }}>
                  Ticket comments are available in sandbox/mock mode only.
                </Alert>
              )}

              {/* Comment input */}
              <Box display="flex" gap={1.5} alignItems="flex-end">
                <TextField
                  fullWidth
                  multiline
                  maxRows={4}
                  size="small"
                  placeholder={commentsEnabled ? 'Write a comment or update...' : 'Comments are disabled for backend mode'}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handlePostComment();
                    }
                  }}
                  disabled={!commentsEnabled || commentLoading}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
                />
                <Tooltip title={commentsEnabled ? 'Send (Enter)' : 'Comments disabled'}>
                  <span>
                    <IconButton
                      onClick={handlePostComment}
                      disabled={!commentsEnabled || !commentText.trim() || commentLoading}
                      sx={{
                        backgroundColor: commentsEnabled ? 'primary.main' : 'rgba(255,255,255,0.08)',
                        color: commentsEnabled ? 'white' : 'text.disabled',
                        '&:hover': { backgroundColor: commentsEnabled ? 'primary.dark' : 'rgba(255,255,255,0.08)' },
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                      }}
                    >
                      <SendIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </span>
                </Tooltip>
              </Box>
            </Paper>
          </Stack>
        </Grid>

        {/* Right Column: Actions & AI Triage */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={4}>
            {/* Meta Details Card */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Ticket Meta Info
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Stack spacing={2}>
                <Box display="flex" alignItems="center" gap={1.5}>
                  <PersonIcon color="action" />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      CREATED BY
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {ticket.createdBy?.name} ({ticket.createdBy?.email})
                    </Typography>
                  </Box>
                </Box>

                <Box display="flex" alignItems="center" gap={1.5}>
                  <AssignmentIndIcon color="action" />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      ASSIGNED TO
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {ticket.assignedTo?.name || 'Unassigned'}
                    </Typography>
                  </Box>
                </Box>

                <Box display="flex" alignItems="center" gap={1.5}>
                  <CalendarTodayIcon color="action" />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      CREATED DATE
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {formattedDate(ticket.createdDate)}
                    </Typography>
                  </Box>
                </Box>
              </Stack>
            </Paper>

            {/* Engineer Support panel */}
            {isEngineer && (
              <Paper sx={{ p: 3, border: '1px solid rgba(167, 139, 250, 0.15)' }}>
                <Typography variant="h6" fontWeight={700} mb={2}>
                  Support Actions
                </Typography>
                <Divider sx={{ mb: 2.5 }} />

                <Stack spacing={3.5}>
                  {/* Unassigned -> Self Assign trigger */}
                  {!ticket.assignedTo && (
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleSelfAssign}
                      disabled={actionLoading}
                      startIcon={<AssignmentIndIcon />}
                    >
                      Assign to Me
                    </Button>
                  )}

                  {ticket.assignedTo && (
                    <>
                      {/* Status Dropdown */}
                      <TextField
                        select
                        fullWidth
                        label="Change Status"
                        value={statusVal}
                        onChange={handleStatusChange}
                        disabled={actionLoading || !isAssignedToMe}
                      >
                        {STATUSES.map((stat) => (
                          <MenuItem key={stat} value={stat}>
                            {stat}
                          </MenuItem>
                        ))}
                      </TextField>

                      {/* Resolution Notes field */}
                      <TextField
                        fullWidth
                        multiline
                        rows={3}
                        label="Resolution Notes"
                        variant="outlined"
                        placeholder="Add summary notes of the resolution. (Required to resolve)"
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        disabled={actionLoading || !isAssignedToMe}
                      />

                      {/* Save Action */}
                      {isAssignedToMe ? (
                        <Button
                          fullWidth
                          variant="contained"
                          color="secondary"
                          onClick={handleSaveChanges}
                          disabled={actionLoading}
                          startIcon={<SaveIcon />}
                        >
                          Save updates
                        </Button>
                      ) : (
                        <Alert severity="info" sx={{ fontSize: '12px' }}>
                          Only the assigned engineer ({ticket.assignedTo.name}) can update this ticket.
                        </Alert>
                      )}
                    </>
                  )}
                </Stack>
              </Paper>
            )}

            {/* AI Assistant Suggestions */}
            <Paper
              sx={{
                p: 3,
                border: '1px solid rgba(16, 185, 129, 0.25)',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(5, 150, 105, 0.02) 100%)',
              }}
            >
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <AutoAwesomeIcon sx={{ color: 'secondary.main' }} />
                <Typography variant="h6" fontWeight={800}>
                  AuraAI Suggestions
                </Typography>
              </Box>

              {/* Suggestions solutions list */}
              <Box mb={3.5}>
                <Typography variant="caption" color="text.disabled" fontWeight={700} sx={{ letterSpacing: '0.5px' }}>
                  AI SUGGESTED SOLUTIONS
                </Typography>
                <List dense sx={{ pl: 0, mt: 1 }}>
                  {aiSolutions.map((sol, idx) => (
                    <ListItem key={idx} sx={{ px: 0, alignItems: 'flex-start' }}>
                      <ListItemIcon sx={{ minWidth: 24, mt: 0.5 }}>
                        <CheckCircleIcon sx={{ fontSize: 14, color: 'secondary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary={sol}
                        primaryTypographyProps={{ fontSize: '13px', color: 'text.secondary' }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>

              <Divider sx={{ opacity: 0.5, mb: 2 }} />

              {/* Similar Tickets widget */}
              <Box>
                <Typography variant="caption" color="text.disabled" fontWeight={700} sx={{ letterSpacing: '0.5px' }}>
                  SIMILAR PAST RESOLUTIONS
                </Typography>
                {aiSimilarTickets.length === 0 ? (
                  <Typography variant="body2" color="text.disabled" fontStyle="italic" mt={1}>
                    No similar tickets recognized.
                  </Typography>
                ) : (
                  <Stack spacing={1.5} mt={1}>
                    {aiSimilarTickets.map((t) => (
                      <Paper
                        key={t.id}
                        onClick={() => navigate(`/tickets/${t.id}`)}
                        sx={{
                          p: 1.5,
                          cursor: 'pointer',
                          backgroundColor: 'rgba(255,255,255,0.02)',
                          '&:hover': {
                            backgroundColor: 'rgba(255,255,255,0.04)',
                            borderColor: 'secondary.main',
                          },
                        }}
                      >
                        <Typography variant="caption" color="secondary.main" fontWeight={700}>
                          {t.id}
                        </Typography>
                        <Typography variant="body2" fontWeight={600} noWrap>
                          {t.title}
                        </Typography>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Box>
            </Paper>
          </Stack>
        </Grid>
      </Grid>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={confirmOpen}
        title="Confirm Updates"
        message="Are you sure you want to save these changes? Timeline logs will be updated with your action."
        confirmLabel="Save Changes"
        cancelLabel="Discard"
        onConfirm={executeSaveChanges}
        onCancel={() => setConfirmOpen(false)}
        severity="primary"
      />
    </Box>
  );
};

export default TicketDetails;
