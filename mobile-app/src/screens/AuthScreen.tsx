import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { AlumniProfile } from '../types';

export type RegisterPayload = {
  email: string;
  password: string;
  profile: Pick<AlumniProfile, 'first_name' | 'middle_name' | 'last_name' | 'batch_year' | 'degree_program'> & {
    gender?: string;
    contact_number?: string;
    student_number?: string;
    username?: string;
    education_status?: 'College Graduate' | 'Non-Graduate';
  };
};

type Props = {
  onLogin: (identifier: string, password: string, mode: 'username' | 'name') => void;
  onRegister: (payload: RegisterPayload) => void;
  busy: boolean;
};

const Crest = ({ size = 100 }: { size?: number }) => (
  <View style={[styles.crestRing, { width: size, height: size, borderRadius: size / 2 }]}>
    <Image
      source={require('../assets/columban-crest.png')}
      style={{ width: size - 8, height: size - 8, borderRadius: size / 2 }}
      resizeMode="cover"
    />
  </View>
);

function LoginField({
  value,
  onChangeText,
  placeholder,
  icon,
  secureTextEntry,
  right,
  keyboardType,
  autoCapitalize = 'none',
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  icon: keyof typeof Ionicons.glyphMap;
  secureTextEntry?: boolean;
  right?: React.ReactNode;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
}) {
  return (
    <View style={styles.loginField}>
      <Ionicons name={icon} size={19} color="#173F7D" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#929AAA"
        style={styles.loginInput}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        returnKeyType={secureTextEntry ? 'done' : 'next'}
      />
      {right}
    </View>
  );
}

function RegisterField({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  right,
  secureTextEntry,
  autoCapitalize = 'none',
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  right?: React.ReactNode;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'words';
}) {
  return (
    <View style={styles.registerField}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9AA3B0"
        style={styles.registerInput}
        keyboardType={keyboardType || 'default'}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
      />
      {right}
    </View>
  );
}

function SelectField({
  value,
  placeholder,
  onPress,
}: {
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.selectField}>
      <Text style={[styles.selectText, !value && styles.placeholder]} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <Ionicons name="chevron-down" size={17} color="#77849A" />
    </Pressable>
  );
}

