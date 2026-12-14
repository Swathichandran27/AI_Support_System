import React, { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  useNavigate,
  Link as RouterLink,
  Navigate,
} from 'react-router-dom';

import {
  EyeIcon,
  EyeSlashIcon,
  ArrowRightOnRectangleIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  ComputerDesktopIcon,
} from '@heroicons/react/24/outline';

import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

import {
  authService,
  getDashboardPath,
} from '../../services/authService';

const features = [
  {
    icon: DocumentTextIcon,
    label: 'Intelligent Ticket Management',
    color: 'text-indigo-400',
  },
  {
    icon: UserGroupIcon,
    label: 'AI-Assisted IT Support',
    color: 'text-purple-400',
  },
  {
    icon: ShieldCheckIcon,
    label: 'Controlled Remediation',
    color: 'text-blue-400',
  },
  {
    icon: ComputerDesktopIcon,
    label: 'Endpoint Diagnostics',
    color: 'text-emerald-400',
  },
];

const Login = () => {
  const {
    user,
    loading: authLoading,
    login,
  } = useAuth();

  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await authService.login(
        data.email,
        data.password
      );

      login(response.user, response.token);

      showNotification(
        'Successfully logged in!',
        'success'
      );

      navigate(
        getDashboardPath(response.user.role),
        { replace: true }
      );
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to sign in. Check your credentials.';

      setErrorMessage(message);
      showNotification(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={getDashboardPath(user.role)}
        replace
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 py-8 px-4">

      {/* Background */}

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute w-96 h-96 rounded-full bg-indigo-500/10 -top-48 -right-48" />

        <div className="absolute w-80 h-80 rounded-full bg-purple-500/10 -bottom-32 -left-32" />

        <div className="absolute inset-0 bg-grid-pattern opacity-30" />
      </div>

      <div className="max-w-6xl w-full relative z-10 mx-auto">

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

          {/* Branding */}

          <section className="space-y-8">

            <div className="flex items-center gap-4">

              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">

                <ComputerDesktopIcon className="w-9 h-9 text-white" />

              </div>

              <div>

                <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-300 via-purple-300 to-indigo-300 bg-clip-text text-transparent">
                  AuraIT
                </h1>

                <p className="text-sm text-indigo-300/70 mt-1">
                  Intelligent IT Support
                </p>

              </div>

            </div>

            <div>

              <h2 className="text-3xl font-bold text-white leading-tight">
                AI-powered support.
                <br />
                Human-controlled remediation.
              </h2>

              <p className="text-white/60 mt-4 leading-relaxed">
                A centralized platform for IT incident management,
                intelligent ticket analysis, endpoint diagnostics
                and controlled issue resolution.
              </p>

            </div>

            <div className="grid sm:grid-cols-2 gap-3">

              {features.map((feature) => (
                <div
                  key={feature.label}
                  className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10"
                >
                  <feature.icon
                    className={`w-6 h-6 shrink-0 ${feature.color}`}
                  />

                  <span className="text-sm text-white/80 font-medium">
                    {feature.label}
                  </span>
                </div>
              ))}

            </div>

            <div className="border-t border-white/10 pt-5">

              <p className="text-xs text-white/40 uppercase tracking-wider mb-3">
                Supported account roles
              </p>

              <div className="flex flex-wrap gap-2">

                {[
                  'Employee',
                  'Support Engineer',
                  'Administrator',
                ].map((role) => (
                  <span
                    key={role}
                    className="px-3 py-1.5 text-xs rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300"
                  >
                    {role}
                  </span>
                ))}

              </div>

            </div>

          </section>

          {/* Login Form */}

          <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden">

            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />

            <div className="p-6 sm:p-9">

              <div className="text-center mb-7">

                <h2 className="text-2xl font-bold text-white">
                  Welcome Back
                </h2>

                <p className="text-sm text-white/50 mt-2">
                  Sign in to your AuraIT account
                </p>

              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
                >
                  {errorMessage}
                </div>
              )}

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="space-y-5"
              >

                {/* Email */}

                <div>

                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-white/70 mb-2"
                  >
                    Email Address
                  </label>

                  <input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@example.com"
                    className={`w-full px-4 py-3 bg-white/5 border ${
                      errors.email
                        ? 'border-red-500/50'
                        : 'border-white/10'
                    } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500/50`}
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address',
                      },
                    })}
                  />

                  {errors.email && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.email.message}
                    </p>
                  )}

                </div>

                {/* Password */}

                <div>

                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-white/70 mb-2"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className={`w-full px-4 py-3 pr-12 bg-white/5 border ${
                        errors.password
                          ? 'border-red-500/50'
                          : 'border-white/10'
                      } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500/50`}
                      {...register('password', {
                        required: 'Password is required',
                      })}
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="w-5 h-5" />
                      ) : (
                        <EyeIcon className="w-5 h-5" />
                      )}
                    </button>

                  </div>

                  {errors.password && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.password.message}
                    </p>
                  )}

                </div>

                {/* Submit */}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 disabled:opacity-60"
                >

                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                    </>
                  )}

                </button>

                <div className="border-t border-white/10 pt-5 text-center">

                  <p className="text-sm text-white/50">
                    New employee?{' '}

                    <RouterLink
                      to="/register"
                      className="text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      Create an account
                    </RouterLink>

                  </p>

                  <p className="text-xs text-white/30 mt-3">
                    Support engineer and administrator accounts
                    are provisioned through authorized management.
                  </p>

                </div>

              </form>

            </div>

          </section>

        </div>

      </div>

    </div>
  );
};

export default Login;