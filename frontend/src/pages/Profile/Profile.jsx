import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  UserCircleIcon,
  EnvelopeIcon,
  BriefcaseIcon,
  KeyIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  BuildingOfficeIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { userService } from '../../services/userService';

// Info Row Component
const InfoRow = ({ icon: Icon, label, value, color, isEditable, name, register, error, type = 'text' }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    purple: 'bg-purple-500/10 text-purple-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
    pink: 'bg-pink-500/10 text-pink-400',
  };

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-200">
      <div className={`p-2 rounded-lg ${colorMap[color]} flex-shrink-0`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white/30 font-medium">{label}</p>
        {isEditable ? (
          <div>
            <input
              type={type}
              name={name}
              {...register(name)}
              className="w-full bg-transparent text-sm text-white/80 font-medium focus:outline-none focus:ring-0 border-b border-white/10 focus:border-cyan-500/50 transition-colors"
            />
            {error && (
              <p className="mt-1 text-xs text-red-400">{error.message}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-white/80 font-medium truncate">{value || 'Not provided'}</p>
        )}
      </div>
    </div>
  );
};

const Profile = () => {
  const { user, updateProfile, departments } = useAuth();
  const { showNotification } = useNotification();

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Profile form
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

  // Password form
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
      setIsEditing(false);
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

  const handleEditToggle = () => {
    setIsEditing(!isEditing);
  };

  const getInitials = (name) => {
    return name?.charAt(0)?.toUpperCase() || 'U';
  };

  const isSupportEngineer = user?.role === 'Support Engineer';

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <UserCircleIcon className="w-8 h-8 text-cyan-400" />
            Account Settings
          </h1>
          <p className="text-white/50 mt-1">
            Manage your personal profile information and change passwords.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isEditing ? (
            <button
              onClick={handleEditToggle}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PencilSquareIcon className="w-5 h-5" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <>
              <button
                onClick={handleEditToggle}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
              >
                <XCircleIcon className="w-5 h-5" />
                <span>Cancel</span>
              </button>
              <button
                form="profile-form"
                type="submit"
                disabled={profileLoading}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-cyan-500/40 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {profileLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircleIcon className="w-5 h-5" />
                )}
                <span>Save Changes</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 sticky top-4">
            {/* Avatar */}
            <div className="flex flex-col items-center text-center">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                <span className="text-white font-bold text-4xl">
                  {getInitials(user?.name)}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-3">{user?.name || 'User'}</h2>
              <p className="text-sm text-white/40">{user?.role || 'Employee'}</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs text-emerald-400">Active</span>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="mt-4 space-y-2">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-xs text-white/30">Department</p>
                <p className="text-sm font-semibold text-white/80">{user?.department || 'Not specified'}</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-xs text-white/30">Email</p>
                <p className="text-sm font-semibold text-white/80 truncate">{user?.email || 'Not provided'}</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <p className="text-xs text-white/30">Role</p>
                <p className="text-sm font-semibold text-cyan-400">{user?.role || 'Employee'}</p>
              </div>
            </div>

            {/* Role Badge */}
            <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/10">
              <div className="flex items-center gap-2">
                {isSupportEngineer ? (
                  <ShieldCheckIcon className="w-4 h-4 text-indigo-400" />
                ) : (
                  <BuildingOfficeIcon className="w-4 h-4 text-cyan-400" />
                )}
                <span className="text-xs text-white/30">Account Type</span>
                <span className={`ml-auto text-xs font-semibold ${
                  isSupportEngineer ? 'text-indigo-400' : 'text-cyan-400'
                }`}>
                  {isSupportEngineer ? 'Support Engineer' : 'Employee'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Form */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <UserCircleIcon className="w-5 h-5 text-cyan-400" />
              Update Profile Info
            </h3>

            <form id="profile-form" onSubmit={handleProfileSubmit(onProfileUpdate)} noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoRow
                  icon={UserCircleIcon}
                  label="Full Name"
                  value={user?.name}
                  color="cyan"
                  isEditable={isEditing}
                  name="name"
                  register={registerProfile}
                  error={profileErrors.name}
                />
                <InfoRow
                  icon={EnvelopeIcon}
                  label="Email Address"
                  value={user?.email}
                  color="purple"
                  isEditable={isEditing}
                  name="email"
                  register={registerProfile}
                  error={profileErrors.email}
                  type="email"
                />
                <div className="md:col-span-2">
                  <InfoRow
                    icon={BriefcaseIcon}
                    label="Department"
                    value={user?.department}
                    color="emerald"
                    isEditable={isEditing}
                    name="department"
                    register={registerProfile}
                    error={profileErrors.department}
                  />
                  {isEditing && profileErrors.department && (
                    <p className="mt-1 text-xs text-red-400">{profileErrors.department.message}</p>
                  )}
                  {isEditing && (
                    <div className="mt-2">
                      <select
                        {...registerProfile('department', { required: 'Department is required' })}
                        className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                      >
                        {departments?.map((dept) => (
                          <option key={dept} value={dept} className="bg-[#111827]">
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs text-white/30">Access Role</p>
                    <p className="text-sm text-white/80 font-medium">{user?.role || 'Employee'}</p>
                    <p className="text-xs text-white/30 mt-1">Roles are assigned by administrators and cannot be self-modified.</p>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Password Form */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <KeyIcon className="w-5 h-5 text-cyan-400" />
              Change Account Password
            </h3>

            <form onSubmit={handlePasswordSubmit(onPasswordChange)} noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-white/60 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        passwordErrors.newPassword ? 'border-red-500/50' : 'border-white/10'
                      } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition-all duration-200 pr-12`}
                      placeholder="Enter new password"
                      {...registerPassword('newPassword', {
                        required: 'New Password is required',
                        minLength: { value: 8, message: 'Password must be at least 8 characters' },
                        pattern: {
                          value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
                          message: 'Must contain uppercase, lowercase, number, and special character',
                        },
                      })}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? (
                        <EyeSlashIcon className="w-5 h-5" />
                      ) : (
                        <EyeIcon className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.newPassword && (
                    <p className="mt-1 text-xs text-red-400">{passwordErrors.newPassword.message}</p>
                  )}
                  <div className="mt-2 text-xs text-white/30">
                    Password must contain: uppercase, lowercase, number, and special character
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/60 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        passwordErrors.confirmPassword ? 'border-red-500/50' : 'border-white/10'
                      } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition-all duration-200 pr-12`}
                      placeholder="Confirm new password"
                      {...registerPassword('confirmPassword', {
                        required: 'Confirming your password is required',
                        validate: (val) => val === newPasswordVal || 'Passwords do not match',
                      })}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeSlashIcon className="w-5 h-5" />
                      ) : (
                        <EyeIcon className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-400">{passwordErrors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 transition-all duration-300 hover:shadow-indigo-500/40 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {passwordLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <KeyIcon className="w-5 h-5" />
                  )}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;