export function AuthScreen({ onLogin, onRegister, busy }: Props) {
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [remember, setRemember] = useState(true);
  const [terms, setTerms] = useState(true);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [educationStatus, setEducationStatus] = useState<'College Graduate' | 'Non-Graduate' | ''>('');
  const [studentNumber, setStudentNumber] = useState('');
  const [batchYear, setBatchYear] = useState('');
  const [course, setCourse] = useState('');
  const [username, setUsername] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [openSelect, setOpenSelect] = useState<'gender' | 'education' | null>(null);

  const submitLogin = () => {
    if (!identifier.trim() || password.length < 6) {
      Alert.alert('Check your details', 'Enter your username or full name and your password.');
      return;
    }
    // The API resolves either a username or a unique full name; email is also supported.
    onLogin(identifier.trim(), password, 'username');
  };

  const submitRegister = () => {
    const validYear = /^\d{4}$/.test(batchYear) && Number(batchYear) >= 1900 && Number(batchYear) <= 2100;
    if (
      !firstName.trim() || !lastName.trim() || !gender || !mobile.trim() || !email.includes('@') ||
      !educationStatus || !validYear || !course.trim() ||
      !/^[A-Za-z0-9._-]{3,32}$/.test(username.trim()) || registerPassword.length < 6
    ) {
      Alert.alert('Complete your information', 'Please complete all required fields. Enter a valid four-digit graduation or last-attended year and a username with at least 3 characters. Student ID Number is optional.');
      return;
    }
    if (registerPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Please enter the same password in both password fields.');
      return;
    }
    if (!terms) {
      Alert.alert('Terms required', 'Please agree to the Terms of Use and Privacy Policy to continue.');
      return;
    }
    onRegister({
      email: email.trim(),
      password: registerPassword,
      profile: {
        first_name: firstName.trim(),
        middle_name: middleName.trim() || null,
        last_name: lastName.trim(),
        batch_year: Number(batchYear),
        degree_program: course.trim(),
        gender,
        contact_number: mobile.trim(),
        student_number: studentNumber.trim() || undefined,
        username: username.trim().toLowerCase(),
        education_status: educationStatus,
      },
    });
  };

  if (mode === 'register') {
    return (
      <SafeAreaView style={styles.registerRoot} edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar hidden />
        <View style={styles.registerTopBar}>
          <Pressable onPress={() => setMode('login')} hitSlop={12} style={styles.backButton}>
            <Ionicons name="chevron-back" size={25} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.registerTopTitle}>Create your Account</Text>
          <View style={styles.topSpacer} />
        </View>
        <KeyboardAvoidingView style={styles.keyboardFill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={styles.registerScroll}
            contentContainerStyle={styles.registerScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.registerSheet}>
              <Text style={styles.groupHeading}>Personal Information</Text>
              <View style={styles.twoColumnRow}>
                <View style={styles.column}><RegisterField value={firstName} onChangeText={setFirstName} placeholder="First Name" autoCapitalize="words" /></View>
                <View style={styles.column}><RegisterField value={middleName} onChangeText={setMiddleName} placeholder="Middle Name" autoCapitalize="words" /></View>
              </View>
              <View style={styles.twoColumnRow}>
                <View style={styles.column}><RegisterField value={lastName} onChangeText={setLastName} placeholder="Last Name" autoCapitalize="words" /></View>
                <View style={styles.column}>
                  <SelectField value={gender} placeholder="Gender" onPress={() => setOpenSelect(openSelect === 'gender' ? null : 'gender')} />
                </View>
              </View>
              {openSelect === 'gender' ? (
                <View style={styles.selectOptions}>
                  {['Female', 'Male', 'Prefer not to say'].map((item) => (
                    <Pressable key={item} onPress={() => { setGender(item); setOpenSelect(null); }} style={styles.selectOption}>
                      <Text style={styles.selectOptionText}>{item}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <RegisterField value={mobile} onChangeText={setMobile} placeholder="Mobile Number" keyboardType="phone-pad" />
              <RegisterField value={email} onChangeText={setEmail} placeholder="Email Address" keyboardType="email-address" />

              <Text style={styles.groupHeading}>Academic Information</Text>
              <SelectField
                value={educationStatus}
                placeholder="Select if College Graduate or Non-Graduate"
                onPress={() => setOpenSelect(openSelect === 'education' ? null : 'education')}
              />
              {openSelect === 'education' ? (
                <View style={styles.selectOptions}>
                  {(['College Graduate', 'Non-Graduate'] as const).map((item) => (
                    <Pressable key={item} onPress={() => { setEducationStatus(item); setOpenSelect(null); }} style={styles.selectOption}>
                      <Text style={styles.selectOptionText}>{item}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <RegisterField
                value={studentNumber}
                onChangeText={setStudentNumber}
                placeholder="Student ID Number (optional)"
                autoCapitalize="none"
                right={<Ionicons name="chevron-down" size={16} color="#8793A5" />}
              />
              <RegisterField
                value={batchYear}
                onChangeText={setBatchYear}
                placeholder={educationStatus === 'Non-Graduate' ? 'Year Last Attended' : 'Year Graduated'}
                keyboardType="number-pad"
              />
              <RegisterField value={course} onChangeText={setCourse} placeholder="Course / Program" autoCapitalize="words" />

              <Text style={styles.groupHeading}>Account Information</Text>
              <View style={styles.iconRegisterField}>
                <Ionicons name="person" size={17} color="#173F7D" />
                <TextInput value={username} onChangeText={setUsername} placeholder="Username" placeholderTextColor="#9AA3B0" style={styles.iconRegisterInput} autoCapitalize="none" autoCorrect={false} />
              </View>
              <View style={styles.iconRegisterField}>
                <Ionicons name="lock-closed" size={17} color="#173F7D" />
                <TextInput value={registerPassword} onChangeText={setRegisterPassword} placeholder="Password" placeholderTextColor="#9AA3B0" style={styles.iconRegisterInput} secureTextEntry={!showPassword} autoCapitalize="none" />
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}><Ionicons name={showPassword ? 'eye-off' : 'eye'} size={19} color="#173F7D" /></Pressable>
              </View>
              <View style={styles.iconRegisterField}>
                <Ionicons name="lock-closed" size={17} color="#173F7D" />
                <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm Password" placeholderTextColor="#9AA3B0" style={styles.iconRegisterInput} secureTextEntry={!showConfirm} autoCapitalize="none" />
                <Pressable onPress={() => setShowConfirm((v) => !v)} hitSlop={8}><Ionicons name={showConfirm ? 'eye-off' : 'eye'} size={19} color="#173F7D" /></Pressable>
              </View>

              <Pressable onPress={() => setTerms((v) => !v)} style={styles.termsRow}>
                <Ionicons name={terms ? 'checkbox' : 'square-outline'} size={17} color={colors.navy} />
                <Text style={styles.termsText}>I agree to the Terms of Use and Privacy Policy</Text>
              </Pressable>
              <Pressable onPress={submitRegister} disabled={busy} style={[styles.primaryButton, busy && styles.buttonDisabled]}>
                <Text style={styles.primaryButtonText}>{busy ? 'Creating Account…' : 'Create Account'}</Text>
              </Pressable>
              <View style={styles.loginPrompt}>
                <Text style={styles.loginPromptText}>Already have an Account? </Text>
                <Pressable onPress={() => setMode('login')}><Text style={styles.linkText}>Log in</Text></Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.loginRoot} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar hidden />
      <KeyboardAvoidingView style={styles.keyboardFill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.loginScroll}
          contentContainerStyle={styles.loginScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.loginHero, { height: Math.min(width * 0.86, 354) }]}>
            <Crest size={110} />
            <Text style={styles.brandName}>Alumni<Text style={styles.brandGold}>Connect</Text></Text>
            <Text style={styles.brandSub}>Columban College Inc.</Text>
          </View>
          <View style={styles.loginContent}>
            <Text style={styles.welcomeTitle}>Welcome Back!</Text>
            <Text style={styles.welcomeSub}>Login to continue your AlumniConnect experience.</Text>
            <LoginField value={identifier} onChangeText={setIdentifier} placeholder="Username" icon="person" autoCapitalize="none" />
            <View style={styles.passwordGap}>
              <LoginField
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                icon="lock-closed"
                secureTextEntry={!showPassword}
                right={<Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}><Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color="#173F7D" /></Pressable>}
              />
            </View>
            <View style={styles.loginOptions}>
              <Pressable onPress={() => setRemember((v) => !v)} style={styles.rememberRow}>
                <Ionicons name={remember ? 'checkbox' : 'square-outline'} size={17} color={colors.navy} />
                <Text style={styles.rememberText}>Remember me</Text>
              </Pressable>
              <Pressable onPress={() => Alert.alert('Forgot your password?', 'Use the password reset link sent to your registered email address or contact the Alumni Office.')}>
                <Text style={styles.linkText}>Forgot your password?</Text>
              </Pressable>
            </View>
            <Pressable onPress={submitLogin} disabled={busy} style={[styles.primaryButton, styles.loginButton, busy && styles.buttonDisabled]}>
              <Text style={styles.primaryButtonText}>{busy ? 'Logging in…' : 'Login'}</Text>
            </Pressable>
            <View style={styles.loginPrompt}>
              <Text style={styles.loginPromptText}>Don't have an account? </Text>
              <Pressable onPress={() => setMode('register')}><Text style={styles.linkText}>Sign Up</Text></Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loginRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  keyboardFill: { flex: 1 },
  loginScroll: { flex: 1, backgroundColor: '#FFFFFF' },
  loginScrollContent: { flexGrow: 1, backgroundColor: '#FFFFFF', paddingBottom: 8 },
  loginHero: {
    width: '100%',
    backgroundColor: '#002B73',
    alignItems: 'center',
    paddingTop: '20%',
    overflow: 'hidden',
    borderBottomLeftRadius: 38,
    borderBottomRightRadius: 38,
    marginBottom: 0,
  },
  crestRing: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#D9DFE8', overflow: 'hidden' },
  brandName: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: -0.7, marginTop: 20 },
  brandGold: { color: '#F8D12C' },
  brandSub: { color: '#DCE5F4', fontSize: 11, marginTop: 1 },
  loginContent: { flex: 1, paddingHorizontal: 25, paddingTop: 26, paddingBottom: 28, backgroundColor: '#FFFFFF' },
  welcomeTitle: { color: '#002B73', fontSize: 22, lineHeight: 27, fontWeight: '900', textAlign: 'center' },
  welcomeSub: { color: '#68768D', fontSize: 11, textAlign: 'center', marginTop: 5, marginBottom: 34 },
  loginField: { minHeight: 49, borderWidth: 1, borderColor: '#D7DDE7', borderRadius: 11, backgroundColor: '#FFFFFF', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  loginInput: { flex: 1, minHeight: 46, color: '#172B4D', fontSize: 14, paddingVertical: 0 },
  passwordGap: { marginTop: 13 },
  loginOptions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 13 },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rememberText: { color: '#5D687B', fontSize: 11 },
  linkText: { color: '#2E5EAE', fontSize: 11, fontWeight: '600' },
  primaryButton: { minHeight: 49, borderRadius: 11, backgroundColor: '#002B73', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  loginButton: { marginTop: 32 },
  buttonDisabled: { opacity: 0.65 },
  loginPrompt: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  loginPromptText: { color: '#626F83', fontSize: 10 },

  registerRoot: { flex: 1, backgroundColor: '#002B73' },
  registerTopBar: { height: 76, backgroundColor: '#002B73', paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 34, height: 42, justifyContent: 'center', alignItems: 'flex-start' },
  registerTopTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  topSpacer: { width: 34 },
  registerScroll: { flex: 1, backgroundColor: '#002B73' },
  registerScrollContent: { flexGrow: 1, paddingTop: 0, backgroundColor: '#002B73' },
  registerSheet: { flex: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24 },
  groupHeading: { color: '#002B73', fontSize: 12, fontWeight: '800', marginBottom: 10, marginTop: 9 },
  twoColumnRow: { flexDirection: 'row', gap: 9 },
  column: { flex: 1 },
  registerField: { minHeight: 37, borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 13, justifyContent: 'center', marginBottom: 8 },
  registerInput: { minHeight: 35, color: '#172B4D', fontSize: 11, paddingVertical: 0 },
  iconRegisterField: { minHeight: 37, borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  iconRegisterInput: { flex: 1, minHeight: 35, color: '#172B4D', fontSize: 11, paddingVertical: 0 },
  selectField: { minHeight: 37, borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  selectText: { flex: 1, color: '#27364F', fontSize: 11 },
  placeholder: { color: '#9AA3B0' },
  selectOptions: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DDE2E9', borderRadius: 10, marginBottom: 8, overflow: 'hidden' },
  selectOption: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: '#EEF0F3' },
  selectOptionText: { color: '#27364F', fontSize: 12 },
  termsRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3, marginBottom: 15 },
  termsText: { color: '#4F5D72', fontSize: 10 },
});
