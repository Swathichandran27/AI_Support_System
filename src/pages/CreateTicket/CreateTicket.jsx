import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  MenuItem,
  Stack,
  Divider,
  Paper,
  Alert,
  AlertTitle,
  Grid,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import RestoreIcon from '@mui/icons-material/Restore';
import SendIcon from '@mui/icons-material/Send';
import { ticketService } from '../../services/ticketService';
import { useNotification } from '../../context/NotificationContext';

const CATEGORIES = ['Network', 'Hardware', 'Software', 'Email', 'VPN', 'Password', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const CreateTicket = () => {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');

  // AI predictions state
  const [aiSuggestedCategory, setAiSuggestedCategory] = useState('');
  const [aiSuggestedPriority, setAiSuggestedPriority] = useState('');
  const [aiDuplicateAlert, setAiDuplicateAlert] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      category: '',
      priority: '',
      title: '',
      description: '',
    },
  });

  const titleVal = watch('title');
  const descriptionVal = watch('description');

  // Simulate local AI predictions based on typed text to demonstrate integration
  useEffect(() => {
    if (!titleVal) {
      setAiSuggestedCategory('');
      setAiDuplicateAlert(false);
      return;
    }

    const titleLower = titleVal.toLowerCase();
    
    // Suggest category
    if (titleLower.includes('vpn') || titleLower.includes('cisco')) {
      setAiSuggestedCategory('VPN');
    } else if (titleLower.includes('printer') || titleLower.includes('hardware') || titleLower.includes('keyboard') || titleLower.includes('monitor')) {
      setAiSuggestedCategory('Hardware');
    } else if (titleLower.includes('password') || titleLower.includes('login') || titleLower.includes('reset') || titleLower.includes('account')) {
      setAiSuggestedCategory('Password');
    } else if (titleLower.includes('outlook') || titleLower.includes('email') || titleLower.includes('gmail') || titleLower.includes('mail')) {
      setAiSuggestedCategory('Email');
    } else if (titleLower.includes('wifi') || titleLower.includes('internet') || titleLower.includes('network') || titleLower.includes('router')) {
      setAiSuggestedCategory('Network');
    } else if (titleLower.includes('excel') || titleLower.includes('intellij') || titleLower.includes('license') || titleLower.includes('software')) {
      setAiSuggestedCategory('Software');
    } else {
      setAiSuggestedCategory('');
    }

    // Check duplicate warnings (for demo purposes)
    if (titleLower.includes('vpn connection fails')) {
      setAiDuplicateAlert(true);
    } else {
      setAiDuplicateAlert(false);
    }
  }, [titleVal]);

  useEffect(() => {
    if (!descriptionVal) {
      setAiSuggestedPriority('');
      return;
    }

    const descLower = descriptionVal.toLowerCase();

    // Suggest Priority
    if (descLower.includes('immediately') || descLower.includes('critical') || descLower.includes('blocker') || descLower.includes('cannot work') || descLower.includes('production down')) {
      setAiSuggestedPriority('Critical');
    } else if (descLower.includes('broken') || descLower.includes('fails') || descLower.includes('high') || descLower.includes('urgent')) {
      setAiSuggestedPriority('High');
    } else if (descLower.includes('minor') || descLower.includes('low') || descLower.includes('whenever')) {
      setAiSuggestedPriority('Low');
    } else {
      setAiSuggestedPriority('Medium');
    }
  }, [descriptionVal]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
    }
  };

  const applyAiCategory = () => {
    if (aiSuggestedCategory) {
      setValue('category', aiSuggestedCategory, { shouldValidate: true });
      showNotification(`Applied AI Category: ${aiSuggestedCategory}`, 'info');
    }
  };

  const applyAiPriority = () => {
    if (aiSuggestedPriority) {
      setValue('priority', aiSuggestedPriority, { shouldValidate: true });
      showNotification(`Applied AI Priority: ${aiSuggestedPriority}`, 'info');
    }
  };

  const handleResetForm = () => {
    reset();
    setFileName('');
    setAiSuggestedCategory('');
    setAiSuggestedPriority('');
    setAiDuplicateAlert(false);
    showNotification('Form cleared', 'info');
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const ticketPayload = {
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        attachmentName: fileName || null,
      };

      await ticketService.create(ticketPayload);
      showNotification('Ticket submitted successfully!', 'success');
      navigate('/tickets/my');
    } catch (err) {
      showNotification(err.message || 'Failed to submit ticket', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Create IT Support Ticket
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Describe the problem you are experiencing and our IT Support team will resolve it.
        </Typography>
      </Box>

      <Grid container spacing={4}>
        {/* Form Container */}
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <Stack spacing={3}>
                  <TextField
                    fullWidth
                    label="Ticket Title"
                    variant="outlined"
                    placeholder="Short summary of the issue (e.g. Printer jammed on 3rd floor)"
                    {...register('title', { required: 'Title is required' })}
                    error={Boolean(errors.title)}
                    helperText={errors.title?.message}
                  />

                  <TextField
                    fullWidth
                    multiline
                    rows={6}
                    label="Description"
                    variant="outlined"
                    placeholder="Provide details about the issue. Include error codes, location, or circumstances if applicable."
                    {...register('description', { required: 'Description is required' })}
                    error={Boolean(errors.description)}
                    helperText={errors.description?.message}
                  />

                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        select
                        fullWidth
                        label="Category"
                        variant="outlined"
                        value={watch('category')}
                        {...register('category', { required: 'Category is required' })}
                        error={Boolean(errors.category)}
                        helperText={errors.category?.message}
                      >
                        {CATEGORIES.map((cat) => (
                          <MenuItem key={cat} value={cat}>
                            {cat}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        select
                        fullWidth
                        label="Priority"
                        variant="outlined"
                        value={watch('priority')}
                        {...register('priority', { required: 'Priority is required' })}
                        error={Boolean(errors.priority)}
                        helperText={errors.priority?.message}
                      >
                        {PRIORITIES.map((pri) => (
                          <MenuItem key={pri} value={pri}>
                            {pri}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>

                  {/* File Upload Option */}
                  <Box>
                    <Typography variant="body2" color="text.secondary" fontWeight={600} mb={1}>
                      Attachment (Optional)
                    </Typography>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Button
                        component="label"
                        variant="outlined"
                        startIcon={<CloudUploadIcon />}
                        sx={{ borderColor: 'rgba(255,255,255,0.12)', color: 'text.primary' }}
                      >
                        Choose File
                        <input
                          type="file"
                          hidden
                          onChange={handleFileChange}
                          accept=".pdf,.png,.jpg,.jpeg,.txt,.log,.zip"
                        />
                      </Button>
                      <Typography variant="body2" color="text.secondary">
                        {fileName || 'No file chosen (Max: 5MB)'}
                      </Typography>
                    </Box>
                  </Box>

                  <Divider />

                  <Box display="flex" justifyContent="flex-end" gap={2}>
                    <Button
                      variant="text"
                      color="inherit"
                      onClick={handleResetForm}
                      startIcon={<RestoreIcon />}
                    >
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      disabled={loading}
                      startIcon={<SendIcon />}
                    >
                      {loading ? 'Submitting...' : 'Submit Ticket'}
                    </Button>
                  </Box>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* AI Helper Panel */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={3}>
            <Paper
              sx={{
                p: 3,
                border: '1px solid rgba(167, 139, 250, 0.25)',
                background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.05) 0%, rgba(139, 92, 246, 0.02) 100%)',
              }}
            >
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <AutoAwesomeIcon sx={{ color: 'primary.main' }} />
                <Typography variant="h6" fontWeight={800}>
                  AuraAI Helper
                </Typography>
              </Box>

              <Typography variant="body2" color="text.secondary" mb={3}>
                Our system predicts optimal classifications in real-time based on your input to speed up routing.
              </Typography>

              <Stack spacing={2.5}>
                {/* AI Category Slot */}
                <Box>
                  <Typography variant="caption" color="text.disabled" fontWeight={700}>
                    AI SUGGESTED CATEGORY
                  </Typography>
                  {aiSuggestedCategory ? (
                    <Box display="flex" justifyContent="space-between" alignItems="center" mt={0.5}>
                      <Typography variant="body2" fontWeight={700} color="primary.light">
                        {aiSuggestedCategory} <span style={{ fontSize: '11px', fontWeight: 500, color: 'gray' }}>(Auto predicted)</span>
                      </Typography>
                      <Button size="small" variant="outlined" onClick={applyAiCategory}>
                        Apply
                      </Button>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.disabled" fontStyle="italic" mt={0.5}>
                      Type title to predict...
                    </Typography>
                  )}
                </Box>

                <Divider sx={{ opacity: 0.5 }} />

                {/* AI Priority Slot */}
                <Box>
                  <Typography variant="caption" color="text.disabled" fontWeight={700}>
                    AI SUGGESTED PRIORITY
                  </Typography>
                  {aiSuggestedPriority ? (
                    <Box display="flex" justifyContent="space-between" alignItems="center" mt={0.5}>
                      <Typography variant="body2" fontWeight={700} color="primary.light">
                        {aiSuggestedPriority} <span style={{ fontSize: '11px', fontWeight: 500, color: 'gray' }}>(Sentiment based)</span>
                      </Typography>
                      <Button size="small" variant="outlined" onClick={applyAiPriority}>
                        Apply
                      </Button>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.disabled" fontStyle="italic" mt={0.5}>
                      Write description to evaluate...
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Paper>

            {/* AI Duplicate Alerts Slot */}
            {aiDuplicateAlert && (
              <Alert severity="warning" variant="outlined" sx={{ borderRadius: 3 }}>
                <AlertTitle sx={{ fontWeight: 700 }}>Potential Duplicate Ticket</AlertTitle>
                <Typography variant="body2">
                  AuraAI noticed a similar VPN ticket (<strong>TKT-1001</strong>) was recently filed. You may want to review it instead of creating a duplicate.
                </Typography>
              </Alert>
            )}
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CreateTicket;
export { CATEGORIES, PRIORITIES };
