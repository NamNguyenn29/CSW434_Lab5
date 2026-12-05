import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  registerWithEmail,
  loginWithEmail,
  resetPassword,
  loginWithGoogle,
} from '../services/authService';

export default function LoginScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Validation', 'Please enter email and password.');
      return;
    }
    try {
      setLoading(true);
      if (isRegister) await registerWithEmail(email, password);
      else await loginWithEmail(email, password);
    } catch (e) {
      const map = {
        'auth/email-already-in-use': 'Email already in use.',
        'auth/invalid-email': 'Invalid email.',
        'auth/weak-password': 'Password must be at least 6 characters.',
        'auth/invalid-credential': 'Wrong email or password.',
        'auth/user-not-found': 'User not found.',
        'auth/wrong-password': 'Wrong password.',
      };
      Alert.alert('Error', map[e.code] || e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Forgot Password', 'Please enter your email address first.');
      return;
    }
    try {
      setLoading(true);
      await resetPassword(email);
      Alert.alert(
        'Reset Email Sent',
        'Check your inbox for a password reset link.',
      );
    } catch (e) {
      Alert.alert('Error', e?.message || 'Could not send reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      setLoading(true);
      await loginWithGoogle();
    } catch (e) {
      console.log('Google error:', e);
      Alert.alert(
        'Google Sign-In Error',
        e?.message || 'Google Sign-In failed.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {isRegister ? 'Create Account' : 'Welcome'}
          </Text>
          <Text style={styles.subtitle}>Taking- Note</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Username , Email & Phone Number"
          placeholderTextColor="#888"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#888"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {!isRegister && (
          <TouchableOpacity
            style={styles.forgotWrap}
            onPress={handleForgotPassword}
            disabled={loading}
          >
            <Text style={styles.forgotText}>Forgot Password ?</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.primaryText}>
              {isRegister ? 'Sign up' : 'Sign in'}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>Or Sign up With</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.googleCircle}
          onPress={handleGoogle}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={styles.googleLetter}>G</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchWrap}
          onPress={() => setIsRegister(!isRegister)}
        >
          <Text style={styles.switchText}>
            {isRegister
              ? 'Already have an account? Sign in'
              : "Don't have an account? Sign up"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 52,
  },
  header: {
    alignItems: 'center',
    marginBottom: 42,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#3B3B3B',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: '#444444',
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#F2F2F2',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 14,
    fontSize: 14,
    color: '#333333',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: 2,
    marginBottom: 28,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
  },
  primaryButton: {
    backgroundColor: '#F394EB',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F394EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 17,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 28,
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#F3C5EE',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '600',
    color: '#444444',
  },
  googleCircle: {
    alignSelf: 'center',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F3F6',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  googleLetter: {
    fontSize: 22,
    fontWeight: '800',
    color: '#4285F4',
  },
  switchWrap: {
    marginTop: 28,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 13,
    color: '#666666',
    fontWeight: '500',
  },
});
