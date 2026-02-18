
import { 
  signInWithEmailAndPassword, 
  type Auth
} from 'firebase/auth';

type ErrorCallback = (message: string) => void;
let onErrorCallback: ErrorCallback | null = null;

export function onAuthUIError(callback: ErrorCallback) {
  onErrorCallback = callback;
  return () => {
    onErrorCallback = null;
  };
}

export function initiateEmailSignIn(auth: Auth, email: string, password: string) {
    // We don't await this promise. The UI will react to onAuthStateChanged.
    signInWithEmailAndPassword(auth, email, password)
        .catch(error => {
            if (onErrorCallback) {
                let errorMessage = "Ocurrió un error al iniciar sesión.";
                if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                    errorMessage = "Usuario o contraseña incorrectos.";
                } else if (error.code === 'auth/invalid-email') {
                    errorMessage = "El formato del correo electrónico no es válido.";
                }
                onErrorCallback(errorMessage);
            } else {
                console.error("Login error:", error);
            }
        });
}
