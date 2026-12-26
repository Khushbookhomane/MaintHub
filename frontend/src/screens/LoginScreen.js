import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getRoleConfig } from '../config/roleConfig';
import { Eye, EyeOff, UserPlus, LogIn } from 'lucide-react-native';

const ROLE_OPTIONS = [
  { role: 'Owner', short: 'Owner', defaultDept: 'Executive Management' },
  { role: 'Administrator', short: 'Admin', defaultDept: 'Plant Operations' },
  { role: 'Maintenance Manager', short: 'Manager', defaultDept: 'Reliability Engineering' },
  { role: 'Technician', short: 'Tech', defaultDept: 'Mechanical Maintenance' },
  { role: 'Machine Operator', short: 'Operator', defaultDept: 'CNC Machining Bay A' }
];

const LoginScreen = ({ onLoginSuccess }) => {
  const { theme } = useTheme();
  const { login, register, demoUsers } = useAuth();

  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [selectedRole, setSelectedRole] = useState('Administrator');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('admin@mainthub.com');
  const [password, setPassword] = useState('password123');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeRoleCfg = getRoleConfig(selectedRole);

  const handleModeChange = (mode) => {
    setAuthMode(mode);
    setError('');
    if (mode === 'signup') {
      if (email.endsWith('@mainthub.com') || email.endsWith('@meinthub.com')) {
        setEmail('');
        setPassword('');
      }
      setConfirmPassword('');
    } else if (!email) {
      const matched = demoUsers.find((u) => u.role === selectedRole) || demoUsers[1];
      setEmail(matched.email);
      setPassword('password123');
    }
  };

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setError('');
    if (authMode === 'signin') {
      const matched = demoUsers.find((u) => u.role === role);
      if (matched) setEmail(matched.email);
    }
  };

  const handleSubmit = async () => {
    setError('');
    const cleanEmail = email.trim();

    if (authMode === 'signup') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setLoading(true);
      const res = await register({
        name: name.trim(),
        email: cleanEmail,
        password,
        role: selectedRole,
        department: department.trim()
      });
      setLoading(false);

      if (res.success) {
        onLoginSuccess && onLoginSuccess();
      } else {
        setError(res.message || 'Account creation failed. Please try again.');
      }
      return;
    }

    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    const res = await login(cleanEmail, password, selectedRole);
    setLoading(false);
    if (res.success) {
      onLoginSuccess && onLoginSuccess();
    } else {
      setError(res.message || 'Sign in failed. Please check your credentials.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandSection}>
          <Image source={require('../../assets/logo.jpeg')} style={[styles.logoImage, { borderColor: theme.border }]} resizeMode="contain" />
          <Text style={[styles.appName, { color: theme.text }]}>MaintHub</Text>
          <Text style={[styles.tagline, { color: theme.textSecondary }]}>
            Machine health monitoring & maintenance
          </Text>
        </View>

        <View style={[styles.loginCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Sign In / Create Account Switch */}
          <View style={[styles.tabRow, { backgroundColor: theme.bg, borderColor: theme.border }]}>
            <TouchableOpacity
              onPress={() => handleModeChange('signin')}
              activeOpacity={0.8}
              style={[
                styles.tabBtn,
                authMode === 'signin' && [styles.tabBtnActive, { backgroundColor: theme.card, borderColor: theme.border }]
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: authMode === 'signin' ? theme.text : theme.textSecondary },
                  authMode === 'signin' && { fontWeight: '700' }
                ]}
              >
                Sign In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleModeChange('signup')}
              activeOpacity={0.8}
              style={[
                styles.tabBtn,
                authMode === 'signup' && [styles.tabBtnActive, { backgroundColor: theme.card, borderColor: theme.border }]
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: authMode === 'signup' ? theme.text : theme.textSecondary },
                  authMode === 'signup' && { fontWeight: '700' }
                ]}
              >
                Create Account
              </Text>
            </TouchableOpacity>
          </View>

          {/* Role Selection */}
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            {authMode === 'signin' ? 'Select profile role' : 'Choose your role'}
          </Text>
          <View style={styles.roleRow}>
            {ROLE_OPTIONS.map((opt) => {
              const cfg = getRoleConfig(opt.role);
              const isActive = selectedRole === opt.role;
              return (
                <TouchableOpacity
                  key={opt.role}
                  onPress={() => handleSelectRole(opt.role)}
                  activeOpacity={0.75}
                  style={[
                    styles.roleChip,
                    {
                      backgroundColor: isActive ? cfg.accent : theme.cardElevated,
                      borderColor: isActive ? cfg.accent : theme.border
                    }
                  ]}
                >
                  <Text style={[styles.roleChipText, { color: isActive ? '#ffffff' : theme.textSecondary }]}>
                    {opt.short}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {authMode === 'signup' && (
            <>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Full name</Text>
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  setError('');
                }}
                placeholder="Aarav Mehta"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { backgroundColor: theme.cardElevated, borderColor: theme.border, color: theme.text }]}
              />

              <Text style={[styles.inputLabel, { color: theme.textSecondary, marginTop: 12 }]}>
                Department (optional)
              </Text>
              <TextInput
                value={department}
                onChangeText={setDepartment}
                placeholder={ROLE_OPTIONS.find((r) => r.role === selectedRole)?.defaultDept || 'Operations'}
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { backgroundColor: theme.cardElevated, borderColor: theme.border, color: theme.text }]}
              />
            </>
          )}

          <Text style={[styles.inputLabel, { color: theme.textSecondary, marginTop: authMode === 'signup' ? 12 : 4 }]}>
            Email address
          </Text>
          <TextInput
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setError('');
            }}
            placeholder="name@company.com"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { backgroundColor: theme.cardElevated, borderColor: error && !email.trim() ? theme.danger : theme.border, color: theme.text }
            ]}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={[styles.inputLabel, { color: theme.textSecondary, marginTop: 12 }]}>Password</Text>
          <View style={[styles.passwordWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            <TextInput
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setError('');
              }}
              placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Enter password'}
              placeholderTextColor={theme.textMuted}
              secureTextEntry={!showPassword}
              style={[styles.passwordInput, { color: theme.text }]}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              {showPassword ? <EyeOff size={18} color={theme.textMuted} /> : <Eye size={18} color={theme.textMuted} />}
            </TouchableOpacity>
          </View>

          {authMode === 'signup' && (
            <>
              <Text style={[styles.inputLabel, { color: theme.textSecondary, marginTop: 12 }]}>Confirm password</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  setError('');
                }}
                placeholder="Re-enter password"
                placeholderTextColor={theme.textMuted}
                secureTextEntry={!showPassword}
                style={[styles.input, { backgroundColor: theme.cardElevated, borderColor: theme.border, color: theme.text }]}
              />
            </>
          )}

          {error ? <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text> : null}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
            style={[
              styles.submitBtn,
              { backgroundColor: activeRoleCfg.accent },
              loading && { opacity: 0.7 }
            ]}
          >
            {authMode === 'signup' ? <UserPlus size={16} color="#ffffff" /> : <LogIn size={16} color="#ffffff" />}
            <Text style={styles.submitText}>
              {loading
                ? authMode === 'signup'
                  ? 'Creating account...'
                  : 'Signing in...'
                : authMode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleModeChange(authMode === 'signin' ? 'signup' : 'signin')}
            style={styles.switchModeBtn}
          >
            <Text style={[styles.switchModeText, { color: theme.textSecondary }]}>
              {authMode === 'signin' ? 'New here? ' : 'Already have an account? '}
              <Text style={{ color: activeRoleCfg.accent, fontWeight: '700' }}>
                {authMode === 'signin' ? 'Create an account' : 'Sign in'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 24 },
  brandSection: { alignItems: 'center', marginBottom: 20 },
  logoImage: { width: 56, height: 56, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  appName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
  tagline: { fontSize: 13, marginTop: 3, textAlign: 'center' },
  loginCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 18
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
    marginBottom: 16
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 8
  },
  tabBtnActive: {
    borderWidth: 1
  },
  tabText: { fontSize: 13, fontWeight: '500' },
  sectionLabel: { fontSize: 12, fontWeight: '600', marginBottom: 8 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1
  },
  roleChipText: { fontSize: 12, fontWeight: '600' },
  inputLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14
  },
  passwordWrap: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingLeft: 12,
    paddingRight: 6
  },
  passwordInput: { flex: 1, fontSize: 14, height: 46 },
  eyeBtn: { padding: 8 },
  errorText: { fontSize: 12, fontWeight: '600', marginTop: 10 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 10,
    marginTop: 18
  },
  submitText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  switchModeBtn: { alignItems: 'center', marginTop: 14, paddingVertical: 6 },
  switchModeText: { fontSize: 13 }
});

export default LoginScreen;
