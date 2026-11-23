import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye, EyeOff, Mail, User, Lock, CheckCircle, XCircle, ArrowRight, Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import BrandLogo from '../BrandLogo';
import { APP_NAME } from '@/config/api';

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-slate-50/80 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-[#0e782c] focus:bg-white focus:ring-4 focus:ring-[#0e782c]/10 ${
    hasError ? 'border-red-400 bg-red-50' : 'border-slate-200 hover:border-slate-300'
  }`;

const SignUp = () => {
  const navigate = useNavigate();
  const { signUp, confirmSignUp } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    confirmPassword: '',
    verificationCode: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return 'Email is required';
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return null;
  };

  const validateName = (name) => {
    if (!name.trim()) return 'Name is required';
    if (name.trim().length < 2) return 'Name must be at least 2 characters long';
    return null;
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters long';
    if (!/(?=.*[a-z])/.test(password)) return 'Password must contain at least one lowercase letter';
    if (!/(?=.*[A-Z])/.test(password)) return 'Password must contain at least one uppercase letter';
    if (!/(?=.*\d)/.test(password)) return 'Password must contain at least one number';
    return null;
  };

  const validateConfirmPassword = (password, confirmPassword) => {
    if (!confirmPassword) return 'Please confirm your password';
    if (password !== confirmPassword) return 'Passwords do not match';
    return null;
  };

  const getPasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/(?=.*[a-z])/.test(password)) strength++;
    if (/(?=.*[A-Z])/.test(password)) strength++;
    if (/(?=.*\d)/.test(password)) strength++;
    if (/(?=.*[!@#$%^&*])/.test(password)) strength++;
    return strength;
  };

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    const emailError = validateEmail(formData.email);
    const nameError = validateName(formData.name);
    const passwordError = validatePassword(formData.password);
    const confirmPasswordError = validateConfirmPassword(formData.password, formData.confirmPassword);

    if (emailError || nameError || passwordError || confirmPasswordError) {
      setErrors({
        email: emailError,
        name: nameError,
        password: passwordError,
        confirmPassword: confirmPasswordError,
      });
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const result = await signUp(formData.email, formData.name, formData.password);
      if (result.success) {
        if (result.needsApproval) {
          navigate('/signin', {
            state: {
              message: 'Registration submitted. Your account is pending admin approval.',
              email: formData.email,
            },
          });
          return;
        }
        setStep(2);
      } else {
        setErrors({ general: result.error || 'Sign up failed. Please try again.' });
      }
    } catch {
      setErrors({ general: 'Sign up failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationSubmit = async (e) => {
    e.preventDefault();
    if (!formData.verificationCode.trim()) {
      setErrors({ verificationCode: 'Verification code is required' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const result = await confirmSignUp(formData.email, formData.verificationCode);
      if (result.success) {
        navigate('/signin', {
          state: {
            message: 'Account created successfully! Please sign in to continue.',
            email: formData.email,
          },
        });
      } else {
        setErrors({ general: result.error || 'Verification failed. Please try again.' });
      }
    } catch {
      setErrors({ general: 'Verification failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const strength = getPasswordStrength(formData.password);
  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['bg-red-400', 'bg-orange-400', 'bg-amber-400', 'bg-sky-500', 'bg-[#0e782c]'];

  return (
    <div className="auth-shell min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#0e782c]/20 blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-16 -left-16 h-80 w-80 rounded-full bg-[#0e782c]/10 blur-3xl animate-pulse-slower" />
      </div>

      <div className="auth-card relative w-full max-w-[480px]">
        <div className="text-center mb-5">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg shadow-[#0e782c]/5 ring-1 ring-slate-200/80 p-1.5">
            <BrandLogo alt={`${APP_NAME} Logo`} className="h-full w-full" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0e782c]/5 px-3 py-1 text-xs font-semibold text-[#0e782c] ring-1 ring-[#0e782c]/10 mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Join the platform
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {step === 1 ? 'Create account' : 'Verify email'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {step === 1 ? `Set up access to the ${APP_NAME}` : `Code sent to ${formData.email}`}
          </p>
        </div>

        <div className="rounded-3xl border border-white/80 bg-white/90 p-5 sm:p-7 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
          <div className="mb-5 flex items-center justify-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                step >= 1 ? 'bg-[#0e782c] text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {step > 1 ? <CheckCircle className="h-4 w-4" /> : '1'}
            </div>
            <div className={`h-1 w-12 rounded-full ${step >= 2 ? 'bg-[#0e782c]' : 'bg-slate-200'}`} />
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                step >= 2 ? 'bg-[#0e782c] text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              2
            </div>
          </div>

          {step === 1 ? (
            <form onSubmit={handleStep1Submit} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={inputClass(!!errors.email)}
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Full name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={inputClass(!!errors.name)}
                    placeholder="Your full name"
                  />
                </div>
                {errors.name && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`${inputClass(!!errors.password)} pr-11`}
                    placeholder="Create a strong password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {formData.password && (
                  <div className="mt-2">
                    <div className="mb-1 flex gap-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full ${
                            level <= strength ? strengthColors[strength - 1] : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-500">
                      Strength: {strength > 0 ? strengthLabels[strength - 1] : 'Very Weak'}
                    </p>
                  </div>
                )}
                {errors.password && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={`${inputClass(!!errors.confirmPassword)} pr-11`}
                    placeholder="Confirm your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {errors.general && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 flex-shrink-0" />
                    {errors.general}
                  </div>
                  {errors.general.includes('User already exists') && (
                    <Link to="/signin" className="mt-2 block text-center text-xs font-bold text-red-700 underline">
                      Sign in instead
                    </Link>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#0e782c] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0e782c]/15 transition-all hover:bg-[#0b6625] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? 'Creating account...' : 'Create account'}
                {!isLoading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerificationSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Verification code</label>
                <input
                  type="text"
                  name="verificationCode"
                  value={formData.verificationCode}
                  onChange={handleInputChange}
                  maxLength={6}
                  className={`w-full rounded-xl border bg-slate-50/80 py-3 px-4 text-center text-lg tracking-[0.35em] font-semibold text-slate-900 outline-none transition-all placeholder:tracking-normal placeholder:text-sm placeholder:font-normal focus:border-[#0e782c] focus:bg-white focus:ring-4 focus:ring-[#0e782c]/10 ${
                    errors.verificationCode ? 'border-red-400 bg-red-50' : 'border-slate-200'
                  }`}
                  placeholder="6-digit code"
                />
                {errors.verificationCode && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <XCircle className="h-3.5 w-3.5" />
                    {errors.verificationCode}
                  </p>
                )}
              </div>

              {errors.general && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
                  <XCircle className="h-4 w-4 flex-shrink-0" />
                  {errors.general}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-[#0e782c] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0e782c]/15 transition-all hover:bg-[#0b6625] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? 'Verifying...' : 'Verify email'}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/signin" className="font-semibold text-[#0e782c] hover:text-[#0b6625] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
