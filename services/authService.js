import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId:
    '587558046989-ddcfrg5eitso01ooe018pebt99hc1mr6.apps.googleusercontent.com',
});

const auth = getAuth();

export const registerWithEmail = (email, password) =>
  createUserWithEmailAndPassword(auth, email.trim(), password);

export const loginWithEmail = (email, password) =>
  signInWithEmailAndPassword(auth, email.trim(), password);

export const resetPassword = email =>
  sendPasswordResetEmail(auth, email.trim());

export const loginWithGoogle = async () => {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  // v13+ trả về { data: { idToken } }, bản cũ trả về { idToken }
  const idToken = response?.data?.idToken ?? response?.idToken;
  if (!idToken) throw new Error('No Google idToken');

  const credential = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(auth, credential);
};

export const logout = async () => {
  try {
    await GoogleSignin.signOut(); // để lần sau hiện lại bảng chọn tài khoản
  } catch (e) {}
  await signOut(auth);
};
