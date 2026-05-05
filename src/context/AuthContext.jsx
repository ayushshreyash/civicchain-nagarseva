import { createContext, useContext, useState, useEffect } from "react";
import { 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  onAuthStateChanged, 
  signOut 
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "../firebase/config";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔥 Auto-login (persistent session)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const ref = doc(db, "users", firebaseUser.uid);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            ...snap.data(),
          });
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 🔐 Email login
  const loginWithEmail = async (email, password) => {
    const res = await signInWithEmailAndPassword(auth, email, password);

    const ref = doc(db, "users", res.user.uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      throw new Error("Invalid email or password");
    }

    const userData = {
      uid: res.user.uid,
      email: res.user.email,
      ...snap.data(),
    };

    setUser(userData);
    return userData;
  };

  // 🔐 Google login
  const loginWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);

    const ref = doc(db, "users", res.user.uid);
    const snap = await getDoc(ref);

    let userData;

    if (snap.exists()) {
      userData = {
        uid: res.user.uid,
        email: res.user.email,
        name: res.user.displayName,
        ...snap.data(),
      };
    } else {
      // First time user → create
      userData = {
        uid: res.user.uid,
        email: res.user.email,
        name: res.user.displayName,
        role: "citizen",
      };

      await setDoc(ref, userData);
    }

    setUser(userData);
    return userData;
  };

  // 🚪 Logout
  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithEmail, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);