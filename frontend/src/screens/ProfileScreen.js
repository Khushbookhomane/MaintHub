import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Mail,
  Building2,
  Phone,
  Lock,
  Save,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  LogOut
} from 'lucide-react-native';

function getInitials(fullName) {
  const parts = String(fullName || 'U').trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

const ProfileScreen = ({ onBack }) => {
  const { theme } = useTheme();
  const { user, roleConfig, updateProfile, logout, loading } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setDepartment(user?.department || '');
    setPhone(user?.phone || '');
    setAvatar(user?.avatar || '');
  }, [user]);

  const handleSave = async () => {
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback({ ok: false, text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setFeedback({ ok: false, text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setFeedback({ ok: false, text: 'New passwords do not match.' });
      return;
    }

    const res = await updateProfile({
      name: name.trim(),
      department: department.trim(),
      phone: phone.trim(),
      avatar: avatar.trim(),
      newPassword: newPassword || undefined
    });

    if (res.success) {
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        ok: true,
        text: res.offline ? 'Profile updated for this session.' : 'Profile saved to your account.'
      });
    } else {
      setFeedback({ ok: false, text: res.message || 'Could not update profile.' });
    }
  };

  const accent = roleConfig?.accent || theme.primary;
  const initials = getInitials(name || user?.name);

  return (
    <View style={s.container}>
      {/* Clean Top Bar */}
      <View style={s.topRow}>
        <TouchableOpacity
          onPress={onBack}
          style={[s.backBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <ArrowLeft size={18} color={theme.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: theme.text }]}>My Profile</Text>
          <Text style={[s.subTitle, { color: theme.textSecondary }]}>
            {user?.role} · {roleConfig?.workspaceTitle}
          </Text>
        </View>
      </View>

      {/* Own Profile Photo / Initials */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.avatarCenter}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={[s.avatarLarge, { borderColor: accent }]} />
          ) : (
            <View style={[s.initialsCircle, { backgroundColor: accent }]}>
              <Text style={s.initialsText}>{initials}</Text>
            </View>
          )}
          <Text style={[s.profileDisplayName, { color: theme.text }]}>{name || user?.name}</Text>
          <Text style={[s.emailBadge, { color: theme.textSecondary }]}>{user?.email}</Text>
        </View>

        <View style={s.photoHeaderRow}>
          <Text style={[s.label, { color: theme.textSecondary }]}>Profile photo URL (optional)</Text>
          {!!avatar && (
            <TouchableOpacity onPress={() => setAvatar('')}>
              <Text style={[s.clearLink, { color: theme.danger }]}>Use initials</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <TextInput
            value={avatar}
            onChangeText={setAvatar}
            placeholder="https://... (leave empty to use initials)"
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            style={[s.input, { color: theme.text }]}
          />
        </View>
      </View>

      {/* Account Details */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[s.sectionTitle, { color: theme.text }]}>Personal Details</Text>

        <Text style={[s.label, { color: theme.textSecondary }]}>Full name</Text>
        <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <User size={16} color={theme.textSecondary} />
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              setFeedback(null);
            }}
            placeholder="Aarav Mehta"
            placeholderTextColor={theme.textMuted}
            style={[s.input, { color: theme.text }]}
          />
        </View>

        <Text style={[s.label, { color: theme.textSecondary }]}>Work email</Text>
        <View style={[s.inputWrap, { backgroundColor: theme.bg, borderColor: theme.border }]}>
          <Mail size={16} color={theme.textMuted} />
          <Text style={[s.readonlyText, { color: theme.textSecondary }]}>{user?.email}</Text>
        </View>

        <Text style={[s.label, { color: theme.textSecondary }]}>Department / bay</Text>
        <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <Building2 size={16} color={theme.textSecondary} />
          <TextInput
            value={department}
            onChangeText={setDepartment}
            placeholder="e.g. CNC Machining Bay A"
            placeholderTextColor={theme.textMuted}
            style={[s.input, { color: theme.text }]}
          />
        </View>

        <Text style={[s.label, { color: theme.textSecondary }]}>Phone number</Text>
        <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <Phone size={16} color={theme.textSecondary} />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            placeholderTextColor={theme.textMuted}
            keyboardType="phone-pad"
            style={[s.input, { color: theme.text }]}
          />
        </View>
      </View>

      {/* Optional Password Change */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[s.sectionTitle, { color: theme.text }]}>Security</Text>

        <Text style={[s.label, { color: theme.textSecondary }]}>New password (optional)</Text>
        <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <Lock size={16} color={theme.textSecondary} />
          <TextInput
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Leave blank to keep current"
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            style={[s.input, { color: theme.text }]}
          />
        </View>

        {newPassword.length > 0 && (
          <>
            <Text style={[s.label, { color: theme.textSecondary }]}>Confirm new password</Text>
            <View style={[s.inputWrap, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
              <Lock size={16} color={theme.textSecondary} />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter new password"
                placeholderTextColor={theme.textMuted}
                secureTextEntry
                style={[s.input, { color: theme.text }]}
              />
            </View>
          </>
        )}
      </View>

      {feedback && (
        <View
          style={[
            s.feedbackBox,
            {
              backgroundColor: feedback.ok ? theme.successBg : theme.dangerBg,
              borderColor: feedback.ok ? `${theme.success}45` : `${theme.danger}45`
            }
          ]}
        >
          {feedback.ok ? (
            <CheckCircle2 size={16} color={theme.success} />
          ) : (
            <AlertCircle size={16} color={theme.danger} />
          )}
          <Text style={[s.feedbackText, { color: feedback.ok ? theme.success : theme.danger }]}>
            {feedback.text}
          </Text>
        </View>
      )}

      {/* Save & Sign Out */}
      <TouchableOpacity
        onPress={handleSave}
        disabled={loading}
        activeOpacity={0.85}
        style={[s.saveBtn, { backgroundColor: accent, opacity: loading ? 0.65 : 1 }]}
      >
        <Save size={16} color="#ffffff" />
        <Text style={s.saveBtnText}>{loading ? 'Saving...' : 'Save Changes'}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={logout}
        activeOpacity={0.8}
        style={[s.logoutBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <LogOut size={16} color={theme.danger} />
        <Text style={[s.logoutText, { color: theme.danger }]}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
};

const s = StyleSheet.create({
  container: { gap: 14 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  subTitle: { fontSize: 13, marginTop: 1 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  avatarCenter: { alignItems: 'center', marginBottom: 4, gap: 4 },
  avatarLarge: { width: 72, height: 72, borderRadius: 36, borderWidth: 2 },
  initialsCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  initialsText: { color: '#ffffff', fontSize: 24, fontWeight: '700' },
  profileDisplayName: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  emailBadge: { fontSize: 13 },
  photoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4
  },
  clearLink: { fontSize: 12, fontWeight: '600' },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44
  },
  input: { flex: 1, fontSize: 14, paddingVertical: 10 },
  readonlyText: { flex: 1, fontSize: 14, paddingVertical: 11 },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1
  },
  feedbackText: { fontSize: 13, fontWeight: '600', flex: 1 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 10
  },
  saveBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1
  },
  logoutText: { fontSize: 14, fontWeight: '600' }
});

export default ProfileScreen;
