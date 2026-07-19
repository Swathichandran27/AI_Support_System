import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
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
  Grid,
  Alert,
  CircularProgress,
  IconButton,
  InputAdornment,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import SaveIcon from '@mui/icons-material/Save';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { userService } from '../../services/userService';

const Profile = () => {
  const { user, updateProfile, departments } = useAuth();
  const { showNotification } = useNotification();

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form hooks
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      department: user?.department || '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    watch,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm({
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordVal = watch('newPassword');

  const onProfileUpdate = async (data) => {
    setProfileLoading(true);
    try {
      const updatedUser = await userService.updateProfile(user.id, {
        name: data.name,
        email: data.email,
        department: data.department,
      });
      updateProfile(updatedUser);
      showNotification('Profile updated successfully!', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to update profile', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  const onPasswordChange = async (data) => {
    setPasswordLoading(true);
    try {
      await userService.updateProfile(user.id, {
        newPassword: data.newPassword,
      });
      showNotification('Password updated successfully!', 'success');
      resetPasswordForm();
    } catch (err) {
      showNotification(err.message || 'Failed to change password', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Account Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your personal profile information and change passwords.
        </Typography>
      </Box>

      <Grid container spacing={4}>
        {/* Profile Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Update Profile Info
              </Typography>
              <Divider sx={{ mb: 3 }} />

              <form onSubmit={handleProfileSubmit(onProfileUpdate)} noValidate>
                <Stack spacing={3}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    variant="outlined"
                    {...registerProfile('name', { required: 'Name is required' })}
                    error={Boolean(profileErrors.name)}
                    helperText={profileErrors.name?.message}
                  />

                  <TextField
                    fullWidth
                    label="Email Address"
                    variant="outlined"
                    type="email"
                    {...registerProfile('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address',
                      },
                    })}
                    error={Boolean(profileErrors.email)}
                    helperText={profileErrors.email?.message}
                  />

                  <TextField
                    select
                    fullWidth
                    label="Department"
                    variant="outlined"
                    {...registerProfile('department', { required: 'Department is required' })}
                    error={Boolean(profileErrors.department)}
                    helperText={profileErrors.department?.message}
                  >
                    {departments.map((dept) => (
                      <MenuItem key={dept} value={dept}>
                        {dept}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    fullWidth
                    disabled
                    label="Access Role"
                    variant="outlined"
                    value={user?.role || ''}
                    helperText="Roles are assigned by administrators and cannot be self-modified."
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    disabled={profileLoading}
                    startIcon={profileLoading ? null : <SaveIcon />}
                    sx={{ py: 1.2, mt: 1, alignSelf: 'flex-start' }}
                  >
                    {profileLoading ? <CircularProgress size={24} color="inherit" /> : 'Save Profile'}
                  </Button>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* Password Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Change Account Password
              </Typography>
              <Divider sx={{ mb: 3 }} />

              <form onSubmit={handlePasswordSubmit(onPasswordChange)} noValidate>
                <Stack spacing={3}>
                  <TextField
                    fullWidth
                    label="New Password"
                    variant="outlined"
                    type={showNewPassword ? 'text' : 'password'}
                    {...registerPassword('newPassword', {
                      required: 'New Password is required',
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                      pattern: {
                        value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                        message: 'Must contain uppercase, lowercase, number, and special character',
                      },
                    })}
                    error={Boolean(passwordErrors.newPassword)}
                    helperText={passwordErrors.newPassword?.message}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              edge="end"
                            >
                              {showNewPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />

                  <TextField
                    fullWidth
                    label="Confirm New Password"
                    variant="outlined"
                    type={showConfirmPassword ? 'text' : 'password'}
                    {...registerPassword('confirmPassword', {
                      required: 'Confirming your password is required',
                      validate: (val) => val === newPasswordVal || 'Passwords do not match',
                    })}
                    error={Boolean(passwordErrors.confirmPassword)}
                    helperText={passwordErrors.confirmPassword?.message}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                              edge="end"
                            >
                              {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    color="secondary"
                    disabled={passwordLoading}
                    startIcon={passwordLoading ? null : <VpnKeyIcon />}
                    sx={{ py: 1.2, mt: 1, alignSelf: 'flex-start' }}
                  >
                    {passwordLoading ? <CircularProgress size={24} color="inherit" /> : 'Update Password'}
                  </Button>
                </Stack>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Profile;
